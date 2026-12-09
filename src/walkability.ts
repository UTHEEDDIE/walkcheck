import {
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Ray,
  Vector3,
} from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import {
  DEFAULT_QUERY_FILTER,
  FindPathResultFlags,
  createFindNearestPolyResult,
  findNearestPoly,
  findPath,
  type CompactHeightfield,
  type NavMesh,
  type Vec3,
} from 'navcat';
import { generateSoloNavMesh, type SoloNavMeshOptions, type SoloNavMeshResult } from 'navcat/blocks';
import type { Document, Node, Primitive } from '@gltf-transform/core';
import type { Finding, FindingTargets, PolicyProfile, SceneMetrics, WalkableMeshData } from './types.js';
import { decodedAccessorArray } from './accessors.js';
import { worldInstanceMatrices } from './instances.js';

const MAX_GEOMETRY_TRIANGLES = 2_000_000;
const MAX_GRID_CELLS = 400_000;
const MAX_NAV_CELLS = 800_000;

interface SceneGeometry {
  positions: number[];
  indices: number[];
  /** Node name for each BVH triangle, parallel to indices / 3. */
  faceNodes: string[];
  bounds: { min: Vec3; max: Vec3 };
  triangleCount: number;
  horizontalArea: number;
  excludedNodes: number;
  culledSmallNodes: number;
}

interface TagNode {
  name: string;
  position: Vec3;
}

interface RayHit {
  y: number;
  nodeName: string | null;
}

interface HoleProbe {
  position: Vec3;
  area: number;
  searchRadius: number;
  lowerY: number | null;
  nodeNames: string[];
}

export interface FloorCheckResult {
  holes: HoleProbe[];
  edges: Array<{ position: Vec3; length: number; nodeName?: string | null }>;
  sampledCells: number;
  sampleStepMeters: number;
}

interface PolygonInfo {
  ref: number;
  nodeIndex: number;
  area: number;
  center: Vec3;
  component: number;
}

interface ComponentInfo {
  id: number;
  area: number;
  center: Vec3;
  minY: number;
  maxY: number;
  polygonRefs: number[];
}

interface NavMeshData {
  mesh: NavMesh;
  compact: CompactHeightfield;
  polygons: PolygonInfo[];
  components: ComponentInfo[];
  polygonCount: number;
  stackedColumns: number;
  maxLayers: number;
}

interface WalkabilityResult {
  metrics: Pick<SceneMetrics,
    'floorHoleCount' | 'walkableAreaPercent' | 'rawHorizontalAreaM2' | 'navmeshAreaM2' | 'mainConnectedAreaM2' | 'navmeshPolygons' | 'stackedVoxelColumns' | 'maxLayersPerColumn'
    | 'navInputTriangles' | 'excludedGeometryNodes' | 'culledSmallGeometryInstances'
    | 'surfaceSampleStepMeters' | 'surfaceSampleCells'>;
  mesh: WalkableMeshData;
  surfaceResult: FloorCheckResult;
}

export interface WalkabilityOptions {
  surfaceResult?: FloorCheckResult;
  reportSurfaceFindings?: boolean;
  agentId?: string;
}

function finding(
  ruleId: string,
  layer: Finding['layer'],
  severity: Finding['severity'],
  measured: number | string,
  limit: number | string,
  position: Vec3 | undefined,
  message: string,
  hint: string,
  targets?: FindingTargets,
): Finding {
  return {
    ruleId,
    layer,
    severity,
    measured,
    limit,
    ...(position ? { position: [...position] as [number, number, number] } : {}),
    ...(targets ? { targets } : {}),
    message,
    hint,
  };
}

function activeNodes(document: Document): Node[] {
  const root = document.getRoot();
  const scene = root.getDefaultScene() ?? root.listScenes()[0] ?? null;
  const roots = scene
    ? scene.listChildren()
    : root.listNodes().filter((node) => node.getParentNode() === null);
  const nodes = new Set<Node>();
  for (const node of roots) node.traverse((child) => nodes.add(child));
  return [...nodes];
}

function hasExcludedAncestor(node: Node, profile: PolicyProfile): boolean {
  let cursor: Node | null = node;
  const fixedPrefixes = ['SPAWN_', 'ZONE_', 'CONNECTOR_', ...profile.walkabilityConfig.geometry.excludeNodePrefixes];
  const exactNames = new Set([
    ...(profile.connectors?.points.map((point) => point.nodeName) ?? []),
  ]);
  while (cursor) {
    const name = cursor.getName();
    if (exactNames.has(name) || fixedPrefixes.some((prefix) => name.startsWith(prefix))) return true;
    cursor = cursor.getParentNode();
  }
  return false;
}

function hasIncludedAncestor(node: Node, profile: PolicyProfile): boolean {
  const prefixes = profile.walkabilityConfig.geometry.includeNodePrefixes;
  let cursor: Node | null = node;
  while (cursor) {
    const name = cursor.getName();
    if (prefixes.some((prefix) => name.startsWith(prefix))) return true;
    cursor = cursor.getParentNode();
  }
  return false;
}

function triangulate(primitive: Primitive, vertexCount: number): number[] {
  const indexArray = primitive.getIndices()?.getArray();
  const sourceLength = indexArray?.length ?? vertexCount;
  const sourceAt = (index: number): number => (indexArray ? Number(indexArray[index]) : index);
  const triangles: number[] = [];
  switch (primitive.getMode()) {
    case 4:
      triangles.length = Math.floor(sourceLength / 3) * 3;
      for (let index = 0; index + 2 < sourceLength; index += 3) {
        triangles[index] = sourceAt(index);
        triangles[index + 1] = sourceAt(index + 1);
        triangles[index + 2] = sourceAt(index + 2);
      }
      break;
    case 5:
      for (let index = 2; index < sourceLength; index += 1) {
        if (index % 2 === 0) triangles.push(sourceAt(index - 2), sourceAt(index - 1), sourceAt(index));
        else triangles.push(sourceAt(index - 1), sourceAt(index - 2), sourceAt(index));
      }
      break;
    case 6:
      for (let index = 2; index < sourceLength; index += 1) triangles.push(sourceAt(0), sourceAt(index - 1), sourceAt(index));
      break;
    default:
      break;
  }
  return triangles;
}

function extractSceneGeometry(document: Document, profile: PolicyProfile): SceneGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  const faceNodes: string[] = [];
  const min: Vec3 = [Infinity, Infinity, Infinity];
  const max: Vec3 = [-Infinity, -Infinity, -Infinity];
  let triangleCount = 0;
  let horizontalArea = 0;
  let excludedNodes = 0;
  let culledSmallNodes = 0;
  const geometryPolicy = profile.walkabilityConfig.geometry;
  const maxSlopeDeg = profile.agent.maxSlopeDeg;

  for (const node of activeNodes(document)) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    const nodeName = node.getName() || '(unnamed mesh node)';
    if (hasExcludedAncestor(node, profile)) {
      excludedNodes += 1;
      continue;
    }
    const includeSmall = hasIncludedAncestor(node, profile);
    const localPositions: number[] = [];
    const localIndices: number[] = [];

    for (const primitive of mesh.listPrimitives()) {
      const position = decodedAccessorArray(primitive.getAttribute('POSITION'));
      if (!position || position.length < 9) continue;
      const vertexOffset = localPositions.length / 3;
      const vertexCount = Math.floor(position.length / 3);
      for (let index = 0; index < vertexCount * 3; index += 1) localPositions.push(Number(position[index]));
      for (const index of triangulate(primitive, vertexCount)) {
        if (index >= 0 && index < vertexCount) localIndices.push(vertexOffset + index);
      }
    }

    const nodeTriangles = Math.floor(localIndices.length / 3);
    if (nodeTriangles === 0) continue;
    for (const matrix of worldInstanceMatrices(node)) {
      const e = matrix.elements;
      const worldPositions = new Float32Array(localPositions.length);
      const localMin: Vec3 = [Infinity, Infinity, Infinity];
      const localMax: Vec3 = [-Infinity, -Infinity, -Infinity];
      for (let index = 0; index < localPositions.length; index += 3) {
        const x = localPositions[index]!;
        const y = localPositions[index + 1]!;
        const z = localPositions[index + 2]!;
        const wx = e[0]! * x + e[4]! * y + e[8]! * z + e[12]!;
        const wy = e[1]! * x + e[5]! * y + e[9]! * z + e[13]!;
        const wz = e[2]! * x + e[6]! * y + e[10]! * z + e[14]!;
        worldPositions[index] = wx;
        worldPositions[index + 1] = wy;
        worldPositions[index + 2] = wz;
        if (wx < localMin[0]) localMin[0] = wx;
        if (wy < localMin[1]) localMin[1] = wy;
        if (wz < localMin[2]) localMin[2] = wz;
        if (wx > localMax[0]) localMax[0] = wx;
        if (wy > localMax[1]) localMax[1] = wy;
        if (wz > localMax[2]) localMax[2] = wz;
      }
      const dimensions = localMax.map((value, axis) => Math.max(0, value - localMin[axis]));
      const largestDimension = Math.max(...dimensions);
      const approximateVolume = dimensions.reduce((volume, dimension) => volume * Math.max(dimension, 0.1), 1);
      if (!includeSmall && largestDimension < geometryPolicy.minimumDimensionMeters
        && approximateVolume < geometryPolicy.minimumApproxVolumeM3
        && nodeTriangles < geometryPolicy.minimumTriangles) {
        culledSmallNodes += 1;
        continue;
      }

      triangleCount += nodeTriangles;
      for (let index = 0; index < worldPositions.length; index += 3) {
        const x = worldPositions[index];
        const y = worldPositions[index + 1];
        const z = worldPositions[index + 2];
        min[0] = Math.min(min[0], x);
        min[1] = Math.min(min[1], y);
        min[2] = Math.min(min[2], z);
        max[0] = Math.max(max[0], x);
        max[1] = Math.max(max[1], y);
        max[2] = Math.max(max[2], z);
      }
      if (triangleCount <= MAX_GEOMETRY_TRIANGLES) {
        const vertexBase = positions.length / 3;
        for (const value of worldPositions) positions.push(value);
        for (const index of localIndices) indices.push(vertexBase + index);
        for (let index = 0; index + 2 < localIndices.length; index += 3) faceNodes.push(nodeName);
      }

      for (let index = 0; index + 2 < localIndices.length; index += 3) {
        const ia = localIndices[index] * 3;
        const ib = localIndices[index + 1] * 3;
        const ic = localIndices[index + 2] * 3;
        const ax = worldPositions[ia];
        const ay = worldPositions[ia + 1];
        const az = worldPositions[ia + 2];
        const bx = worldPositions[ib];
        const by = worldPositions[ib + 1];
        const bz = worldPositions[ib + 2];
        const cx = worldPositions[ic];
        const cy = worldPositions[ic + 1];
        const cz = worldPositions[ic + 2];
        const crossY = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
        const crossX = (by - ay) * (cz - az) - (bz - az) * (cy - ay);
        const crossZ = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
        const normalLength = Math.hypot(crossX, crossY, crossZ);
        if (normalLength > 0 && crossY / normalLength >= Math.cos(maxSlopeDeg * Math.PI / 180)) {
          horizontalArea += crossY * 0.5;
        }
      }
    }
  }

  if (!Number.isFinite(min[0])) return {
    positions, indices, faceNodes, bounds: { min: [0, 0, 0], max: [0, 0, 0] }, triangleCount, horizontalArea, excludedNodes, culledSmallNodes,
  };
  return { positions, indices, faceNodes, bounds: { min, max }, triangleCount, horizontalArea, excludedNodes, culledSmallNodes };
}

