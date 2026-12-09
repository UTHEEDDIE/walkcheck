import { Accessor, Document, NodeIO } from '@gltf-transform/core';
import { describe, expect, it } from 'vitest';
import { analyzeSceneBytes } from '../src/analysis.js';
import { loadProfile } from '../src/profile.js';

type Point = [number, number, number];

function addQuad(positions: number[], indices: number[], a: Point, b: Point, c: Point, d: Point): void {
  const base = positions.length / 3;
  positions.push(...a, ...b, ...c, ...d);
  indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
}

function addBox(positions: number[], indices: number[], x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): void {
  addQuad(positions, indices, [x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0]);
  addQuad(positions, indices, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]);
  addQuad(positions, indices, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]);
  addQuad(positions, indices, [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]);
  addQuad(positions, indices, [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1, y0, z0]);
  addQuad(positions, indices, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]);
}

async function makeGlb(
  positions: number[],
  indices: number[],
  tags: Array<{ name: string; position: Point; rotation?: [number, number, number, number] }> = [],
  extraMeshes: Array<{ name: string; positions: number[]; indices: number[] }> = [],
): Promise<Uint8Array> {
  const document = new Document();
  const buffer = document.createBuffer('scene-buffer');
  const position = document.createAccessor('positions', buffer)
    .setType(Accessor.Type.VEC3)
    .setArray(new Float32Array(positions));
  const index = document.createAccessor('indices', buffer)
    .setType(Accessor.Type.SCALAR)
    .setArray(new Uint32Array(indices));
  const primitive = document.createPrimitive().setAttribute('POSITION', position).setIndices(index);
  const mesh = document.createMesh('structural-mesh').addPrimitive(primitive);
  const geometryNode = document.createNode('STRUCTURE_main').setMesh(mesh);
  const scene = document.createScene('main-scene').addChild(geometryNode);
  for (const extra of extraMeshes) {
    const extraPosition = document.createAccessor(`${extra.name}-positions`, buffer)
      .setType(Accessor.Type.VEC3)
      .setArray(new Float32Array(extra.positions));
    const extraIndex = document.createAccessor(`${extra.name}-indices`, buffer)
      .setType(Accessor.Type.SCALAR)
      .setArray(new Uint32Array(extra.indices));
    const extraPrimitive = document.createPrimitive().setAttribute('POSITION', extraPosition).setIndices(extraIndex);
    const extraMesh = document.createMesh(`${extra.name}-mesh`).addPrimitive(extraPrimitive);
    scene.addChild(document.createNode(extra.name).setMesh(extraMesh));
  }
  for (const tag of tags) {
    const node = document.createNode(tag.name).setTranslation(tag.position);
    if (tag.rotation) node.setRotation(tag.rotation);
    scene.addChild(node);
  }
  document.getRoot().setDefaultScene(scene);
  return new NodeIO().writeBinary(document);
}

function addRoom(positions: number[], indices: number[], doorWidth: number): void {
  addQuad(positions, indices, [0, 0, 0], [0, 0, 4], [8, 0, 4], [8, 0, 0]);
  addBox(positions, indices, 0, 0, 0, 0.12, 2.5, 4);
  addBox(positions, indices, 7.88, 0, 0, 8, 2.5, 4);
  addBox(positions, indices, 0, 0, 0, 8, 2.5, 0.12);
  addBox(positions, indices, 0, 0, 3.88, 8, 2.5, 4);

  const openingStart = (4 - doorWidth) / 2;
  const openingEnd = openingStart + doorWidth;
  addBox(positions, indices, 3.94, 0, 0.12, 4.06, 2.5, openingStart);
  addBox(positions, indices, 3.94, 0, openingEnd, 4.06, 2.5, 3.88);
  addBox(positions, indices, 3.94, 2.1, openingStart, 4.06, 2.5, openingEnd);
}

