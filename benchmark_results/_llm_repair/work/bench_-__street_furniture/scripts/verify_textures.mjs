import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { inflateSync } from 'node:zlib';

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(process.argv[2]);
const root = doc.getRoot();
let ok = 0;
for (const [i, tex] of root.listTextures().entries()) {
  const buf = Buffer.from(tex.getImage());
  const w = buf.readUInt32BE(16);
  const h = buf.readUInt32BE(20);
  const bitDepth = buf[24];
  const colorType = buf[25];
  // Reassemble IDAT and inflate to confirm the stream is complete.
  let pos = 8;
  const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString('latin1', pos + 4, pos + 8);
    if (type === 'IDAT') idat.push(buf.subarray(pos + 8, pos + 8 + len));
    pos += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat));
  const channels = colorType === 6 ? 4 : 3;
  const expected = h * (w * channels + 1);
  const good = raw.length === expected;
  if (good) ok++;
  console.log(JSON.stringify({ i, w, h, bitDepth, colorType, rawBytes: raw.length, expected, good }));
}
console.log('ok textures:', ok, '/', root.listTextures().length);
