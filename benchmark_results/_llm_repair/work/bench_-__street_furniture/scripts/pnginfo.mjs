import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';

const file = process.argv[2];
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(file);
for (const [i, tex] of doc.getRoot().listTextures().entries()) {
  const buf = Buffer.from(tex.getImage());
  if (buf.slice(0, 8).toString('hex') !== '89504e470d0a1a0a') {
    console.log(i, 'not png', tex.getMimeType());
    continue;
  }
  const w = buf.readUInt32BE(16);
  const h = buf.readUInt32BE(20);
  const bitDepth = buf[24];
  const colorType = buf[25];
  const interlace = buf[28];
  console.log(JSON.stringify({ i, w, h, bitDepth, colorType, interlace, bytes: buf.length }));
}
