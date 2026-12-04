import type { Accessor } from '@gltf-transform/core';

/**
 * Return accessor values in the form a runtime consumes them. Integer accessors
 * marked `normalized` (common with KHR_mesh_quantization) are decoded to their
 * floating-point range instead of being treated as raw byte/short coordinates.
 * Non-normalized accessors keep the original typed array to avoid a copy.
 */
export function decodedAccessorArray(accessor: Accessor | null | undefined): ArrayLike<number> | null {
  const raw = accessor?.getArray();
  if (!accessor || !raw) return null;
  if (!accessor.getNormalized()) return raw;
  const elementSize = accessor.getElementSize();
  const count = accessor.getCount();
  if (elementSize <= 0 || count <= 0) return raw;
  const output = new Float32Array(count * elementSize);
  const element: number[] = [];
  for (let index = 0; index < count; index += 1) {
    accessor.getElement(index, element);
    for (let component = 0; component < elementSize; component += 1) {
      output[index * elementSize + component] = Number(element[component] ?? 0);
    }
  }
  return output;
}