function makeBvh(data: SceneGeometry): { geometry: BufferGeometry; bvh: MeshBVH } {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(data.positions, 3));
  geometry.setIndex(data.indices);
  const bvh = new MeshBVH(geometry, { targetLeafSize: 10 });
  return { geometry, bvh };
}

function findFloorHoles(document: Document, data: SceneGeometry, profile: PolicyProfile, findings: Finding[]): FloorCheckResult {
  const noHoles: FloorCheckResult = { holes: [], edges: [], sampledCells: 0, sampleStepMeters: 0 };
  if (data.triangleCount === 0 || data.positions.length < 9) return noHoles;
  const floorTagPrefixes = profile.walkabilityConfig.floorTagPrefixes ?? ['FLOOR_'];
  const floorLevels = activeNodes(document)
    .filter((node) => node.getName() && floorTagPrefixes.some((prefix) => node.getName().startsWith(prefix)))
    .map((node) => node.getWorldTranslation()[1])
    .sort((a, b) => a - b);
  if (data.triangleCount > MAX_GEOMETRY_TRIANGLES) {
    findings.push(finding(
      'L3_SAMPLE_LIMIT', 'L3', 'ERROR', data.triangleCount, MAX_GEOMETRY_TRIANGLES, undefined,
      'Floor sampling skipped: geometry exceeds the raycast sampling limit. L3 is therefore unverified, not passed.',
      'Reduce the scene size or use smaller sections; do not treat a skipped L3 check as a pass.',
    ));
    return noHoles;
  }

  const step = profile.walkabilityConfig.surfaceSampleStepMeters
    ?? Math.min(profile.agent.radius * 0.5, profile.voxel.cellSize);
  const width = Math.max(1, Math.ceil((data.bounds.max[0] - data.bounds.min[0]) / step));
  const depth = Math.max(1, Math.ceil((data.bounds.max[2] - data.bounds.min[2]) / step));
  if (width * depth > MAX_GRID_CELLS) {
    findings.push(finding(
      'L3_GRID_LIMIT', 'L3', 'ERROR', width * depth, MAX_GRID_CELLS, undefined,
      'Floor sampling skipped: the raycast grid exceeds the safe size. L3 is therefore unverified, not passed.',
      'Use a larger voxel step or split the scene into sections; do not treat a skipped L3 check as a pass.',
    ));
    return noHoles;
  }

  const { bvh } = makeBvh(data);
  const layerStep = Math.max(profile.voxel.cellHeight * 2, 0.15);
  const occupancy = new Map<number, Set<number>>();
  const heights = new Map<number, Map<number, number[]>>();
  const rayHits = new Map<number, RayHit[]>();
  const topY = data.bounds.max[1] + 0.25;
  const bottomY = data.bounds.min[1] - profile.agent.height - 1;
  const direction = new Vector3(0, -1, 0);
  const upNormalThreshold = Math.cos(profile.agent.maxSlopeDeg * Math.PI / 180);

  for (let iz = 0; iz < depth; iz += 1) {
    const z = data.bounds.min[2] + (iz + 0.5) * step;
    for (let ix = 0; ix < width; ix += 1) {
      const x = data.bounds.min[0] + (ix + 0.5) * step;
      const cell = iz * width + ix;
      const ray = new Ray(new Vector3(x, topY, z), direction);
      const hits = bvh.raycast(ray, DoubleSide, 0, topY - bottomY)
        .filter((hit) => hit.face && hit.face.normal.y >= upNormalThreshold)
        .map((hit) => ({
          y: hit.point.y,
          nodeName: typeof hit.faceIndex === 'number' ? data.faceNodes[hit.faceIndex] ?? null : null,
        }));
      rayHits.set(cell, hits);
      for (const hit of hits) {
        const layer = Math.round(hit.y / layerStep);
        let cells = occupancy.get(layer);
        if (!cells) occupancy.set(layer, cells = new Set());
        cells.add(cell);
        let layerHeights = heights.get(layer);
        if (!layerHeights) heights.set(layer, layerHeights = new Map());
        const cellHeights = layerHeights.get(cell) ?? [];
        if (!cellHeights.some((height) => Math.abs(height - hit.y) < profile.voxel.cellHeight)) cellHeights.push(hit.y);
        layerHeights.set(cell, cellHeights);
      }
    }
  }

  const holes: HoleProbe[] = [];
  const edges: Array<{ position: Vec3; length: number; nodeName: string | null }> = [];
  const minCellsForHole = Math.max(1, Math.ceil(profile.walkabilityConfig.minimumHoleAreaM2 / (step * step)));
  for (const [layer, occupied] of occupancy) {
    if (occupied.size < minCellsForHole * 2) continue;
    let minX = width;
    let maxX = -1;
    let minZ = depth;
    let maxZ = -1;
    for (const cell of occupied) {
      const x = cell % width;
      const z = Math.floor(cell / width);
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minZ = Math.min(minZ, z);
      maxZ = Math.max(maxZ, z);
    }
    const localWidth = maxX - minX + 1;
    const localDepth = maxZ - minZ + 1;
    const layerHeights = heights.get(layer) ?? new Map<number, number[]>();
    let layerDefaultY: number | null = null;
    {
      let sum = 0;
      let count = 0;
      for (const cellHeights of layerHeights.values()) {
        for (const height of cellHeights) { sum += height; count += 1; }
      }
      if (count > 0) layerDefaultY = sum / count;
    }
    if (occupied.size >= minCellsForHole * 2 && localWidth * localDepth <= MAX_GRID_CELLS) {
    const visited = new Uint8Array(localWidth * localDepth);

    for (let localZ = 0; localZ < localDepth; localZ += 1) {
      for (let localX = 0; localX < localWidth; localX += 1) {
        const localIndex = localZ * localWidth + localX;
        const globalCell = (localZ + minZ) * width + localX + minX;
        if (visited[localIndex] || occupied.has(globalCell)) continue;

        const queue = [localIndex];
        const component: number[] = [];
        visited[localIndex] = 1;
        let touchesBounds = false;
        for (let cursor = 0; cursor < queue.length; cursor += 1) {
          const current = queue[cursor];
          const cx = current % localWidth;
          const cz = Math.floor(current / localWidth);
          component.push(current);
          if (cx === 0 || cz === 0 || cx === localWidth - 1 || cz === localDepth - 1) touchesBounds = true;
          for (const [nx, nz] of [[cx - 1, cz], [cx + 1, cz], [cx, cz - 1], [cx, cz + 1]]) {
            if (nx < 0 || nz < 0 || nx >= localWidth || nz >= localDepth) continue;
            const nextLocal = nz * localWidth + nx;
            const nextGlobal = (nz + minZ) * width + nx + minX;
            if (visited[nextLocal] || occupied.has(nextGlobal)) continue;
            visited[nextLocal] = 1;
            queue.push(nextLocal);
          }
        }
        if (touchesBounds || component.length < minCellsForHole) continue;

        const candidateCells: Array<{ cell: number; expectedY: number }> = [];
        const supportingNodeVotes = new Map<string, number>();
        for (const localIndex of component) {
          const cx = localIndex % localWidth;
          const cz = Math.floor(localIndex / localWidth);
          const globalCell = (cz + minZ) * width + cx + minX;
          const nearbyHeights: number[] = [];
          const nearbyCells = new Set<number>();
          for (let radius = 1; radius <= 3 && nearbyHeights.length < 4; radius += 1) {
            for (let dz = -radius; dz <= radius; dz += 1) {
              for (let dx = -radius; dx <= radius; dx += 1) {
                if (Math.max(Math.abs(dx), Math.abs(dz)) !== radius) continue;
                const neighborX = cx + dx;
                const neighborZ = cz + dz;
                if (neighborX < 0 || neighborZ < 0 || neighborX >= localWidth || neighborZ >= localDepth) continue;
                const neighborCell = (neighborZ + minZ) * width + neighborX + minX;
                if (!occupied.has(neighborCell)) continue;
                nearbyCells.add(neighborCell);
                nearbyHeights.push(...(layerHeights.get(neighborCell) ?? []));
              }
            }
          }
          if (nearbyHeights.length === 0 && layerDefaultY === null) continue;
          const expectedY = nearbyHeights.length > 0
            ? nearbyHeights.reduce((sum, value) => sum + value, 0) / nearbyHeights.length
            : layerDefaultY!;
          const tolerance = profile.agent.maxStepHeight + profile.voxel.cellHeight * 0.25;
          const supportingHit = (rayHits.get(globalCell) ?? []).some((hit) => Math.abs(hit.y - expectedY) <= tolerance);
          if (!supportingHit) {
            candidateCells.push({ cell: globalCell, expectedY });
            for (const neighborCell of nearbyCells) {
              for (const hit of rayHits.get(neighborCell) ?? []) {
                if (hit.nodeName && Math.abs(hit.y - expectedY) <= tolerance) {
                  supportingNodeVotes.set(hit.nodeName, (supportingNodeVotes.get(hit.nodeName) ?? 0) + 1);
                }
              }
            }
          }
        }

        if (candidateCells.length < minCellsForHole) continue;
        const area = candidateCells.length * step * step;
        let minCellX = Infinity;
        let maxCellX = -Infinity;
        let minCellZ = Infinity;
        let maxCellZ = -Infinity;
        for (const item of candidateCells) {
          const cellX = item.cell % width;
          const cellZ = Math.floor(item.cell / width);
          minCellX = Math.min(minCellX, cellX);
          maxCellX = Math.max(maxCellX, cellX);
          minCellZ = Math.min(minCellZ, cellZ);
          maxCellZ = Math.max(maxCellZ, cellZ);
        }
        const halfOpeningExtent = Math.max(maxCellX - minCellX + 1, maxCellZ - minCellZ + 1) * step * 0.5;
        const searchRadius = halfOpeningExtent + profile.agent.radius + step;
        const x = data.bounds.min[0] + candidateCells.reduce((sum, item) => sum + (item.cell % width + 0.5) * step, 0) / candidateCells.length;
        const z = data.bounds.min[2] + candidateCells.reduce((sum, item) => sum + (Math.floor(item.cell / width) + 0.5) * step, 0) / candidateCells.length;
        const y = candidateCells.reduce((sum, item) => sum + item.expectedY, 0) / candidateCells.length;
        let lowerY: number | null = null;
        for (const item of candidateCells) {
          for (const hit of rayHits.get(item.cell) ?? []) {
            if (hit.y < item.expectedY - profile.agent.maxStepHeight) lowerY = lowerY === null ? hit.y : Math.max(lowerY, hit.y);
          }
        }
        const taggedFloor = floorLevels.length === 0
          || floorLevels.some((level) => Math.abs(level - y) <= Math.max(profile.agent.maxStepHeight * 2, 0.5));
        if (!taggedFloor) continue;
        // Exclude shelving and ceilings: if the agent cannot stand up inside
        // the opening's headroom, this is not a gameplay floor.
        const headroomRay = new Ray(new Vector3(x, y + 0.05, z), new Vector3(0, 1, 0));
        const blockedAbove = bvh.raycast(headroomRay, DoubleSide, 0, profile.agent.height).some((hit) =>
          hit.face && hit.face.normal.y <= -upNormalThreshold,
        );
        if (blockedAbove) continue;
        const position: Vec3 = [round(x), round(y), round(z)];
        holes.push({
          position,
          area: round(area),
          searchRadius,
          lowerY: lowerY === null ? null : round(lowerY),
          nodeNames: [...supportingNodeVotes.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([name]) => name).slice(0, 10),
        });
      }
    }
    }

    // Check elevated platform edges with horizontal BVH rays. This is a geometric
    // guard check, not an open-edge/topology test, so loose AI meshes remain valid input.
    if (layerHeights.size > 0) {
      const edgeCells = new Set<number>();
      const edgeNodeByCell = new Map<number, string | null>();
      const edgeRayLength = Math.max(profile.agent.radius * 1.5, step * 1.5);
      const guardHeights = [
        Math.min(0.65, profile.agent.height * 0.45),
        Math.min(1.1, profile.agent.height * 0.75),
      ];
      const directions: Array<{ dx: number; dz: number; vector: Vector3 }> = [
        { dx: -1, dz: 0, vector: new Vector3(-1, 0, 0) },
        { dx: 1, dz: 0, vector: new Vector3(1, 0, 0) },
        { dx: 0, dz: -1, vector: new Vector3(0, 0, -1) },
        { dx: 0, dz: 1, vector: new Vector3(0, 0, 1) },
      ];
      const stepTolerance = profile.agent.maxStepHeight + profile.voxel.cellHeight * 0.25;
      for (const cell of occupied) {
        const cellX = cell % width;
        const cellZ = Math.floor(cell / width);
        const cellHeights = layerHeights.get(cell);
        if (!cellHeights?.length) continue;
        const floorY = cellHeights.reduce((sum, height) => sum + height, 0) / cellHeights.length;
        if (floorY < data.bounds.min[1] + profile.agent.maxStepHeight + 0.5) continue;
        const x = data.bounds.min[0] + (cellX + 0.5) * step;
        const z = data.bounds.min[2] + (cellZ + 0.5) * step;
        for (const edge of directions) {
          const neighborX = cellX + edge.dx;
          const neighborZ = cellZ + edge.dz;
          if (neighborX >= 0 && neighborZ >= 0 && neighborX < width && neighborZ < depth) {
            const neighbor = neighborZ * width + neighborX;
            if (occupied.has(neighbor)) continue;
            // A tread/ramp one step away is a walkable connection, not an open edge.
            if ((rayHits.get(neighbor) ?? []).some((hit) => Math.abs(hit.y - floorY) <= stepTolerance)) continue;
          }
          const guarded = guardHeights.some((height) => {
            const ray = new Ray(new Vector3(x, floorY + height, z), edge.vector);
            return bvh.raycast(ray, DoubleSide, 0, edgeRayLength).some((hit) =>
              hit.face && Math.abs(hit.face.normal.dot(edge.vector)) >= 0.65,
            );
          });
          if (!guarded) {
            edgeCells.add(cell);
            const floorHit = (rayHits.get(cell) ?? [])
              .filter((hit) => Math.abs(hit.y - floorY) <= stepTolerance && hit.nodeName)
              .sort((a, b) => Math.abs(a.y - floorY) - Math.abs(b.y - floorY))[0];
            edgeNodeByCell.set(cell, floorHit?.nodeName ?? null);
          }
        }
      }
      const remainingEdges = new Set(edgeCells);
      const minimumEdgeLength = Math.max(0.5, profile.agent.radius);
      while (remainingEdges.size > 0) {
        const seed = remainingEdges.values().next().value as number;
        remainingEdges.delete(seed);
        const queue = [seed];
        const component: number[] = [];
        for (let cursor = 0; cursor < queue.length; cursor += 1) {
          const cell = queue[cursor];
          component.push(cell);
          const cellX = cell % width;
          const cellZ = Math.floor(cell / width);
          for (let dz = -1; dz <= 1; dz += 1) {
            for (let dx = -1; dx <= 1; dx += 1) {
              if (dx === 0 && dz === 0) continue;
              const neighborX = cellX + dx;
              const neighborZ = cellZ + dz;
              if (neighborX < 0 || neighborZ < 0 || neighborX >= width || neighborZ >= depth) continue;
              const neighbor = neighborZ * width + neighborX;
              if (!remainingEdges.delete(neighbor)) continue;
              queue.push(neighbor);
            }
          }
        }
        const edgeLength = component.length * step;
        if (edgeLength < minimumEdgeLength) continue;
        let x = 0;
        let y = 0;
        let z = 0;
        for (const cell of component) {
          x += data.bounds.min[0] + (cell % width + 0.5) * step;
          z += data.bounds.min[2] + (Math.floor(cell / width) + 0.5) * step;
          const cellHeights = layerHeights.get(cell) ?? [];
          y += cellHeights.reduce((sum, height) => sum + height, 0) / Math.max(1, cellHeights.length);
        }
        const nodeVotes = new Map<string, number>();
        for (const cell of component) {
          const nodeName = edgeNodeByCell.get(cell);
          if (nodeName) nodeVotes.set(nodeName, (nodeVotes.get(nodeName) ?? 0) + 1);
        }
        const nodeName = [...nodeVotes.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
        const position: Vec3 = [round(x / component.length), round(y / component.length), round(z / component.length)];
        edges.push({ position, length: round(edgeLength), nodeName });
      }
    }
  }

  return { holes, edges, sampledCells: width * depth, sampleStepMeters: step };
}

function reportUnguardedEdges(navMesh: NavMesh, edges: Array<{ position: Vec3; length: number; nodeName?: string | null }>, profile: PolicyProfile, findings: Finding[]): void {
  const verticalTolerance = Math.max(profile.agent.maxStepHeight, profile.voxel.cellHeight * 2);
  const groups = new Map<string, { length: number; positions: Vec3[]; nodeNames: Set<string>; count: number }>();
  for (const edge of edges) {
    const snapped = snapPoint(navMesh, edge.position, profile);
    if (!snapped.success || Math.abs(snapped.position[1] - edge.position[1]) > verticalTolerance) continue;
    // Cluster by surface node and a 10 m XZ bucket. A 376-edge perimeter then
    // becomes a handful of actionable repair targets instead of 60k tokens.
    const bucketX = Math.floor(edge.position[0] / 10);
    const bucketZ = Math.floor(edge.position[2] / 10);
    const key = `${edge.nodeName ?? '(unknown)'}|${bucketX}|${bucketZ}`;
    const group = groups.get(key) ?? { length: 0, positions: [], nodeNames: new Set<string>(), count: 0 };
    group.length += edge.length;
    group.positions.push(edge.position);
    group.count += 1;
    if (edge.nodeName) group.nodeNames.add(edge.nodeName);
    groups.set(key, group);
  }
  const ranked = [...groups.values()].sort((a, b) => b.length - a.length);
  for (const group of ranked.slice(0, 5)) {
    const position: Vec3 = [
      round(group.positions.reduce((sum, point) => sum + point[0], 0) / group.positions.length),
      round(group.positions.reduce((sum, point) => sum + point[1], 0) / group.positions.length),
      round(group.positions.reduce((sum, point) => sum + point[2], 0) / group.positions.length),
    ];
    findings.push(finding(
      'L3_FLOOR_EDGE', 'L3', 'WARN', `${group.count} edge(s); ${round(group.length)} m total`,
      'continuous edge with a protective barrier', position,
      `Found ${group.count} unguarded edge segment(s) on an elevated walkable surface, ${round(group.length)} m total.`,
      'Add a wall or railing along the group, or confirm that the open edge is an intentional gameplay area. Top 5 longest groups are reported; per-cell segments are aggregated.',
      group.nodeNames.size > 0 ? { nodeNames: [...group.nodeNames].slice(0, 10) } : undefined,
    ));
  }
}

function reportFloorHoles(navMesh: NavMesh, holes: HoleProbe[], profile: PolicyProfile, findings: Finding[], emitFindings = true): HoleProbe[] {
  const confirmed: HoleProbe[] = [];
  const verticalTolerance = Math.max(profile.agent.maxStepHeight, profile.voxel.cellHeight * 2);
  for (const hole of holes) {
    // A shallow shelf/ledge with less than agent height below it is not a
    // gameplay floor opening; it is furniture trim or a bathtub rim.
    if (hole.lowerY !== null && hole.position[1] - hole.lowerY < profile.agent.height) continue;
    const result = createFindNearestPolyResult();
    const extents: Vec3 = [hole.searchRadius, Math.max(profile.agent.height, 1), hole.searchRadius];
    if (!findNearestPoly(result, navMesh, hole.position, extents, DEFAULT_QUERY_FILTER).success) continue;
    if (Math.abs(result.position[1] - hole.position[1]) > verticalTolerance) continue;
    confirmed.push(hole);
    if (emitFindings) findings.push(finding(
      'L3_FLOOR_HOLE', 'L3', 'ERROR', hole.area, 0, hole.position,
      'A support gap was found inside a horizontal surface connected to the walkable navmesh.',
      `Close the opening with floor geometry or mark it as an intentional stair/drop area. The targets are the mesh nodes that form the floor rim around the opening. lowerY=${hole.lowerY ?? 'open-void'}; clearance=${hole.lowerY === null ? 'open' : round(hole.position[1] - hole.lowerY)}m.`,
      hole.nodeNames.length > 0 ? { nodeNames: hole.nodeNames.slice(0, 10) } : undefined,
    ));
  }
  return confirmed;
}

function navOptions(profile: PolicyProfile, radius: number): SoloNavMeshOptions {
  const cellSize = profile.voxel.cellSize;
  const cellHeight = profile.voxel.cellHeight;
  const walkableClimbVoxels = Math.ceil(profile.agent.maxStepHeight / cellHeight);
  const walkableHeightVoxels = Math.ceil(profile.agent.height / cellHeight);
  const walkableRadiusVoxels = Math.ceil(radius / cellSize);
  const build = profile.agent.navmesh;
  return {
    cellSize,
    cellHeight,
    walkableRadiusWorld: radius,
    walkableRadiusVoxels,
    walkableClimbWorld: profile.agent.maxStepHeight,
    walkableClimbVoxels,
    walkableHeightWorld: profile.agent.height,
    walkableHeightVoxels,
    // navcat uses a strict `>` slope comparison. At exactly 0° that rejects a
    // perfectly flat floor, so keep a tiny positive epsilon for the boundary.
    walkableSlopeAngleDegrees: Math.max(profile.agent.maxSlopeDeg, 0.0001),
    borderSize: 0,
    minRegionArea: build.minRegionArea,
    mergeRegionArea: build.mergeRegionArea,
    maxSimplificationError: build.maxSimplificationError,
    maxEdgeLength: build.maxEdgeLength,
    maxVerticesPerPoly: build.maxVerticesPerPoly,
    detailSampleDistance: build.detailSampleDistance,
    detailSampleMaxError: build.detailSampleMaxError,
  };
}

function polygonAreaAndCenter(vertices: number[], polygonIndices: number[]): { area: number; center: Vec3 } {
  let twiceArea = 0;
  let centerX = 0;
  let centerY = 0;
  let centerZ = 0;
  let count = 0;
  for (let offset = 0; offset < polygonIndices.length; offset += 1) {
    const index = polygonIndices[offset];
    const vertex = index * 3;
    const x = vertices[vertex];
    const y = vertices[vertex + 1];
    const z = vertices[vertex + 2];
    const nextIndex = polygonIndices[(offset + 1) % polygonIndices.length] * 3;
    const nx = vertices[nextIndex];
    const nz = vertices[nextIndex + 2];
    twiceArea += x * nz - nx * z;
    centerX += x;
    centerY += y;
    centerZ += z;
    count += 1;
  }
  return {
    area: Math.abs(twiceArea) * 0.5,
    center: count ? [centerX / count, centerY / count, centerZ / count] : [0, 0, 0],
  };
}

function navmeshPolygons(navMesh: NavMesh): { polygons: PolygonInfo[]; components: ComponentInfo[] } {
  const polygons: PolygonInfo[] = [];
  const byRef = new Map<number, PolygonInfo>();
  const nodeByRef = new Map<number, number>();

  for (const tile of Object.values(navMesh.tiles)) {
    for (let polyIndex = 0; polyIndex < tile.polys.length; polyIndex += 1) {
      const poly = tile.polys[polyIndex];
      const nodeIndex = tile.polyNodes[polyIndex];
      if (nodeIndex === undefined) continue;
      const node = navMesh.nodes[nodeIndex];
      if (!node?.allocated) continue;
      const { area, center } = polygonAreaAndCenter(tile.vertices, poly.vertices);
      const info: PolygonInfo = { ref: node.ref, nodeIndex, area, center, component: -1 };
      polygons.push(info);
      byRef.set(info.ref, info);
      nodeByRef.set(info.ref, nodeIndex);
    }
  }

  const components: ComponentInfo[] = [];
  let componentId = 0;
  for (const seed of polygons) {
    if (seed.component !== -1) continue;
    const queue = [seed];
    seed.component = componentId;
    const members: PolygonInfo[] = [];
    for (let cursor = 0; cursor < queue.length; cursor += 1) {
      const current = queue[cursor];
      members.push(current);
      const nodeIndex = nodeByRef.get(current.ref);
      const node = nodeIndex === undefined ? undefined : navMesh.nodes[nodeIndex];
      if (!node) continue;
      for (const linkIndex of node.links) {
        const link = navMesh.links[linkIndex];
        if (!link?.allocated) continue;
        const neighbor = byRef.get(link.toNodeRef);
        if (!neighbor || neighbor.component !== -1) continue;
        neighbor.component = componentId;
        queue.push(neighbor);
      }
    }
    let area = 0;
    let x = 0;
    let y = 0;
    let z = 0;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const item of members) {
      const weight = Math.max(item.area, 1e-6);
      area += item.area;
      x += item.center[0] * weight;
      y += item.center[1] * weight;
      z += item.center[2] * weight;
      minY = Math.min(minY, item.center[1]);
      maxY = Math.max(maxY, item.center[1]);
    }
    const weight = members.reduce((sum, item) => sum + Math.max(item.area, 1e-6), 0);
    components.push({
      id: componentId,
      area,
      center: weight ? [x / weight, y / weight, z / weight] : [0, 0, 0],
      minY,
      maxY,
      polygonRefs: members.map((item) => item.ref),
    });
    componentId += 1;
  }
  return { polygons, components };
}

