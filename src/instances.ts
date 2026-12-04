import type { Node } from '@gltf-transform/core';
import { EXTMeshGPUInstancing, type InstancedMesh } from '@gltf-transform/extensions';
import { Matrix4, Quaternion, Vector3 } from 'three';

function instanceAttribute(node: Node, semantic: string) {
  const extension = node.getExtension<InstancedMesh>(EXTMeshGPUInstancing.EXTENSION_NAME);
  return extension?.getAttribute(semantic) ?? null;
}

export function instanceCount(node: Node): number {
  const extension = node.getExtension<InstancedMesh>(EXTMeshGPUInstancing.EXTENSION_NAME);
  if (!extension) return 1;
  return extension.listAttributes()[0]?.getCount() ?? 0;
}

function component(attribute: ReturnType<typeof instanceAttribute>, index: number, size: number, componentIndex: number, fallback: number): number {
  const values = attribute?.getArray();
  const offset = index * size + componentIndex;
  return values && offset < values.length ? Number(values[offset]) : fallback;
}

export function* worldInstanceMatrices(node: Node): IterableIterator<Matrix4> {
  const world = new Matrix4().fromArray(node.getWorldMatrix());
  const count = instanceCount(node);
  if (!node.getExtension<InstancedMesh>(EXTMeshGPUInstancing.EXTENSION_NAME)) {
    yield world;
    return;
  }

  const translation = instanceAttribute(node, 'TRANSLATION');
  const rotation = instanceAttribute(node, 'ROTATION');
  const scale = instanceAttribute(node, 'SCALE');
  for (let index = 0; index < count; index += 1) {
    const position = new Vector3(
      component(translation, index, 3, 0, 0),
      component(translation, index, 3, 1, 0),
      component(translation, index, 3, 2, 0),
    );
    const orientation = new Quaternion(
      component(rotation, index, 4, 0, 0),
      component(rotation, index, 4, 1, 0),
      component(rotation, index, 4, 2, 0),
      component(rotation, index, 4, 3, 1),
    ).normalize();
    const size = new Vector3(
      component(scale, index, 3, 0, 1),
      component(scale, index, 3, 1, 1),
      component(scale, index, 3, 2, 1),
    );
    const local = new Matrix4().compose(position, orientation, size);
    yield world.clone().multiply(local);
  }
}
