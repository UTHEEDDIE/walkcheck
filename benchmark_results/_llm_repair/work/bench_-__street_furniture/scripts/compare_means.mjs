import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { inflateSync } from 'node:zlib';

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);

function decode(buf) {
  const w = buf.readUInt32BE(16);
  const h = buf.readUInt32BE(20);
  const colorType = buf[25];
  let pos = 8;
  const idat = [];
  const plteChunks = [];
  const trnsChunks = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString('latin1', pos + 4, pos + 8);
    if (type === 'IDAT') idat.push(buf.subarray(pos + 8, pos + 8 + len));
    if (type === 'PLTE') plteChunks.push(buf.subarray(pos + 8, pos + 8 + len));
    if (type === 'tRNS') trnsChunks.push(buf.subarray(pos + 8, pos + 8 + len));
    pos += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat));
  const channels = { 2: 3, 3: 1, 6: 4 }[colorType];
  const stride = w * channels;
  const pix = Buffer.alloc(stride * h);
  const paeth = (a, b, c) => {
    const p = a + b - c;
    const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
    return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
  };
  let p = 0;
  for (let y = 0; y < h; y++) {
    const filter = raw[p++];
    const row = y * stride;
    for (let x = 0; x < stride; x++) {
      const v = raw[p++];
      const left = x >= channels ? pix[row + x - channels] : 0;
      const up = y > 0 ? pix[row - stride + x] : 0;
      const ul = y > 0 && x >= channels ? pix[row - stride + x - channels] : 0;
      pix[row + x] = (filter === 0 ? v : filter === 1 ? v + left : filter === 2 ? v + up : filter === 3 ? v + ((left + up) >> 1) : v + paeth(left, up, ul)) & 0xff;
    }
  }
  const plte = plteChunks[0];
  const trns = trnsChunks[0];
  const n = w * h;
  const sum = [0, 0, 0];
  for (let i = 0; i < n; i++) {
    if (colorType === 3) {
      const idx = pix[i];
      sum[0] += plte[idx * 3];
      sum[1] += plte[idx * 3 + 1];
      sum[2] += plte[idx * 3 + 2];
    } else {
      sum[0] += pix[i * channels];
      sum[1] += pix[i * channels + 1];
      sum[2] += pix[i * channels + 2];
    }
  }
  return { w, h, mean: sum.map((s) => +(s / n).toFixed(2)) };
}

const a = await io.read(process.argv[2]);
const b = await io.read(process.argv[3]);
const ta = a.getRoot().listTextures();
const tb = b.getRoot().listTextures();
console.log('textures', ta.length, tb.length);
for (let i = 0; i < ta.length; i++) {
  const da = decode(Buffer.from(ta[i].getImage()));
  const db = decode(Buffer.from(tb[i].getImage()));
  console.log(i, `${da.w}x${da.h}`, da.mean, '->', `${db.w}x${db.h}`, db.mean);
}