function compactStats(compact: CompactHeightfield): { stackedColumns: number; maxLayers: number } {
  let stackedColumns = 0;
  let maxLayers = 0;
  for (const cell of compact.cells) {
    maxLayers = Math.max(maxLayers, cell.count);
    if (cell.count > 1) stackedColumns += 1;
  }
  return { stackedColumns, maxLayers };
}

function findMainComponent(components: ComponentInfo[]): ComponentInfo | null {
  if (components.length === 0) return null;
  return [...components].sort((a, b) =>
    b.area - a.area
    || a.minY - b.minY
    || a.center[1] - b.center[1],
  )[0] ?? null;
}

function snapPoint(navMesh: NavMesh, point: Vec3, profile: PolicyProfile): ReturnType<typeof createFindNearestPolyResult> {
  const result = createFindNearestPolyResult();
  const radius = Math.max(profile.agent.radius * 2, 0.5);
  const extents: Vec3 = [radius, Math.max(profile.agent.height, 1), radius];
  return findNearestPoly(result, navMesh, point, extents, DEFAULT_QUERY_FILTER);
}

function markerSnap(navMesh: NavMesh, point: Vec3, profile: PolicyProfile): ReturnType<typeof createFindNearestPolyResult> | null {
  const snapped = snapPoint(navMesh, point, profile);
  if (!snapped.success) return null;
  const horizontalTolerance = Math.max(profile.agent.radius + profile.voxel.cellSize * 2, 0.25);
  const verticalTolerance = Math.max(profile.agent.maxStepHeight, profile.voxel.cellHeight * 2, 0.15);
  const horizontal = Math.hypot(snapped.position[0] - point[0], snapped.position[2] - point[2]);
  return horizontal <= horizontalTolerance && Math.abs(snapped.position[1] - point[1]) <= verticalTolerance
    ? snapped
    : null;
}

