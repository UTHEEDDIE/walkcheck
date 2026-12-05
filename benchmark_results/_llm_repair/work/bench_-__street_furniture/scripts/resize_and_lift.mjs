import { readFileSync, writeFileSync } from 'node:fs';
import { deflateSync, inflateSync } from 'node:zlib';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';

const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

function readChunks(buf) {
  const chunks = [];
  let pos = 8;
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString('latin1', pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    chunks.push({ type, data });
    pos += 12 + len;
  }
  return chunks;
}

function decodePng(buf) {
  const chunks = readChunks(buf);
  const ihdr = chunks.find((c) => c.type === 'IHDR').data;
  const width = ihdr.readUInt32BE(0);
  const height = ihdr.readUInt32BE(4);
  const bitDepth = ihdr[8];
  const colorType = ihdr[9];
  const interlace = ihdr[12];
  if (bitDepth !== 8) throw new Error(`unsupported bit depth ${bitDepth}`);
  if (interlace !== 0) throw new Error('interlaced PNG unsupported');
  const channels = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[colorType];
  if (!channels) throw new Error(`unsupported color type ${colorType}`);
  const idat = Buffer.concat(chunks.filter((c) => c.type === 'IDAT').map((c) => c.data));
  const raw = inflateSync(idat);
  const stride = width * channels;
  const pixels = Buffer.alloc(stride * height);
  let pos = 0;
  for (let y = 0; y < height; y++) {
    const filter = raw[pos++];
    const row = y * stride;
    for (let x = 0; x < stride; x++) {
      const v = raw[pos++];
      const left = x >= channels ? pixels[row + x - channels] : 0;
      const up = y > 0 ? pixels[row - stride + x] : 0;
      const upLeft = y > 0 && x >= channels ? pixels[row - stride + x - channels] : 0;
      let out;
      if (filter === 0) out = v;
      else if (filter === 1) out = v + left;
      else if (filter === 2) out = v + up;
      else if (filter === 3) out = v + ((left + up) >> 1);
      else if (filter === 4) out = v + paeth(left, up, upLeft);
      else throw new Error(`bad filter ${filter}`);
      pixels[row + x] = out & 0xff;
    }
  }
  const plte = chunks.find((c) => c.type === 'PLTE')?.data ?? null;
  const trns = chunks.find((c) => c.type === 'tRNS')?.data ?? null;
  return { width, height, colorType, channels, pixels, plte, trns, chunks };
}

// Expand to 8-bit RGB or RGBA.
function toRgb(img) {
  const { width, height, colorType, channels, pixels, plte, trns } = img;
  const px = width * height;
  if (colorType === 2) return { channels: 3, data: pixels };
  if (colorType === 6) return { channels: 4, data: pixels };
  if (colorType === 3) {
    if (!plte) throw new Error('palette PNG without PLTE');
    const hasAlpha = Boolean(trns && trns.length);
    const out = Buffer.alloc(px * (hasAlpha ? 4 : 3));
    for (let i = 0; i < px; i++) {
      const idx = pixels[i];
      out[i * (hasAlpha ? 4 : 3)] = plte[idx * 3];
      out[i * (hasAlpha ? 4 : 3) + 1] = plte[idx * 3 + 1];
      out[i * (hasAlpha ? 4 : 3) + 2] = plte[idx * 3 + 2];
      if (hasAlpha) out[i * 4 + 3] = idx < trns.length ? trns[idx] : 255;
    }
    return { channels: hasAlpha ? 4 : 3, data: out };
  }
  if (colorType === 0 || colorType === 4) {
    const hasAlpha = colorType === 4;
    const out = Buffer.alloc(px * (hasAlpha ? 4 : 3));
    for (let i = 0; i < px; i++) {
      const g = pixels[i * channels];
      out[i * (hasAlpha ? 4 : 3)] = g;
      out[i * (hasAlpha ? 4 : 3) + 1] = g;
      out[i * (hasAlpha ? 4 : 3) + 2] = g;
      if (hasAlpha) out[i * 4 + 3] = pixels[i * channels + 1];
    }
    return { channels: hasAlpha ? 4 : 3, data: out };
  }
  throw new Error(`unhandled color type ${colorType}`);
}

function downsample({ width, height, channels, data }, factor) {
  const w = Math.floor(width / factor);
  const h = Math.floor(height / factor);
  const out = Buffer.alloc(w * h * channels);
  const n = factor * factor;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      for (let c = 0; c < channels; c++) {
        let sum = 0;
        for (let dy = 0; dy < factor; dy++) {
          const row = (y * factor + dy) * width * channels;
          for (let dx = 0; dx < factor; dx++) sum += data[row + (x * factor + dx) * channels + c];
        }
        out[(y * w + x) * channels + c] = Math.round(sum / n);
      }
    }
  }
  return { width: w, height: h, channels, data: out };
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const typeBuf = Buffer.from(type, 'latin1');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])));
  return Buffer.concat([len, typeBuf, data, crc]);
}

function encodePng(img) {
  const { width, height, channels, data } = img;
  const colorType = channels === 4 ? 6 : 2;
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = colorType;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const stride = width * channels;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    data.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const parts = [Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', ihdr)];
  return Buffer.concat([...parts, chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

function preserveAncillary(img) {
  const keep = ['iCCP', 'sRGB', 'gAMA', 'cHRM'];
  return img.chunks.filter((c) => keep.includes(c.type));
}

const file = process.argv[2];
const outFile = process.argv[3];
const target = Number(process.argv[4] ?? 1024);
const lift = Number(process.argv[5] ?? 0);

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(file);
const root = doc.getRoot();

for (const tex of root.listTextures()) {
  const buf = Buffer.from(tex.getImage() ?? []);
  if (buf.length < 24 || buf.slice(0, 8).toString('hex') !== '89504e470d0a1a0a') {
    console.log('skip non-png', tex.getMimeType());
    continue;
  }
  const img = decodePng(buf);
  if (img.width <= target && img.height <= target) {
    console.log('skip already small', img.width, img.height);
    continue;
  }
  const rgb = toRgb(img);
  let factor = 1;
  while (img.width / (factor * 2) >= target && img.height / (factor * 2) >= target) factor *= 2;
  const small = downsample({ width: img.width, height: img.height, channels: rgb.channels, data: rgb.data }, factor);
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', (() => {
      const b = Buffer.alloc(13);
      b.writeUInt32BE(small.width, 0);
      b.writeUInt32BE(small.height, 4);
      b[8] = 8;
      b[9] = small.channels === 4 ? 6 : 2;
      return b;
    })()),
    ...preserveAncillary(img).map((c) => chunk(c.type, c.data)),
    chunk('IDAT', deflateSync((() => {
      const stride = small.width * small.channels;
      const raw = Buffer.alloc((stride + 1) * small.height);
      for (let y = 0; y < small.height; y++) {
        raw[y * (stride + 1)] = 0;
        small.data.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
      }
      return raw;
    })(), { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
  tex.setImage(new Uint8Array(png));
  tex.setMimeType('image/png');
  console.log('resized', img.width, '->', small.width, 'was', buf.length, 'bytes, now', png.length);
}

if (lift !== 0) {
  const node = root.listNodes().find((n) => n.getName() === 'Sketchfab_model');
  if (!node) throw new Error('Sketchfab_model root not found');
  const [x, y, z] = node.getTranslation();
  node.setTranslation([x, y + lift, z]);
  console.log('translated Sketchfab_model by', lift, '->', node.getTranslation());
}

await io.write(outFile, doc);
const stats = { bytes: readFileSync(outFile).length };
console.log('wrote', outFile, stats.bytes, 'bytes');
