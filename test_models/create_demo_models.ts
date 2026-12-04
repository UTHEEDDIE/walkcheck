// @ts-nocheck
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Accessor, Document, NodeIO } from '@gltf-transform/core';

export async function generateDemoModels(): Promise<void> {
const outputDirectory = join(process.cwd(), 'test_models');
await mkdir(outputDirectory, { recursive: true });

function addQuad(positions, indices, a, b, c, d) {
  const base = positions.length / 3;
  positions.push(...a, ...b, ...c, ...d);
  indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
}

function addBox(positions, indices, x0, y0, z0, x1, y1, z1) {
  addQuad(positions, indices, [x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0]);
  addQuad(positions, indices, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]);
  addQuad(positions, indices, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]);
  addQuad(positions, indices, [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]);
  addQuad(positions, indices, [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1, y0, z0]);
  addQuad(positions, indices, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]);
}

async function writeScene(name, positions, indices, tags = [], pivot = false, extraMeshes = []) {
  const document = new Document();
  const buffer = document.createBuffer('demo-scene-buffer');
  const position = document.createAccessor('positions', buffer)
    .setType(Accessor.Type.VEC3)
    .setArray(new Float32Array(positions));
  const index = document.createAccessor('indices', buffer)
    .setType(Accessor.Type.SCALAR)
    .setArray(new Uint32Array(indices));
  const primitive = document.createPrimitive().setAttribute('POSITION', position).setIndices(index);
  const mesh = document.createMesh('demo-geometry').addPrimitive(primitive);
  const modelNode = document.createNode('STRUCTURE_demo').setMesh(mesh);
  const scene = document.createScene('demo-scene');
  if (pivot) {
    scene.addChild(document.createNode('PIVOT_ROOT').addChild(modelNode));
  } else {
    scene.addChild(modelNode);
  }
  for (const extra of extraMeshes) {
    const extraPosition = document.createAccessor(`${extra.name}-positions`, buffer)
      .setType(Accessor.Type.VEC3)
      .setArray(new Float32Array(extra.positions));
    const extraIndex = document.createAccessor(`${extra.name}-indices`, buffer)
      .setType(Accessor.Type.SCALAR)
      .setArray(new Uint32Array(extra.indices));
    const extraPrimitive = document.createPrimitive().setAttribute('POSITION', extraPosition).setIndices(extraIndex);
    const extraMesh = document.createMesh(extra.name).addPrimitive(extraPrimitive);
    scene.addChild(document.createNode(extra.name).setMesh(extraMesh));
  }
  for (const tag of tags) scene.addChild(document.createNode(tag.name).setTranslation(tag.position));
  document.getRoot().setDefaultScene(scene);
  const bytes = await new NodeIO().writeBinary(document);
  const path = join(outputDirectory, name);
  await writeFile(path, bytes);
  console.log(`${name}: ${bytes.byteLength} bytes`);
}

function makeRoom(doorWidth) {
  const positions = [];
  const indices = [];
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
  return { positions, indices };
}

const propPositions = [];
const propIndices = [];
addBox(propPositions, propIndices, -0.5, 0, -0.5, 0.5, 1, 0.5);
await writeScene('01_prop-box.glb', propPositions, propIndices, [], true);

for (const [filename, doorWidth] of [['02_room-clear-door.glb', 1.2], ['03_room-tight-door.glb', 0.5]]) {
  const room = makeRoom(doorWidth);
  await writeScene(filename, room.positions, room.indices, [
    { name: 'SPAWN_entry', position: [1, 0, 2] },
    { name: 'ZONE_back', position: [7, 0, 2] },
  ]);
}

const filteredRoom = makeRoom(1.2);
const tinyPositions = [];
const tinyIndices = [];
addBox(tinyPositions, tinyIndices, 1, 0, 1, 1.1, 0.1, 1.1);
await writeScene('09_room-small-mesh.glb', filteredRoom.positions, filteredRoom.indices, [
  { name: 'SPAWN_entry', position: [1, 0, 2] },
  { name: 'ZONE_back', position: [7, 0, 2] },
], false, [{ name: 'SMALL_UNTAGGED_obstacle', positions: tinyPositions, indices: tinyIndices }]);

for (const [filename, blocked] of [['04_street-clear.glb', false], ['05_street-blocked.glb', true]]) {
  const positions = [];
  const indices = [];
  addQuad(positions, indices, [-25, 0, -25], [-25, 0, 25], [25, 0, 25], [25, 0, -25]);
  if (blocked) addBox(positions, indices, -0.2, 0, -25, 0.2, 2.5, 25);
  await writeScene(filename, positions, indices, [
    { name: 'SPAWN_west', position: [-22, 0, 0] },
    { name: 'ZONE_east', position: [22, 0, 0] },
    { name: 'CONNECTOR_WEST', position: [-25, 0, 0] },
    { name: 'CONNECTOR_EAST', position: [25, 0, 0] },
    { name: 'CONNECTOR_SOUTH', position: [0, 0, -25] },
    { name: 'CONNECTOR_NORTH', position: [0, 0, 25] },
  ]);
}

await writeFile(join(outputDirectory, '06_empty.glb'), Buffer.alloc(0));
await writeFile(join(outputDirectory, '07_null.gltf'), 'null', 'utf8');
await writeFile(join(outputDirectory, '08_malformed.gltf'), '{"asset":', 'utf8');
}