function completePath(navMesh: NavMesh, start: Vec3, end: Vec3, profile: PolicyProfile): boolean {
  const radius = Math.max(profile.agent.radius * 2, 0.5);
  const extents: Vec3 = [radius, Math.max(profile.agent.height, 1), radius];
  const result = findPath(navMesh, start, end, extents, DEFAULT_QUERY_FILTER);
  return result.success && (result.flags & FindPathResultFlags.COMPLETE_PATH) !== 0;
}

function automaticStart(actual: NavMeshData, main: ComponentInfo, baseY: number, profile: PolicyProfile): Vec3 {
  const mainPolygons = actual.polygons.filter((polygon) => polygon.component === main.id);
  const nearBase = mainPolygons.filter((polygon) => polygon.center[1] <= baseY + profile.agent.height);
  const candidates = nearBase.length > 0 ? nearBase : mainPolygons;
  const selected = [...candidates].sort((a, b) =>
    a.center[1] - b.center[1]
    || Math.abs(a.center[1] - baseY) - Math.abs(b.center[1] - baseY)
    || b.area - a.area,
  )[0];
  return selected?.center ?? main.center;
}

function nearestWalkableHeight(compact: CompactHeightfield, x: number, z: number, targetY: number, maxVerticalDistance: number): number | null {
  const bounds = compact.bounds;
  const cellX = Math.floor((x - bounds[0]) / compact.cellSize);
  const cellZ = Math.floor((z - bounds[2]) / compact.cellSize);
  if (cellX < 0 || cellZ < 0 || cellX >= compact.width || cellZ >= compact.height) return null;
  const cell = compact.cells[cellZ * compact.width + cellX];
  let nearestY: number | null = null;
  let nearestDistance = Infinity;
  for (let offset = 0; offset < cell.count; offset += 1) {
    const spanIndex = cell.index + offset;
    const span = compact.spans[spanIndex];
    if (!span || compact.areas[spanIndex] === 0) continue;
    const surfaceY = bounds[1] + span.y * compact.cellHeight;
    const distance = Math.abs(targetY - surfaceY);
    if (distance < nearestDistance) {
      nearestY = surfaceY;
      nearestDistance = distance;
    }
  }
  return nearestDistance <= maxVerticalDistance ? nearestY : null;
}

