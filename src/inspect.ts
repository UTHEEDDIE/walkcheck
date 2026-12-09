import { Accessor, NodeIO, type Document, type Node, type Primitive } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { Matrix4, Vector3 } from 'three';
import { decodedAccessorArray } from './accessors.js';
import { decoderDependencies } from './analysis.js';
import { instanceCount, worldInstanceMatrices } from './instances.js';
import { sanitizeForAgent } from './sanitize.js';

export interface InspectedNode {
  name: string;
  path: string;
  mesh: string | null;
  materials: string[];
  size: [number, number, number] | null;
  min: [number, number, number] | null;
  max: [number, number, number] | null;
  triangles: number;
  instances: number;
  tags: string[];
  skinned: boolean;
  morphTargets: boolean;
}

export interface InspectedScene {
  filePath: string;
  nodes: number;
  meshNodes: number;
  totalTriangles: number;
  totalInstances: number;
  truncated: boolean;
  tags: {
    spawn: string[];
    zone: string[];
    connector: string[];
    decor: string[];
    foliage: string[];
    collision: string[];
  };
  meshes: InspectedNode[];
  note: string;
}

function activeNodes(document: Document): Node[] {
  const root = document.getRoot();
  const scene = root.getDefaultScene() ?? root.listScenes()[0] ?? null;
  const roots = scene ? scene.listChildren() : root.listNodes().filter((node) => node.getParentNode() === null);
  const nodes = new Set<Node>();
  for (const node of roots) node.traverse((child) => nodes.add(child));
  return [...nodes];
}

function nodePath(node: Node): string {
  const parts: string[] = [];
  let cursor: Node | null = node;
  while (cursor) {
    parts.push(cursor.getName() || '(unnamed)');
    cursor = cursor.getParentNode();
  }
  return parts.reverse().join('/');
}

function countTriangles(primitive: Primitive): number {
  const count = primitive.getIndices()?.getCount() ?? primitive.getAttribute('POSITION')?.getCount() ?? 0;
  switch (primitive.getMode()) {
    case 4: return Math.floor(count / 3);
    case 5:
    case 6: return Math.max(0, count - 2);
    default: return 0;
  }
}

function accessorBounds(accessor: Accessor | null): { min: [number, number, number]; max: [number, number, number] } | null {
  if (!accessor) return null;
  const min = accessor.getMinNormalized([]);
  const max = accessor.getMaxNormalized([]);
  if (min.length >= 3 && max.length >= 3 && min.slice(0, 3).every(Number.isFinite) && max.slice(0, 3).every(Number.isFinite)) {
    return { min: [min[0], min[1], min[2]], max: [max[0], max[1], max[2]] };
  }
  const values = decodedAccessorArray(accessor);
  if (!values) return null;
  const resultMin: [number, number, number] = [Infinity, Infinity, Infinity];
  const resultMax: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  const stride = Math.max(3, accessor.getElementSize());
  for (let index = 0; index + 2 < values.length; index += stride) {
    for (let axis = 0; axis < 3; axis += 1) {
      const value = Number(values[index + axis]);
      resultMin[axis] = Math.min(resultMin[axis], value);
      resultMax[axis] = Math.max(resultMax[axis], value);
    }
  }
  return resultMin.every(Number.isFinite) && resultMax.every(Number.isFinite)
    ? { min: resultMin, max: resultMax }
    : null;
}

function round3(value: number): number {
  return Number.isFinite(value) ? Math.round(value * 1000) / 1000 : 0;
}

export async function inspectSceneNodes(filePath: string, maxNodes = 200): Promise<InspectedScene> {
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
  io.registerDependencies(await decoderDependencies());
  const document = await io.read(filePath);
  const nodes = activeNodes(document);
  const spawn: string[] = [];
  const zone: string[] = [];
  const connector: string[] = [];
  const decor: string[] = [];
  const foliage: string[] = [];
  const collision: string[] = [];
  const meshes: InspectedNode[] = [];
  let totalTriangles = 0;
  let totalInstances = 0;
  let note = 'World bounds are measured in bind/base pose; skinning and morph targets are not applied.';

  for (const node of nodes) {
    const name = node.getName() || '(unnamed)';
    if (name.startsWith('SPAWN_')) spawn.push(name);
    if (name.startsWith('ZONE_')) zone.push(name);
    if (name.startsWith('CONNECTOR_')) connector.push(name);
    if (name.startsWith('DECOR_')) decor.push(name);
    if (name.startsWith('FOLIAGE_')) foliage.push(name);
    if (name.startsWith('COLLISION_')) collision.push(name);
    const mesh = node.getMesh();
    if (!mesh) continue;
    const chainNames: string[] = [];
    for (let cursor: Node | null = node; cursor; cursor = cursor.getParentNode()) chainNames.push(cursor.getName());
    const matrices = [...worldInstanceMatrices(node)];
    const min: [number, number, number] = [Infinity, Infinity, Infinity];
    const max: [number, number, number] = [-Infinity, -Infinity, -Infinity];
    const materials = new Set<string>();
    let triangles = 0;
    let morphTargets = false;
    for (const primitive of mesh.listPrimitives()) {
      triangles += countTriangles(primitive);
      materials.add(primitive.getMaterial()?.getName() || '(default material)');
      if (primitive.listTargets().length > 0) morphTargets = true;
      const bounds = accessorBounds(primitive.getAttribute('POSITION'));
      if (!bounds) continue;
      for (const matrix of matrices) {
        for (let corner = 0; corner < 8; corner += 1) {
          const point = new Vector3(
            corner & 1 ? bounds.max[0] : bounds.min[0],
            corner & 2 ? bounds.max[1] : bounds.min[1],
            corner & 4 ? bounds.max[2] : bounds.min[2],
          ).applyMatrix4(matrix);
          for (let axis = 0; axis < 3; axis += 1) {
            min[axis] = Math.min(min[axis], point.getComponent(axis));
            max[axis] = Math.max(max[axis], point.getComponent(axis));
          }
        }
      }
    }
    const instances = matrices.length || instanceCount(node);
    const nodeTriangles = triangles * instances;
    totalTriangles += nodeTriangles;
    totalInstances += instances;
    const hasBounds = min.every(Number.isFinite) && max.every(Number.isFinite);
    meshes.push({
      name,
      path: nodePath(node),
      mesh: mesh.getName() || null,
      materials: [...materials].sort(),
      size: hasBounds ? [round3(max[0] - min[0]), round3(max[1] - min[1]), round3(max[2] - min[2])] : null,
      min: hasBounds ? [round3(min[0]), round3(min[1]), round3(min[2])] : null,
      max: hasBounds ? [round3(max[0]), round3(max[1]), round3(max[2])] : null,
      triangles: nodeTriangles,
      instances,
      tags: ['SPAWN_', 'ZONE_', 'CONNECTOR_', 'DECOR_', 'FOLIAGE_', 'COLLISION_']
        .filter((prefix) => chainNames.some((chainName) => chainName.startsWith(prefix))),
      skinned: Boolean(node.getSkin()),
      morphTargets,
    });
  }
  if (!meshes.some((node) => node.skinned || node.morphTargets)) {
    note = 'World bounds are measured in bind pose.';
  }
  const limited = maxNodes > 0 ? meshes.slice(0, maxNodes) : meshes;
  return sanitizeForAgent({
    filePath,
    nodes: nodes.length,
    meshNodes: meshes.length,
    totalTriangles,
    totalInstances,
    truncated: limited.length < meshes.length,
    tags: { spawn, zone, connector, decor, foliage, collision },
    meshes: limited,
    note,
  });
}
