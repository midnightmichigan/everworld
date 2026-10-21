// Procedural PWA icon generator — pure Node (zlib only). Draws EVERWORLD art:
// twilight sky gradient, island silhouette, glowing crystal shard.
const fs = require('fs');
const zlib = require('zlib');
const path = require('path');

function crc32(buf) {
  let table = crc32.table;
  if (!table) {
    table = crc32.table = new Int32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      table[n] = c;
    }
  }
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = table[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}

function render(size) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  const cx = size / 2, cy = size / 2;
  for (let y = 0; y < size; y++) {
    const rowOff = y * (size * 4 + 1);
    raw[rowOff] = 0; // filter: none
    for (let x = 0; x < size; x++) {
      const o = rowOff + 1 + x * 4;
      const nx = (x - cx) / size, ny = (y - cy) / size;
      // Sky gradient (deep blue -> teal horizon)
      const t = Math.min(1, Math.max(0, y / size));
      let r = 16 + 30 * (1 - t), g = 32 + 90 * (1 - t) * 0.7 + 30 * t, b = 64 + 120 * (1 - t);
      // Sun glow upper right
      const sd = Math.hypot(x - size * 0.72, y - size * 0.24) / size;
      const glow = Math.max(0, 1 - sd * 2.2);
      r += 90 * glow; g += 70 * glow; b += 25 * glow;
      // Sea band
      if (ny > 0.18) { r = 24 + 20 * (1 - t); g = 92; b = 138; }
      // Island silhouette (ellipse mound)
      const isl = ((nx * nx) / 0.16) + (((ny - 0.30) * (ny - 0.30)) / 0.028);
      if (isl < 1 && ny > 0.10) { r = 34; g = 104; b = 58; }
      // Crystal shard: rotated square (diamond) centered, bright cyan with facet split
      const dx = Math.abs(nx), dy = Math.abs(ny + 0.06);
      const dia = dx * 1.55 + dy;
      if (dia < 0.30) {
        const facet = nx < 0 ? 1.0 : 0.78;
        const core = Math.max(0, 1 - dia / 0.30);
        r = (120 + 130 * core) * facet; g = (215 + 40 * core) * facet; b = 255 * facet;
      } else if (dia < 0.345) { // crystal halo
        r = Math.min(255, r + 60); g = Math.min(255, g + 90); b = 255;
      }
      raw[o] = Math.min(255, r); raw[o + 1] = Math.min(255, g); raw[o + 2] = Math.min(255, b); raw[o + 3] = 255;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6; // 8-bit RGBA
  const png = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
  return png;
}

const outDir = path.join(__dirname, '..', 'icons');
fs.mkdirSync(outDir, { recursive: true });
for (const [name, size] of [['icon-192.png', 192], ['icon-512.png', 512], ['icon-180.png', 180], ['icon-512-maskable.png', 512]]) {
  const p = path.join(outDir, name);
  fs.writeFileSync(p, render(size));
  console.log('wrote', p, size + 'x' + size);
}