function crossSectionWidthAtPoint(compact: CompactHeightfield, point: Vec3, pathDirection: Vec3, profile: PolicyProfile): number | null {
  // Measure perpendicular to travel so a short stair tread is not mistaken for a narrow doorway.
  const horizontalLength = Math.hypot(pathDirection[0], pathDirection[2]);
  if (horizontalLength <= 1e-6) return null;
  const normalX = -pathDirection[2] / horizontalLength;
  const normalZ = pathDirection[0] / horizontalLength;
  const sampleStep = compact.cellSize * 0.5;
  const maxSideDistance = profile.agent.minDoorWidth * 0.5 + compact.cellSize * 2;
  const verticalTolerance = Math.max(compact.walkableClimbVoxels * compact.cellHeight + compact.cellHeight, compact.cellHeight * 2);
  const surfaceY = nearestWalkableHeight(compact, point[0], point[2], point[1], profile.agent.height);
  if (surfaceY === null) return null;
  const extent = (sign: -1 | 1): number => {
    let lastWalkable = 0;
    for (let distance = sampleStep; distance <= maxSideDistance + 1e-6; distance += sampleStep) {
      const x = point[0] + normalX * distance * sign;
      const z = point[2] + normalZ * distance * sign;
      if (nearestWalkableHeight(compact, x, z, surfaceY, verticalTolerance) === null) break;
      lastWalkable = distance;
    }
    return lastWalkable;
  };
  return extent(-1) + extent(1) + compact.cellSize;
}

function pathMinimumWidth(navMesh: NavMesh, compact: CompactHeightfield, start: Vec3, end: Vec3, profile: PolicyProfile): { width: number | null; position: Vec3 | undefined } {
  const radius = Math.max(profile.agent.radius * 2, 0.5);
  const extents: Vec3 = [radius, Math.max(profile.agent.height, 1), radius];
  const path = findPath(navMesh, start, end, extents, DEFAULT_QUERY_FILTER);
  if (!path.success || path.path.length === 0 || (path.flags & FindPathResultFlags.COMPLETE_PATH) === 0) {
    return { width: null, position: undefined };
  }
  let minWidth = Infinity;
  let minPosition: Vec3 | undefined;
  const points = path.path.map((entry) => entry.position);
  const pathLength = points.slice(0, -1).reduce((sum, point, index) => {
    const next = points[index + 1];
    return sum + (next ? Math.hypot(next[0] - point[0], next[1] - point[1], next[2] - point[2]) : 0);
  }, 0);
  const step = compact.cellSize * 0.5;
  let distanceAlongPath = 0;
  for (let segment = 0; segment + 1 < points.length; segment += 1) {
    const a = points[segment];
    const b = points[segment + 1];
    const distance = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const samples = Math.max(1, Math.ceil(distance / step));
    for (let sample = 0; sample <= samples; sample += 1) {
      const t = sample / samples;
      const along = distanceAlongPath + distance * t;
      if (along < profile.agent.minDoorWidth || pathLength - along < profile.agent.minDoorWidth) continue;
      const point: Vec3 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
      const width = crossSectionWidthAtPoint(compact, point, [b[0] - a[0], b[1] - a[1], b[2] - a[2]], profile);
      if (width !== null && width < minWidth) {
        minWidth = width;
        minPosition = point;
      }
    }
    distanceAlongPath += distance;
  }
  return { width: Number.isFinite(minWidth) ? minWidth : null, position: minPosition };
}

/**
 * Measure a route against the raw (zero-radius) heightfield, but take the path
 * itself from the radius-aware navmesh whenever that path exists. A raw path
 * can hug a doorway jamb, and a cross-section taken at that corner understates
 * a passage the agent can actually traverse. When the radius-aware path is
 * missing, the raw path is the only way to measure how narrow the obstruction is.
 */
function routeMinimumWidth(
  actualMesh: NavMesh,
  rawMesh: NavMesh,
  rawCompact: CompactHeightfield,
  start: Vec3,
  end: Vec3,
  profile: PolicyProfile,
): { width: number | null; position: Vec3 | undefined } {
  const actual = pathMinimumWidth(actualMesh, rawCompact, start, end, profile);
  if (actual.width !== null) return actual;
  return pathMinimumWidth(rawMesh, rawCompact, start, end, profile);
}

function navMeshOverlay(navMesh: NavMesh): WalkableMeshData {
  const positions: number[] = [];
  const indices: number[] = [];
  for (const tile of Object.values(navMesh.tiles)) {
    for (const polygon of tile.polys) {
      if (polygon.vertices.length < 3) continue;
      const base = positions.length / 3;
      for (const index of polygon.vertices) {
        positions.push(tile.vertices[index * 3], tile.vertices[index * 3 + 1], tile.vertices[index * 3 + 2]);
      }
      for (let vertex = 1; vertex + 1 < polygon.vertices.length; vertex += 1) {
        indices.push(base, base + vertex, base + vertex + 1);
      }
    }
  }
  return { positions, indices };
}

