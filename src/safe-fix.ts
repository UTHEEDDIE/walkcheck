import { Matrix4, Vector3 } from 'three';
import type { Document, Node, Texture } from '@gltf-transform/core';
import { decodedAccessorArray } from './accessors.js';
import { worldInstanceMatrices } from './instances.js';

function activeRoots(document: Document): Node[] {
  const root = document.getRoot();
  const scene = root.getDefaultScene() ?? root.listScenes()[0] ?? null;
  return scene ? scene.listChildren() : root.listNodes().filter((node) => node.getParentNode() === null);
}

function activeNodes(document: Document): Node[] {
  const nodes = new Set<Node>();
  for (const node of activeRoots(document)) node.traverse((child) => nodes.add(child));
  return [...nodes];
}

function materialTextures(document: Document): Set<Texture> {
  const textures = new Set<Texture>();
  for (const material of document.getRoot().listMaterials()) {
    for (const texture of [
      material.getBaseColorTexture(),
      material.getMetallicRoughnessTexture(),
      material.getNormalTexture(),
      material.getOcclusionTexture(),
      material.getEmissiveTexture(),
    ]) if (texture) textures.add(texture);
    for (const extension of material.listExtensions()) {
      for (let prototype: object | null = Object.getPrototypeOf(extension); prototype && prototype !== Object.prototype; prototype = Object.getPrototypeOf(prototype)) {
        for (const name of Object.getOwnPropertyNames(prototype)) {
          if (!/^get.+Texture$/.test(name)) continue;
          const getter = (extension as unknown as Record<string, unknown>)[name];
          if (typeof getter !== 'function') continue;
          const value: unknown = getter.call(extension);
          if (value && typeof value === 'object' && 'getSize' in value) textures.add(value as Texture);
        }
      }
    }
  }
  return textures;
}

export async function applySafeFixes(document: Document): Promise<string[]> {
  const actions: string[] = [];
  const roots = activeRoots(document);
  const nodes = activeNodes(document);

  for (const node of nodes) {
    if (!node.getMesh()) continue;
    const determinant = new Matrix4().fromArray(node.getWorldMatrix()).determinant();
    if (Number.isFinite(determinant) && determinant < 0) {
      const [x, y, z] = node.getScale();
      node.setScale([Math.abs(x), Math.abs(y), Math.abs(z)]);
      actions.push(`abs-scale:${node.getName() || '(unnamed)'}`);
    }
  }

  let minY = Infinity;
  for (const node of nodes) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    for (const primitive of mesh.listPrimitives()) {
      const positions = decodedAccessorArray(primitive.getAttribute('POSITION'));
      if (!positions) continue;
      for (const matrix of worldInstanceMatrices(node)) {
        for (let index = 0; index + 2 < positions.length; index += 3) {
          const point = new Vector3(Number(positions[index]), Number(positions[index + 1]), Number(positions[index + 2])).applyMatrix4(matrix);
          if (Number.isFinite(point.y)) minY = Math.min(minY, point.y);
        }
      }
    }
  }
  if (Number.isFinite(minY) && Math.abs(minY) > 0.001) {
    for (const root of roots) {
      const [x, y, z] = root.getTranslation();
      root.setTranslation([x, y - minY, z]);
    }
    actions.push(`ground-align:${Math.round(-minY * 1000) / 1000}m`);
  }

  const usedTextures = materialTextures(document);
  for (const texture of document.getRoot().listTextures()) {
    if (!usedTextures.has(texture)) {
      actions.push(`prune-texture:${texture.getName() || texture.getURI() || '(unnamed)'}`);
      texture.dispose();
    }
  }
  return actions;
}