describe('Walkcheck Stage 2', () => {
  it('runs per-agent navmeshes and connector routes for an outdoor slot', async () => {
    const positions: number[] = [];
    const indices: number[] = [];
    addQuad(positions, indices, [0, 0, 0], [0, 0, 8], [12, 0, 8], [12, 0, 0]);
    const scene = await makeGlb(positions, indices, [
      { name: 'SPAWN_west', position: [1, 0, 4] },
      { name: 'ZONE_east', position: [11, 0, 4] },
      { name: 'CONNECTOR_WEST', position: [0, 0, 4], rotation: [0, Math.SQRT1_2, 0, Math.SQRT1_2] },
      { name: 'CONNECTOR_EAST', position: [12, 0, 4], rotation: [0, -Math.SQRT1_2, 0, Math.SQRT1_2] },
    ]);
    const loaded = await loadProfile('smogport-street-slot-50x50');
    loaded.profile.boundsMeters = { ...loaded.profile.boundsMeters, maxX: 12, maxY: 4, maxZ: 8 };
    loaded.profile.connectors = {
      toleranceMeters: 0.05,
      directionToleranceDeg: 2,
      points: [
        { id: 'west', nodeName: 'CONNECTOR_WEST', position: [0, 0, 4], forward: [1, 0, 0] },
        { id: 'east', nodeName: 'CONNECTOR_EAST', position: [12, 0, 4], forward: [-1, 0, 0] },
      ],
      routes: [{ from: 'west', to: 'east', agentIds: ['pedestrian', 'vehicle'], bidirectional: true }],
    };
    const report = await analyzeSceneBytes(scene, 'street-with-two-agents.glb', loaded);

    expect(report.assetType).toBe('outdoor');
    const agentResults = report.agentResults ?? [];
    expect(agentResults.map((agent) => agent.id)).toEqual(['pedestrian', 'vehicle']);
    expect(agentResults.every((agent) => (agent.metrics.navmeshPolygons ?? 0) > 0)).toBe(true);
    expect(report.findings.some((finding) => finding.ruleId === 'L2_CONNECTOR_POSITION')).toBe(false);
    expect(report.findings.some((finding) => finding.ruleId === 'L2_CONNECTOR_DIRECTION')).toBe(false);
    expect(report.findings.some((finding) => finding.ruleId === 'L4_CONNECTOR_ROUTE_UNREACHABLE')).toBe(false);
    expect(report.findings).toContainEqual(expect.objectContaining({ ruleId: 'L4_VEHICLE_CIRCULAR_APPROXIMATION', agentId: 'vehicle', severity: 'INFO' }));
  }, 60_000);

  it('uses geometry filters, floor sampling and per-agent navmesh settings from the profile', async () => {
    const floorPositions: number[] = [];
    const floorIndices: number[] = [];
    addQuad(floorPositions, floorIndices, [0, 0, 0], [0, 0, 4], [4, 0, 4], [4, 0, 0]);
    const smallPositions: number[] = [];
    const smallIndices: number[] = [];
    addBox(smallPositions, smallIndices, 1, 0, 1, 1.1, 0.1, 1.1);
    const scene = await makeGlb(floorPositions, floorIndices, [
      { name: 'SPAWN_test', position: [0.5, 0, 0.5] },
      { name: 'ZONE_test', position: [3.5, 0, 3.5] },
    ], [{ name: 'COLLISION_small-blocker', positions: smallPositions, indices: smallIndices }]);
    const loaded = await loadProfile('indie-interior');
    loaded.profile.walkabilityConfig = {
      geometry: {
        includeNodePrefixes: ['COLLISION_'],
        excludeNodePrefixes: [],
        minimumDimensionMeters: 0.3,
        minimumApproxVolumeM3: 0.003,
        minimumTriangles: 500,
      },
      minimumHoleAreaM2: 0.02,
      surfaceSampleStepMeters: 0.25,
    };
    loaded.profile.agents[0].navmesh = {
      minRegionArea: 2,
      mergeRegionArea: 4,
      maxSimplificationError: 0.8,
      maxEdgeLength: 9,
      maxVerticesPerPoly: 4,
      detailSampleDistance: 0.5,
      detailSampleMaxError: 0.05,
    };
    const report = await analyzeSceneBytes(scene, 'profile-configured-room.glb', loaded);
    const pedestrian = report.agentResults?.[0];

    expect(pedestrian?.metrics.navInputTriangles).toBe(14);
    expect(pedestrian?.metrics.culledSmallGeometryInstances).toBe(0);
    expect(pedestrian?.metrics.surfaceSampleStepMeters).toBe(0.25);
    expect(pedestrian?.metrics.surfaceSampleCells).toBeGreaterThan(0);

    loaded.profile.walkabilityConfig.geometry.includeNodePrefixes = [];
    const autoCulled = await analyzeSceneBytes(scene, 'profile-auto-culled-room.glb', loaded);
    expect(autoCulled.agentResults?.[0].metrics.culledSmallGeometryInstances).toBe(1);
    expect(autoCulled.findings.some((finding) => finding.ruleId === 'L4_SMALL_GEOMETRY_CULLED' && finding.severity === 'WARN')).toBe(true);
  }, 30_000);

  it('finds a narrow 0.5 m doorway and an unreachable zone', async () => {
    const positions: number[] = [];
    const indices: number[] = [];
    addRoom(positions, indices, 0.5);
    const scene = await makeGlb(positions, indices, [
      { name: 'SPAWN_left', position: [1, 0, 2] },
      { name: 'ZONE_right', position: [7, 0, 2] },
    ]);
    const report = await analyzeSceneBytes(scene, 'narrow-door.glb', await loadProfile());

    expect(report.findings.some((item) => item.ruleId === 'L4_BOTTLENECK' && item.severity === 'ERROR')).toBe(true);
    expect(report.findings.some((item) => item.ruleId === 'L4_ZONE_UNREACHABLE')).toBe(true);
  }, 30_000);

  it('does not reject a 1.2 m doorway above the 0.9 m profile threshold', async () => {
    const positions: number[] = [];
    const indices: number[] = [];
    addRoom(positions, indices, 1.2);
    const scene = await makeGlb(positions, indices, [
      { name: 'SPAWN_left', position: [1, 0, 2] },
      { name: 'ZONE_right', position: [7, 0, 2] },
    ]);
    const report = await analyzeSceneBytes(scene, 'wide-door.glb', await loadProfile());

    const bottleneck = report.findings.find((item) => item.ruleId === 'L4_BOTTLENECK');
    const ready = report.findings.find((item) => item.ruleId === 'L4_NAVMESH_READY');
    expect(bottleneck).toBeUndefined();
    expect(report.findings.filter((item) => item.severity === 'ERROR')).toEqual([]);
    expect(report.findings.some((item) => item.ruleId === 'L4_ZONE_UNREACHABLE')).toBe(false);
    expect(ready?.hint).toBe('Reachability from SPAWN_ was checked; unreachable nodes are listed separately.');
  }, 30_000);

  it('does not warn on a 1.2 m doorway for the indie-interior profile', async () => {
    const positions: number[] = [];
    const indices: number[] = [];
    addRoom(positions, indices, 1.2);
    const scene = await makeGlb(positions, indices, [
      { name: 'SPAWN_left', position: [1, 0, 2] },
      { name: 'ZONE_right', position: [7, 0, 2] },
    ]);
    const report = await analyzeSceneBytes(scene, 'wide-door-indie.glb', await loadProfile('indie-interior'));

    expect(report.findings.some((item) => item.ruleId === 'L4_BOTTLENECK')).toBe(false);
    expect(report.findings.some((item) => item.ruleId === 'L4_ZONE_UNREACHABLE')).toBe(false);
    expect(report.findings.filter((item) => item.severity === 'ERROR')).toEqual([]);
  }, 30_000);

  it('passes a playable interior without SPAWN_ or ZONE_ markers', async () => {
    const positions: number[] = [];
    const indices: number[] = [];
    addRoom(positions, indices, 1.2);
    const scene = await makeGlb(positions, indices);
    const report = await analyzeSceneBytes(scene, 'untagged-interior.glb', await loadProfile('playable-interior'));

    expect(report.profile).toBe('playable-interior');
    expect(report.findings.some((item) => item.ruleId === 'L4_TAGS_MISSING')).toBe(false);
    expect(report.findings.some((item) => item.ruleId === 'L4_REQUIRED_NODES_MISSING')).toBe(false);
    expect(report.verdict).not.toBe('REJECT');
  }, 30_000);

  it('finds disconnected floors and a blocked narrow doorway without gameplay markers', async () => {
    const positions: number[] = [];
    const indices: number[] = [];
    addRoom(positions, indices, 0.5);
    const scene = await makeGlb(positions, indices);
    const report = await analyzeSceneBytes(scene, 'unmarked-narrow-door.glb', await loadProfile());

    expect(report.findings.some((item) => item.ruleId === 'L4_DISCONNECTED_ISLANDS' && item.severity === 'WARN' && item.position)).toBe(true);
    expect(report.findings.some((item) => item.ruleId === 'L4_BOTTLENECK' && item.severity === 'ERROR')).toBe(true);
    expect(report.metrics?.rawHorizontalAreaM2).toBeGreaterThan(0);
    expect(report.metrics?.navmeshAreaM2).toBeGreaterThan(0);
    const rank = { ERROR: 0, WARN: 1, INFO: 2 } as const;
    expect(report.findings.map((item) => rank[item.severity])).toEqual([...report.findings.map((item) => rank[item.severity])].sort((a, b) => a - b));
  }, 30_000);

  it('names a small distant mesh node that inflates the scene bounds', async () => {
    const positions: number[] = [];
    const indices: number[] = [];
    for (let z = 0; z < 4; z += 0.5) {
      for (let x = 0; x < 4; x += 0.5) {
        addQuad(positions, indices, [x, 0, z], [x, 0, z + 0.5], [x + 0.5, 0, z + 0.5], [x + 0.5, 0, z]);
      }
    }
    const scene = await makeGlb(positions, indices, [], [{
      name: 'BACKGROUND_orphan',
      positions: [0, 1, 14, 0.1, 1, 14, 0, 1.1, 14],
      indices: [0, 1, 2],
    }]);
    const report = await analyzeSceneBytes(scene, 'scene-bounds-outlier.glb', await loadProfile());
    const outlier = report.findings.find((item) => item.ruleId === 'L2_BOUNDS_OUTLIER');

    expect(report.metrics?.boundsMeters.size[2]).toBeGreaterThan(10);
    expect(outlier?.severity).toBe('WARN');
    expect(outlier?.hint).toContain('BACKGROUND_orphan');
    expect(outlier?.position?.[2]).toBe(14);
    expect(outlier?.targets?.nodeNames).toContain('BACKGROUND_orphan');
    expect(outlier?.targets?.nodeBounds?.[0]).toMatchObject({
      name: 'BACKGROUND_orphan',
      path: 'BACKGROUND_orphan',
    });
    expect(outlier?.targets?.nodeBounds?.[0]?.position[2]).toBe(14);
  }, 30_000);

  it('finds a geometric 1 by 1 m floor opening by ray sampling', async () => {
    const positions: number[] = [];
    const indices: number[] = [];
    const tileSize = 0.25;
    for (let z = 0; z < 4; z += tileSize) {
      for (let x = 0; x < 4; x += tileSize) {
        const centerX = x + tileSize / 2;
        const centerZ = z + tileSize / 2;
        if (centerX >= 1.5 && centerX < 2.5 && centerZ >= 1.5 && centerZ < 2.5) continue;
        addQuad(
          positions,
          indices,
          [x, 0, z],
          [x, 0, z + tileSize],
          [x + tileSize, 0, z + tileSize],
          [x + tileSize, 0, z],
        );
      }
    }
    const scene = await makeGlb(positions, indices);
    const report = await analyzeSceneBytes(scene, 'floor-hole.glb', await loadProfile());

    expect(report.findings.some((item) => item.ruleId === 'L3_FLOOR_HOLE')).toBe(true);
    expect(report.metrics?.floorHoleCount).toBeGreaterThan(0);
  }, 30_000);

  it('marks a one-way fall opening into a tagged lower zone as an error', async () => {
    const positions: number[] = [];
    const indices: number[] = [];
    addQuad(positions, indices, [0, 0, 0], [0, 0, 4], [4, 0, 4], [4, 0, 0]);
    const tileSize = 0.25;
    for (let z = 0; z < 4; z += tileSize) {
      for (let x = 0; x < 4; x += tileSize) {
        const centerX = x + tileSize / 2;
        const centerZ = z + tileSize / 2;
        if (centerX >= 1.5 && centerX < 2.5 && centerZ >= 1.5 && centerZ < 2.5) continue;
        addQuad(
          positions,
          indices,
          [x, 2.5, z],
          [x, 2.5, z + tileSize],
          [x + tileSize, 2.5, z + tileSize],
          [x + tileSize, 2.5, z],
        );
      }
    }
    const scene = await makeGlb(positions, indices, [
      { name: 'SPAWN_upper', position: [0.5, 2.5, 0.5] },
      { name: 'ZONE_lower', position: [2, 0, 2] },
    ]);
    const report = await analyzeSceneBytes(scene, 'fall-trap.glb', await loadProfile());

    expect(report.findings.some((item) => item.ruleId === 'L3_FLOOR_HOLE')).toBe(true);
    expect(report.findings.some((item) => item.ruleId === 'L4_FALL_TRAP' && item.severity === 'ERROR')).toBe(true);
  }, 30_000);

  it('warns about an unguarded elevated floor edge using geometric rays', async () => {
    const positions: number[] = [];
    const indices: number[] = [];
    addQuad(positions, indices, [0, 0, 0], [0, 0, 4], [4, 0, 4], [4, 0, 0]);
    addQuad(positions, indices, [2, 2, 0], [2, 2, 4], [6, 2, 4], [6, 2, 0]);
    const scene = await makeGlb(positions, indices);
    const report = await analyzeSceneBytes(scene, 'unguarded-edge.glb', await loadProfile());

    expect(report.findings.some((item) => item.ruleId === 'L3_FLOOR_EDGE')).toBe(true);
  }, 30_000);

  it('does not confuse narrow wall tops with walkable unguarded floor edges', async () => {
    const positions: number[] = [];
    const indices: number[] = [];
    addQuad(positions, indices, [0, 0, 0], [0, 0, 4], [4, 0, 4], [4, 0, 0]);
    addQuad(positions, indices, [2, 2, 0], [2, 2, 4], [6, 2, 4], [6, 2, 0]);
    addBox(positions, indices, 2, 2, 0, 6, 3, 0.12);
    addBox(positions, indices, 2, 2, 3.88, 6, 3, 4);
    addBox(positions, indices, 2, 2, 0, 2.12, 3, 4);
    addBox(positions, indices, 5.88, 2, 0, 6, 3, 4);
    const scene = await makeGlb(positions, indices);
    const report = await analyzeSceneBytes(scene, 'guarded-edge.glb', await loadProfile());

    expect(report.findings.some((item) => item.ruleId === 'L3_FLOOR_EDGE')).toBe(false);
  }, 30_000);

  it('keeps an explicit spawn when zone tags are missing under the Smogport contract', async () => {
    const positions: number[] = [];
    const indices: number[] = [];
    addQuad(positions, indices, [0, 0, 0], [0, 0, 4], [4, 0, 4], [4, 0, 0]);
    const scene = await makeGlb(positions, indices, [{ name: 'SPAWN_start', position: [1, 0, 1] }]);
    const report = await analyzeSceneBytes(scene, 'spawn-without-zone.glb', await loadProfile('smogport-slot-50x50'));
    const missingZone = report.findings.find((item) => item.ruleId === 'L4_REQUIRED_NODES_MISSING' && item.message.includes('ZONE_'));

    expect(missingZone?.measured).toBe(0);
    expect(missingZone?.severity).toBe('ERROR');
  }, 30_000);

  it('does not demand ZONE_ when a custom profile requires only SPAWN_', async () => {
    const positions: number[] = [];
    const indices: number[] = [];
    addQuad(positions, indices, [0, 0, 0], [0, 0, 4], [4, 0, 4], [4, 0, 0]);
    const scene = await makeGlb(positions, indices, [{ name: 'SPAWN_start', position: [1, 0, 1] }]);
    const loaded = await loadProfile('playable-interior');
    loaded.profile.requiredNodes = [{ prefix: 'SPAWN_', min: 1, mustBeReachable: false }];
    const report = await analyzeSceneBytes(scene, 'spawn-only-contract.glb', loaded);

    expect(report.findings.some((item) => item.ruleId === 'L4_TAGS_MISSING')).toBe(false);
    expect(report.findings.some((item) => item.ruleId === 'L4_REQUIRED_NODES_MISSING' && item.message.includes('ZONE_'))).toBe(false);
  }, 30_000);

  it('checks arbitrary profile node prefixes for minimum count and reachability from spawn', async () => {
    const positions: number[] = [];
    const indices: number[] = [];
    addQuad(positions, indices, [0, 0, 0], [0, 0, 4], [4, 0, 4], [4, 0, 0]);
    addQuad(positions, indices, [8, 0, 0], [8, 0, 4], [12, 0, 4], [12, 0, 0]);
    const scene = await makeGlb(positions, indices, [
      { name: 'SPAWN_start', position: [0.5, 0, 0.5] },
      { name: 'OBJECTIVE_near', position: [3.5, 0, 3.5] },
      { name: 'OBJECTIVE_far', position: [10, 0, 2] },
    ]);
    const loaded = await loadProfile();
    loaded.profile.requiredNodes = [{ prefix: 'OBJECTIVE_', min: 3, mustBeReachable: true }];
    const report = await analyzeSceneBytes(scene, 'configured-objectives.glb', loaded);

    expect(report.findings.some((item) => item.ruleId === 'L4_REQUIRED_NODES_MISSING' && item.measured === 2 && item.limit === 3)).toBe(true);
    expect(report.findings.some((item) => item.ruleId === 'L4_REQUIRED_NODE_UNREACHABLE' && item.measured === 'OBJECTIVE_far')).toBe(true);
    expect(report.findings.some((item) => item.ruleId === 'L4_REQUIRED_NODE_UNREACHABLE' && item.measured === 'OBJECTIVE_near')).toBe(false);
  }, 30_000);

  it('reports a wall-only scene as having no walkable surface', async () => {
    const positions: number[] = [];
    const indices: number[] = [];
    addQuad(positions, indices, [0, 0, 0], [0, 3, 0], [0, 3, 4], [0, 0, 4]);
    const scene = await makeGlb(positions, indices);
    const report = await analyzeSceneBytes(scene, 'wall-only.glb', await loadProfile());

    expect(report.findings.some((item) => item.ruleId === 'L4_NO_WALKABLE_SURFACE')).toBe(true);
    expect(report.findings.some((item) => item.ruleId === 'L4_NAVMESH_BUILD_FAILED')).toBe(false);
  }, 30_000);

  it('chooses a base-level automatic start in a connected multistory scene', async () => {
    const positions: number[] = [];
    const indices: number[] = [];
    addQuad(positions, indices, [0, 0, 0], [0, 0, 4], [4, 0, 4], [4, 0, 0]);
    for (let step = 0; step < 20; step += 1) {
      const x = 3.5 + step * 0.5;
      const y = (step + 1) * 0.3;
      addBox(positions, indices, x, y - 0.3, 1.5, x + 0.65, y, 2.5);
    }
    addQuad(positions, indices, [13.5, 6, 0], [13.5, 6, 4], [17.5, 6, 4], [17.5, 6, 0]);
    const scene = await makeGlb(positions, indices, [{ name: 'ZONE_upper', position: [15, 6, 2] }]);
    const report = await analyzeSceneBytes(scene, 'untagged-multistory.glb', await loadProfile('smogport-slot-50x50'));
    const missingSpawn = report.findings.find((item) => item.ruleId === 'L4_REQUIRED_NODES_MISSING' && item.message.includes('SPAWN_'));

    expect(report.findings.some((item) => item.ruleId === 'L4_ZONE_UNREACHABLE')).toBe(false);
    expect(report.findings.filter((item) => item.ruleId === 'L4_BOTTLENECK')).toEqual([]);
    expect(missingSpawn?.position).toBeUndefined();
    expect(missingSpawn?.targets).toBeUndefined();
    expect((missingSpawn?.remediation as { suggestedPosition?: number[] } | undefined)?.suggestedPosition?.[1]).toBeLessThan(1);
  }, 30_000);

  it('uses mesh nodes, not textures, as L1_TRIANGLE_BUDGET targets', async () => {
    const positions: number[] = [];
    const indices: number[] = [];
    addQuad(positions, indices, [0, 0, 0], [0, 0, 1], [1, 0, 1], [1, 0, 0]);
    addQuad(positions, indices, [0, 0, 1], [0, 0, 2], [1, 0, 2], [1, 0, 1]);
    const loaded = await loadProfile('prop-asset');
    loaded.profile.budgets.maxTriangles = 1;
    const report = await analyzeSceneBytes(await makeGlb(positions, indices), 'triangle-target.glb', loaded);
    const finding = report.findings.find((item) => item.ruleId === 'L1_TRIANGLE_BUDGET');

    expect(finding?.targets?.nodeNames?.[0]).toBe('STRUCTURE_main');
    expect(finding?.targets?.textureNames).toBeUndefined();
  }, 30_000);

  it('uses geometry nodes for VRAM targets when a scene has no textures', async () => {
    const positions: number[] = [];
    const indices: number[] = [];
    addQuad(positions, indices, [0, 0, 0], [0, 0, 1], [1, 0, 1], [1, 0, 0]);
    const loaded = await loadProfile('prop-asset');
    loaded.profile.budgets.maxVramMB = 0.000001;
    const report = await analyzeSceneBytes(await makeGlb(positions, indices), 'geometry-vram-target.glb', loaded);
    const finding = report.findings.find((item) => item.ruleId === 'L1_VRAM_BUDGET');

    expect(finding?.targets?.nodeNames?.[0]).toBe('STRUCTURE_main');
    expect(finding?.targets?.textureNames).toBeUndefined();
  }, 30_000);

  it('reports a signed ground offset and the suggested root translation', async () => {
    const positions: number[] = [];
    const indices: number[] = [];
    addQuad(positions, indices, [0, 2, 0], [0, 2, 4], [4, 2, 4], [4, 2, 0]);
    const report = await analyzeSceneBytes(await makeGlb(positions, indices), 'floating-room.glb', await loadProfile());
    const finding = report.findings.find((item) => item.ruleId === 'L2_GROUND_ALIGNMENT');

    expect(finding?.measured).toBe(2);
    expect(finding?.hint).toContain('-2');
  }, 30_000);

  it('rejects a tiny walkable surface even when connected navmesh is 100%', async () => {
    const positions: number[] = [];
    const indices: number[] = [];
    addQuad(positions, indices, [0, 0, 0], [0, 0, 2], [2, 0, 2], [2, 0, 0]);
    const report = await analyzeSceneBytes(await makeGlb(positions, indices, [
      { name: 'SPAWN_tiny', position: [0.5, 0, 0.5] },
      { name: 'ZONE_tiny', position: [1.5, 0, 1.5] },
    ]), 'tiny-walkable.glb', await loadProfile());
    const finding = report.findings.find((item) => item.ruleId === 'L4_WALKABLE_AREA_LOW');

    expect(finding?.severity).toBe('ERROR');
    expect(Number(finding?.measured)).toBeLessThan(12);
  }, 30_000);

  it('keeps stacked floors and a roof in the compact heightfield and connects stairs', async () => {
    const positions: number[] = [];
    const indices: number[] = [];
    addQuad(positions, indices, [0, 0, 0], [0, 0, 5], [6, 0, 5], [6, 0, 0]);
    addQuad(positions, indices, [4, 2.5, 0], [4, 2.5, 5], [8, 2.5, 5], [8, 2.5, 0]);
    addQuad(positions, indices, [4, 5.5, 0], [4, 5.5, 5], [8, 5.5, 5], [8, 5.5, 0]);

    for (let step = 0; step < 10; step += 1) {
      const x = 1 + step * 0.3;
      const y = (step + 1) * 0.25;
      addBox(positions, indices, x, y - 0.1, 1.5, x + 0.32, y, 3.5);
    }

    const scene = await makeGlb(positions, indices, [
      { name: 'SPAWN_lower', position: [0.5, 0, 2.5] },
      { name: 'ZONE_upper', position: [6.5, 2.5, 2.5] },
    ]);
    const report = await analyzeSceneBytes(scene, 'two-level-room.glb', await loadProfile());

    expect(report.metrics?.stackedVoxelColumns).toBeGreaterThan(0);
    expect(report.metrics?.maxLayersPerColumn).toBeGreaterThan(1);
    expect(report.metrics?.navmeshPolygons).toBeGreaterThan(0);
    expect(report.findings.some((item) => item.ruleId === 'L4_ZONE_UNREACHABLE')).toBe(false);
  }, 30_000);
});