function analyzeReachability(
  document: Document,
  profile: PolicyProfile,
  data: SceneGeometry,
  actual: NavMeshData,
  raw: NavMeshData,
  main: ComponentInfo,
  holes: HoleProbe[],
  findings: Finding[],
): void {
  const significantComponents = actual.components.filter((component) => component.area >= 0.5);
  if (significantComponents.length > 1) {
    let nearestPair: [ComponentInfo, ComponentInfo] | null = null;
    let nearestDistance = Infinity;
    for (let left = 0; left < significantComponents.length; left += 1) {
      for (let right = left + 1; right < significantComponents.length; right += 1) {
        const a = significantComponents[left];
        const b = significantComponents[right];
        const distance = Math.hypot(a.center[0] - b.center[0], a.center[1] - b.center[1], a.center[2] - b.center[2]);
        if (distance < nearestDistance) {
          nearestDistance = distance;
          nearestPair = [a, b];
        }
      }
    }
    if (nearestPair) {
      const [a, b] = nearestPair;
      const formatPoint = (point: Vec3): string => `[${point.map(round).join(', ')}]`;
      findings.push(finding(
        'L4_DISCONNECTED_ISLANDS', 'L4', 'WARN', significantComponents.length, '1 connected walkable component', a.center,
        `The agent-valid navmesh contains ${significantComponents.length} disconnected islands with area at least 0.5 m².`,
        `Nearest component centers: ${formatPoint(a.center)} (${round(a.area)} m²) and ${formatPoint(b.center)} (${round(b.area)} m²), approximately ${round(nearestDistance)} m apart. This check does not require SPAWN_ or ZONE_ markers.`,
      ));
    }
  }
  const nodes = activeNodes(document);
  const spawnTags: TagNode[] = [];
  const zoneTags: TagNode[] = [];
  for (const node of nodes) {
    const name = node.getName();
    if (name.startsWith('SPAWN_')) spawnTags.push({ name, position: node.getWorldTranslation() });
    if (name.startsWith('ZONE_')) zoneTags.push({ name, position: node.getWorldTranslation() });
  }

  const explicitSpawn = spawnTags[0];
  const baseY = data.bounds.min[1];
  const start = explicitSpawn?.position ?? automaticStart(actual, main, baseY, profile);
  // A general profile with requiredNodes: [] must not demand Smogport-style
  // SPAWN_/ZONE_ markers. The legacy completeness check applies only when the
  // profile explicitly opts into both markers; a custom profile that requires
  // only SPAWN_ must not be failed for a missing ZONE_ it never asked for.
  const requiresGameplayTags = profile.requiredNodes.some((rule) => rule.prefix === 'SPAWN_')
    && profile.requiredNodes.some((rule) => rule.prefix === 'ZONE_');
  if (requiresGameplayTags && (!explicitSpawn || zoneTags.length === 0)) {
    const startNote = explicitSpawn
      ? `Using explicit start marker ${explicitSpawn.name}.`
      : 'Start was chosen automatically on the largest walkable surface near the scene base.';
    findings.push(finding(
      'L4_TAGS_MISSING', 'L4', 'ERROR', `${spawnTags.length} SPAWN, ${zoneTags.length} ZONE`, 'at least one SPAWN_ and one ZONE_ node',
      start,
      `The scene does not contain the full set of explicit SPAWN_/ZONE_ markers. ${startNote}`,
      'Add SPAWN_ and ZONE_ nodes near gameplay locations to validate target reachability.',
    ));
  }

  const configuredNodes = new Map<string, TagNode[]>();
  for (const rule of profile.requiredNodes) {
    const matches = nodes
      .filter((node) => node.getName().startsWith(rule.prefix))
      .map((node) => ({ name: node.getName(), position: node.getWorldTranslation() }));
    configuredNodes.set(rule.prefix, matches);
    if (matches.length < rule.min) {
      const missing = finding(
        'L4_REQUIRED_NODES_MISSING', 'L4', 'ERROR', matches.length, rule.min, undefined,
        `The scene has ${matches.length} node(s) with prefix ${rule.prefix}; the profile requires at least ${rule.min}.`,
        `Add at least ${rule.min} gameplay node(s) whose names start with ${rule.prefix}.`,
      );
      // The node does not exist yet, so there is no honest node target. The
      // suggested coordinate belongs to the remediation payload only.
      missing.remediation = { action: 'add_required_node', prefix: rule.prefix, min: rule.min, suggestedPosition: [...start] };
      findings.push(missing);
    }
  }

  const startSnap = markerSnap(actual.mesh, start, profile);
  if (!startSnap) {
    findings.push(finding(
      'L4_SPAWN_NOT_ON_NAVMESH', 'L4', 'ERROR', start.join(', '), 'point on navmesh', start,
      'The start point could not be snapped to a walkable surface.',
      'Move SPAWN_ onto the floor and check agent height and floor geometry.',
      explicitSpawn ? { nodeNames: [explicitSpawn.name] } : undefined,
    ));
    return;
  }

  for (const rule of profile.requiredNodes) {
    if (!rule.mustBeReachable || rule.prefix === 'ZONE_') continue;
    const targets = (configuredNodes.get(rule.prefix) ?? []).filter((target) => !target.name.startsWith('ZONE_'));
    if (targets.length === 0) continue;
    if (!explicitSpawn) {
      findings.push(finding(
        'L4_REQUIRED_NODE_START_MISSING', 'L4', 'ERROR', targets.length, 'explicit SPAWN_ node', targets[0].position,
        `Cannot check reachability for nodes with prefix ${rule.prefix}: no explicit SPAWN_ start node is present.`,
        'Add a SPAWN_ node at the agent start point to validate targets from the gameplay start.',
      ));
      continue;
    }
    for (const target of targets) {
      const targetSnap = markerSnap(actual.mesh, target.position, profile);
      if (!targetSnap) {
        findings.push(finding(
          'L4_REQUIRED_NODE_NOT_ON_NAVMESH', 'L4', 'ERROR', target.name, 'point on navmesh', target.position,
          `Marker ${target.name} does not land on a walkable surface.`,
          'Place the marker on the floor and check local clearance above it.',
          { nodeNames: [target.name] },
        ));
        continue;
      }
      if (!completePath(actual.mesh, start, target.position, profile)) {
        findings.push(finding(
          'L4_REQUIRED_NODE_UNREACHABLE', 'L4', 'ERROR', target.name, 'complete path from the start point', target.position,
          `Node ${target.name} is unreachable from SPAWN_ on the navmesh.`,
          'Check passages, stairs, height changes and surface continuity.',
          { nodeNames: [target.name] },
        ));
      }
    }
  }

  for (const zone of zoneTags) {
    const zoneRules = profile.requiredNodes.filter((rule) => zone.name.startsWith(rule.prefix));
    if (zoneRules.length > 0 && !zoneRules.some((rule) => rule.mustBeReachable)) continue;
    const zoneSnap = markerSnap(actual.mesh, zone.position, profile);
    if (!zoneSnap) {
      findings.push(finding(
        'L4_ZONE_NOT_ON_NAVMESH', 'L4', 'ERROR', zone.name, 'point on navmesh', zone.position,
        `Zone ${zone.name} does not land on a walkable surface.`,
        'Place the zone marker on the floor and check local clearance above it.',
        { nodeNames: [zone.name] },
      ));
      continue;
    }

    const path = findPath(actual.mesh, start, zone.position, [Math.max(profile.agent.radius * 2, 0.5), Math.max(profile.agent.height, 1), Math.max(profile.agent.radius * 2, 0.5)], DEFAULT_QUERY_FILTER);
    const reachable = path.success && (path.flags & FindPathResultFlags.COMPLETE_PATH) !== 0;
    if (!reachable) {
      findings.push(finding(
        'L4_ZONE_UNREACHABLE', 'L4', 'ERROR', zone.name, 'complete path from the start point', zone.position,
        `Zone ${zone.name} is unreachable from the start point on the navmesh.`,
        'Check passages, stairs, height changes and surface continuity.',
        { nodeNames: [zone.name] },
      ));
    }

    const rawStart = snapPoint(raw.mesh, start, profile);
    const rawZone = snapPoint(raw.mesh, zone.position, profile);
    if (rawStart.success && rawZone.success) {
      const bottleneck = routeMinimumWidth(actual.mesh, raw.mesh, raw.compact, rawStart.position, rawZone.position, profile);
      if (bottleneck.width !== null && bottleneck.width + raw.compact.cellSize < profile.agent.minDoorWidth - 1e-6) {
        const location = bottleneck.position ?? zone.position;
        const severity: Finding['severity'] = bottleneck.width + raw.compact.cellSize * 2 < profile.agent.minDoorWidth - 1e-6 ? 'ERROR' : 'WARN';
        findings.push(finding(
          'L4_BOTTLENECK', 'L4', severity, round(bottleneck.width), profile.agent.minDoorWidth, location,
          severity === 'ERROR'
            ? 'The shortest route contains a passage narrower than the minimum doorway width.'
            : 'The passage width estimate is below the threshold within voxel-grid tolerance.',
          severity === 'ERROR'
            ? 'Widen the passage so the configured agent can pass.'
            : 'Reduce the voxel size or slightly widen the passage to confirm.',
        ));
      }
    }
  }

  // Probe routes from the start to distant sectors of the primary connected component.
  // This runs without gameplay tags and complements explicit SPAWN_ → ZONE_ checks.
  const rawStart = snapPoint(raw.mesh, start, profile);
  if (rawStart.success) {
    const rawStartComponent = raw.polygons.find((polygon) => polygon.ref === rawStart.nodeRef)?.component;
    const sectors = new Map<number, PolygonInfo>();
    for (const polygon of raw.polygons) {
      if (rawStartComponent === undefined || polygon.component !== rawStartComponent) continue;
      const dx = polygon.center[0] - start[0];
      const dz = polygon.center[2] - start[2];
      const distance = Math.hypot(dx, dz);
      if (distance < profile.agent.minDoorWidth * 2) continue;
      const sector = (Math.floor((Math.atan2(dz, dx) + Math.PI) / (Math.PI * 2) * 16) + 16) % 16;
      const previous = sectors.get(sector);
      if (!previous || Math.hypot(previous.center[0] - start[0], previous.center[2] - start[2]) < distance) sectors.set(sector, polygon);
    }
    let narrowest: { width: number; position: Vec3 } | null = null;
    for (const target of sectors.values()) {
      const rawTarget = snapPoint(raw.mesh, target.center, profile);
      if (!rawTarget.success) continue;
      const route = routeMinimumWidth(actual.mesh, raw.mesh, raw.compact, rawStart.position, rawTarget.position, profile);
      if (route.width !== null && route.position && route.width + raw.compact.cellSize < profile.agent.minDoorWidth - 1e-6
        && (!narrowest || route.width < narrowest.width)) {
        narrowest = { width: route.width, position: route.position };
      }
    }
    const alreadyReported = narrowest && findings.some((item) => item.ruleId === 'L4_BOTTLENECK' && item.position
      && Math.hypot(item.position[0] - narrowest.position[0], item.position[1] - narrowest.position[1], item.position[2] - narrowest.position[2]) < 1);
    if (narrowest && !alreadyReported) {
      const severity: Finding['severity'] = narrowest.width + raw.compact.cellSize * 2 < profile.agent.minDoorWidth - 1e-6 ? 'ERROR' : 'WARN';
      findings.push(finding(
        'L4_BOTTLENECK', 'L4', severity, round(narrowest.width), profile.agent.minDoorWidth, narrowest.position,
        severity === 'ERROR'
          ? 'A narrow passage below the minimum width was found while probing the connected navigation mesh.'
          : 'A passage may be narrower than the configured minimum within voxel-grid tolerance.',
        severity === 'ERROR'
          ? 'Widen this passage for the configured agent.'
          : 'Reduce the voxel size or widen the passage to confirm its clearance.',
      ));
    }
  }

  const zonesAtLanding = (position: Vec3): boolean => {
    const verticalTolerance = Math.max(profile.agent.maxStepHeight, profile.voxel.cellHeight * 2, 0.15);
    return zoneTags.some((zone) => {
      const horizontal = Math.hypot(zone.position[0] - position[0], zone.position[2] - position[2]);
      return horizontal <= 1.5 && Math.abs(zone.position[1] - position[1]) <= verticalTolerance;
    });
  };
  for (const hole of holes) {
    if (hole.lowerY === null || hole.position[1] - hole.lowerY <= profile.agent.maxStepHeight) continue;
    const landing: Vec3 = [hole.position[0], hole.lowerY + 0.1, hole.position[2]];
    const landingSnap = snapPoint(actual.mesh, landing, profile);
    if (!landingSnap.success) continue;
    const nearbyUpper = nearestWalkablePoint(actual.mesh, hole.position, hole.position[1], hole.searchRadius, profile);
    if (!nearbyUpper || completePath(actual.mesh, landing, nearbyUpper, profile)) continue;
    const severity: Finding['severity'] = zonesAtLanding(landing) ? 'ERROR' : 'WARN';
    findings.push(finding(
      'L4_FALL_TRAP', 'L4', severity, round(hole.position[1] - hole.lowerY), profile.agent.maxStepHeight, landing,
      'The opening allows a fall into a lower walkable area without a return route to the upper level.',
      'Add a return stair/route or guard the drop. If the lower area is gameplay space, tag it with ZONE_.',
    ));
  }

  const totalNavmeshArea = actual.components.reduce((sum, component) => sum + component.area, 0);
  const coverage = totalNavmeshArea > 0 ? main.area / totalNavmeshArea * 100 : 0;
  const minWalkableAreaM2 = profile.walkabilityConfig.minWalkableAreaM2 ?? 0;
  const areaTooSmall = totalNavmeshArea > 0 && minWalkableAreaM2 > 0 && totalNavmeshArea < minWalkableAreaM2;
  if (totalNavmeshArea <= 0) {
    findings.push(finding(
      'L4_NO_WALKABLE_SURFACE', 'L4', 'ERROR', 0, '> 0 m²', undefined,
      'No horizontal surfaces suitable for walking were found.',
      'Add floors or check vertex winding and surface slope.',
    ));
  } else if (areaTooSmall) {
    findings.push(finding(
      'L4_WALKABLE_AREA_LOW', 'L4', 'ERROR', round(totalNavmeshArea), minWalkableAreaM2,
      main.center,
      `The total agent-valid navmesh area is only ${round(totalNavmeshArea)} m², below the profile minimum of ${minWalkableAreaM2} m².`,
      'A high connected percentage on a tiny surface (a car roof, shelf or 1–2 m AI building) is not a playable slot. Add real floor area or use a prop/interior profile with explicit small-area limits.',
    ));
  } else if (coverage < 20) {
    findings.push(finding(
      'L4_WALKABLE_AREA_LOW', 'L4', coverage < 5 ? 'ERROR' : 'WARN', round(coverage), 20,
      main.center,
      'The main connected component is less than 20% of the agent-valid navigation-mesh area.',
      'The percentage is connected navmesh area divided by total agent-valid navmesh area. Compare rawHorizontalAreaM2 and navmeshAreaM2 separately; check slope, clearance, voxel resolution, and disconnected floor sections.',
    ));
  }
}

function nearestWalkablePoint(
  navMesh: NavMesh,
  position: Vec3,
  expectedY: number,
  searchDistance: number,
  profile: PolicyProfile,
): Vec3 | null {
  // A vertical extent as large as the agent height can snap onto the lower
  // landing through the hole. Keep the search close to the upper floor and
  // widen it in XZ so wide openings can still find their supporting rim.
  const verticalTolerance = Math.max(profile.agent.maxStepHeight, profile.voxel.cellHeight * 2, 0.05);
  const horizontalExtent = Math.max(searchDistance, profile.agent.radius * 2, 0.5);
  const extents: Vec3 = [horizontalExtent, verticalTolerance, horizontalExtent];
  const result = createFindNearestPolyResult();
  const query: Vec3 = [position[0], expectedY, position[2]];
  return findNearestPoly(result, navMesh, query, extents, DEFAULT_QUERY_FILTER).success ? result.position : null;
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

export function analyzeWalkability(
  document: Document,
  profile: PolicyProfile,
  metrics: SceneMetrics,
  findings: Finding[],
  options: WalkabilityOptions = {},
): WalkabilityResult {
  const noSurfaceResult: FloorCheckResult = { holes: [], edges: [], sampledCells: 0, sampleStepMeters: 0 };
  const geometry = extractSceneGeometry(document, profile);
  if (geometry.culledSmallNodes > 0) {
    findings.push(finding(
      'L4_SMALL_GEOMETRY_CULLED', 'L4', 'WARN', geometry.culledSmallNodes,
      'unculled small geometry instances', undefined,
      'Some small meshes were excluded from the navmesh by profile size thresholds.',
      'Review culledSmallGeometryInstances; add required blockers via includeNodePrefixes or lower geometry thresholds.',
    ));
  }
  const emptyResult = (surfaceResult = noSurfaceResult): WalkabilityResult => ({
    metrics: {
      floorHoleCount: surfaceResult.holes.length,
      walkableAreaPercent: 0,
      rawHorizontalAreaM2: round(geometry.horizontalArea),
      navmeshAreaM2: 0,
      mainConnectedAreaM2: 0,
      navmeshPolygons: 0,
      stackedVoxelColumns: 0,
      maxLayersPerColumn: 0,
      navInputTriangles: geometry.triangleCount,
      excludedGeometryNodes: geometry.excludedNodes,
      culledSmallGeometryInstances: geometry.culledSmallNodes,
      surfaceSampleStepMeters: surfaceResult.sampleStepMeters,
      surfaceSampleCells: surfaceResult.sampledCells,
    },
    mesh: { positions: [], indices: [] },
    surfaceResult,
  });
  if (geometry.triangleCount === 0) {
    findings.push(finding(
      'L4_NO_STRUCTURAL_GEOMETRY', 'L4', 'ERROR', geometry.triangleCount, '> 0 triangles', undefined,
      'No geometry remains for navigation analysis after filtering.',
      'Check the walkabilityConfig.geometry include/exclude prefixes in the profile.',
    ));
    return emptyResult();
  }
  if (geometry.triangleCount > MAX_GEOMETRY_TRIANGLES) {
    findings.push(finding(
      'L4_GEOMETRY_LIMIT', 'L4', 'WARN', geometry.triangleCount, MAX_GEOMETRY_TRIANGLES, undefined,
      'Navmesh build skipped: structural geometry exceeds the safe limit.',
      'Reduce scene geometry before walkability analysis.',
    ));
    return emptyResult();
  }
  if (geometry.indices.length < 3) {
    findings.push(finding(
      'L4_NO_STRUCTURAL_GEOMETRY', 'L4', 'ERROR', geometry.triangleCount, '> 0 triangles', undefined,
      'No triangle geometry remains for navigation analysis after filtering.',
      'Check vertex winding, primitive mode and walkabilityConfig.geometry filtering.',
    ));
    return emptyResult();
  }
  if (geometry.horizontalArea <= 0) {
    findings.push(finding(
      'L4_NO_WALKABLE_SURFACE', 'L4', 'ERROR', 0, '> 0 m²', undefined,
      'No horizontal surfaces suitable for walking were found.',
      'Add floors or check vertex winding and surface slope.',
    ));
    return emptyResult();
  }

  const floorResult = options.surfaceResult ?? findFloorHoles(document, geometry, profile, findings);
  const heightVoxels = Math.ceil(profile.agent.height / profile.voxel.cellHeight);
  const climbVoxels = Math.ceil(profile.agent.maxStepHeight / profile.voxel.cellHeight);
  if (heightVoxels > 255 || climbVoxels > 255) {
    findings.push(finding(
      'L4_VOXEL_LIMIT', 'L4', 'ERROR', Math.max(heightVoxels, climbVoxels), 255, undefined,
      'The agent height or step exceeds the compact span range of the voxel navmesh.',
      'Increase voxel.cellHeight or reduce the agent height/step; navcat stores span height in one byte.',
    ));
    return emptyResult(floorResult);
  }
  const dimensions = [
    geometry.bounds.max[0] - geometry.bounds.min[0],
    geometry.bounds.max[1] - geometry.bounds.min[1],
    geometry.bounds.max[2] - geometry.bounds.min[2],
  ];
  const voxelGridCells = Math.ceil(dimensions[0] / profile.voxel.cellSize) * Math.ceil(dimensions[2] / profile.voxel.cellSize);
  if (!Number.isFinite(voxelGridCells) || voxelGridCells > MAX_NAV_CELLS) {
    findings.push(finding(
      'L4_GRID_LIMIT', 'L4', 'ERROR', voxelGridCells, MAX_NAV_CELLS, undefined,
      'Layered heightfield build skipped: XZ grid exceeds the safe limit. L4 is unverified, not passed.',
      'Increase cellSize or split the scene into sections; do not treat a skipped L4 check as a pass.',
    ));
    return emptyResult(floorResult);
  }

  let rawResult: SoloNavMeshResult;
  let actualResult: SoloNavMeshResult;
  try {
    const input = { positions: geometry.positions, indices: geometry.indices };
    const rawOptions = navOptions(profile, 0);
    const actualOptions = navOptions(profile, profile.agent.radius);
    rawResult = generateSoloNavMesh(input, rawOptions);
    actualResult = generateSoloNavMesh(input, actualOptions);
    if (!actualResult.navMesh) throw new Error('navcat did not return a navmesh using the agent radius.');
    if (!rawResult.navMesh) throw new Error('navcat did not return a raw navmesh for bottleneck analysis.');
  } catch (error) {
    findings.push(finding(
      'L4_NAVMESH_BUILD_FAILED', 'L4', 'ERROR', error instanceof Error ? error.message : String(error),
      'successful CompactHeightfield/NavMesh', undefined,
      'Could not build the layered voxel navmesh.',
      'Check world transforms, coordinate range and profile settings.',
    ));
    return emptyResult(floorResult);
  }

  const buildWarnings = [...actualResult.intermediates.buildContext.logs, ...rawResult.intermediates.buildContext.logs]
    .filter((log) => log.type >= 1);
  if (buildWarnings.length > 0) {
    findings.push(finding(
      'L4_NAVMESH_BUILD_WARNINGS', 'L4', 'WARN', buildWarnings.length, 'no navmesh build warnings', undefined,
      'The navmesh generator reported warnings that may have dropped connections or detail.',
      `Messages: ${[...new Set(buildWarnings.map((log) => log.message))].slice(0, 5).join('; ')}`,
    ));
  }

  const actualGraph = navmeshPolygons(actualResult.navMesh);
  const rawGraph = navmeshPolygons(rawResult.navMesh);
  const baseY = metrics.boundsMeters.min[1];
  const main = findMainComponent(actualGraph.components);
  if (!main) {
    findings.push(finding(
      'L4_NAVMESH_EMPTY', 'L4', 'ERROR', actualResult.intermediates.compactHeightfield.spanCount, '> 0 connected polygons', undefined,
      'No connected navmesh remains for the configured agent after voxelization.',
      'Widen passages, remove low ceilings or check floor orientation.',
    ));
    return emptyResult(floorResult);
  }

  const confirmedHoles = reportFloorHoles(actualResult.navMesh, floorResult.holes, profile, findings, options.reportSurfaceFindings !== false);
  if (options.reportSurfaceFindings !== false) reportUnguardedEdges(actualResult.navMesh, floorResult.edges, profile, findings);

  const actualData: NavMeshData = {
    mesh: actualResult.navMesh,
    compact: actualResult.intermediates.compactHeightfield,
    polygons: actualGraph.polygons,
    components: actualGraph.components,
    polygonCount: actualGraph.polygons.length,
    ...compactStats(actualResult.intermediates.compactHeightfield),
  };
  const rawData: NavMeshData = {
    mesh: rawResult.navMesh,
    compact: rawResult.intermediates.compactHeightfield,
    polygons: rawGraph.polygons,
    components: rawGraph.components,
    polygonCount: rawGraph.polygons.length,
    ...compactStats(rawResult.intermediates.compactHeightfield),
  };
  analyzeReachability(document, profile, geometry, actualData, rawData, main, confirmedHoles, findings);
  analyzeConnectorRoutes(document, profile, actualResult.navMesh, options.agentId, findings);
  const rawStats = compactStats(rawResult.intermediates.compactHeightfield);
  const totalNavmeshArea = actualGraph.components.reduce((sum, component) => sum + component.area, 0);
  const walkableAreaPercent = totalNavmeshArea > 0 ? round(main.area / totalNavmeshArea * 100) : 0;
  const areaThreshold = walkableAreaPercent < 20;
  const hasNavigationProblem = findings.some((item) => item.layer === 'L4' && (item.severity === 'ERROR' || item.severity === 'WARN'));
  if (!areaThreshold && confirmedHoles.length === 0 && !hasNavigationProblem) {
    const nodes = activeNodes(document);
    const hasSpawn = nodes.some((node) => node.getName().startsWith('SPAWN_'));
    const hasZone = nodes.some((node) => node.getName().startsWith('ZONE_'));
    findings.push(finding(
      'L4_NAVMESH_READY', 'L4', 'INFO', actualGraph.polygons.length, 'navmesh built', main.center,
      'A layered navmesh was built for the agent size, step and slope.',
      hasSpawn && hasZone
        ? 'Reachability from SPAWN_ was checked; unreachable nodes are listed separately.'
        : 'Add a complete SPAWN_/ZONE_ set to validate gameplay routes.',
    ));
  }

  return {
    metrics: {
      floorHoleCount: confirmedHoles.length,
      walkableAreaPercent,
      rawHorizontalAreaM2: round(geometry.horizontalArea),
      navmeshAreaM2: round(totalNavmeshArea),
      mainConnectedAreaM2: round(main.area),
      navmeshPolygons: actualGraph.polygons.length,
      stackedVoxelColumns: rawStats.stackedColumns,
      maxLayersPerColumn: rawStats.maxLayers,
      navInputTriangles: geometry.triangleCount,
      excludedGeometryNodes: geometry.excludedNodes,
      culledSmallGeometryInstances: geometry.culledSmallNodes,
      surfaceSampleStepMeters: floorResult.sampleStepMeters,
      surfaceSampleCells: floorResult.sampledCells,
    },
    mesh: navMeshOverlay(actualResult.navMesh),
    surfaceResult: floorResult,
  };
}

function analyzeConnectorRoutes(
  document: Document,
  profile: PolicyProfile,
  navMesh: NavMesh,
  agentId: string | undefined,
  findings: Finding[],
): void {
  if (!profile.checks.connectors || !profile.connectors || !agentId) return;
  const pointProfiles = new Map(profile.connectors.points.map((point) => [point.id, point]));
  const nodes = activeNodes(document);
  const resolvePoint = (id: string): Vec3 | null => {
    const point = pointProfiles.get(id);
    if (!point) return null;
    const matches = nodes.filter((node) => node.getName() === point.nodeName);
    return matches.length === 1 ? matches[0].getWorldTranslation() : null;
  };
  const checkDirection = (fromId: string, toId: string): boolean => {
    const start = resolvePoint(fromId);
    const end = resolvePoint(toId);
    if (!start || !end) return false;
    const startSnap = markerSnap(navMesh, start, profile);
    const endSnap = markerSnap(navMesh, end, profile);
    return Boolean(startSnap && endSnap && completePath(navMesh, start, end, profile));
  };

  for (const route of profile.connectors.routes) {
    if (!route.agentIds.includes(agentId)) continue;
    const failedDirections: string[] = [];
    if (!checkDirection(route.from, route.to)) failedDirections.push(`${route.from} → ${route.to}`);
    if (route.bidirectional && !checkDirection(route.to, route.from)) failedDirections.push(`${route.to} → ${route.from}`);
    if (failedDirections.length > 0) {
      const from = pointProfiles.get(route.from)!;
      const to = pointProfiles.get(route.to)!;
      findings.push(finding(
        'L4_CONNECTOR_ROUTE_UNREACHABLE', 'L4', 'ERROR', failedDirections.join('; '), 'complete path between connectors', resolvePoint(route.from) ?? undefined,
        `The connector route between ${from.id} and ${to.id} is unreachable for the agent on the navmesh: ${failedDirections.join('; ')}.`,
        'Check surface continuity at slot edges, passage width and neighboring slot coordinates.',
        { nodeNames: [from.nodeName, to.nodeName] },
      ));
    }
  }
}
