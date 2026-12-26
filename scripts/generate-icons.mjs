import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

// CRC32 table for valid PNG chunks
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c >>> 0;
}
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const t = Buffer.from(type, "ascii");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
  return Buffer.concat([len, t, data, crc]);
}

function insideRoundedRect(x, y, size, r) {
  if (x < 0 || y < 0 || x >= size || y >= size) return false;
  const cx = Math.max(r, Math.min(size - r, x));
  const cy = Math.max(r, Math.min(size - r, y));
  const dx = x - cx;
  const dy = y - cy;
  return dx * dx + dy * dy <= r * r;
}

function pointInPolygon(px, py, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0], yi = pts[i][1];
    const xj = pts[j][0], yj = pts[j][1];
    const intersect = yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const l2 = dx * dx + dy * dy;
  let t = l2 === 0 ? 0 : ((px - x1) * dx + (py - y1) * dy) / l2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

// Render anti-aliased 4x supersampled FleetX geometric logo onto RGBA buffer
function renderLogo(size) {
  const scale = size / 32;
  const samples = size <= 64 ? 4 : 2;
  const fPoly = [
    [8.5, 9.5], [23.5, 9.5], [21.0, 13.5], [12.5, 13.5],
    [12.5, 16.5], [19.5, 16.5], [17.5, 20.0], [12.5, 20.0],
    [12.5, 23.5], [8.5, 23.5]
  ].map(([x, y]) => [x * scale, y * scale]);

  const raw = Buffer.alloc(size * (1 + size * 4));
  const bg = [0x17, 0x2b, 0x4d]; // #172B4D
  const fg = [0xff, 0xff, 0xff]; // #FFFFFF
  const accent = [0x9a, 0xa8, 0xc0]; // #9AA8C0

  for (let y = 0; y < size; y++) {
    const rowStart = y * (1 + size * 4);
    raw[rowStart] = 0;
    for (let x = 0; x < size; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < samples; sy++) {
        for (let sx = 0; sx < samples; sx++) {
          const px = x + (sx + 0.5) / samples;
          const py = y + (sy + 0.5) / samples;
          if (!insideRoundedRect(px, py, size, 7 * scale)) continue;
          let col = bg;
          if (pointInPolygon(px, py, fPoly)) col = fg;
          else if (distToSegment(px, py, 18 * scale, 23.5 * scale, 23.5 * scale, 14.5 * scale) <= 1.35 * scale) col = accent;
          r += col[0]; g += col[1]; b += col[2]; a += 255;
        }
      }
      const n = samples * samples;
      const idx = rowStart + 1 + x * 4;
      raw[idx] = Math.round(r / n);
      raw[idx + 1] = Math.round(g / n);
      raw[idx + 2] = Math.round(b / n);
      raw[idx + 3] = Math.round(a / n);
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

function buildIco(pngBuffers) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(pngBuffers.length, 4);
  let offset = 6 + 16 * pngBuffers.length;
  const entries = [];
  for (const { size, data } of pngBuffers) {
    const e = Buffer.alloc(16);
    e[0] = size >= 256 ? 0 : size;
    e[1] = size >= 256 ? 0 : size;
    e[2] = 0; e[3] = 0;
    e.writeUInt16LE(1, 4);
    e.writeUInt16LE(32, 6);
    e.writeUInt32LE(data.length, 8);
    e.writeUInt32LE(offset, 12);
    entries.push(e);
    offset += data.length;
  }
  return Buffer.concat([header, ...entries, ...pngBuffers.map((p) => p.data)]);
}

const outApp = path.resolve("src/app");
const outIcons = path.resolve("public/icons");
fs.mkdirSync(outApp, { recursive: true });
fs.mkdirSync(outIcons, { recursive: true });

const p16 = renderLogo(16);
const p32 = renderLogo(32);
const p180 = renderLogo(180);
const p192 = renderLogo(192);
const p512 = renderLogo(512);

fs.writeFileSync(path.join(outApp, "favicon.ico"), buildIco([{ size: 16, data: p16 }, { size: 32, data: p32 }]));
fs.writeFileSync(path.join(outApp, "icon.png"), p32);
fs.writeFileSync(path.join(outApp, "apple-icon.png"), p180);
fs.writeFileSync(path.join(outIcons, "icon-192.png"), p192);
fs.writeFileSync(path.join(outIcons, "icon-512.png"), p512);
console.log("Generated FleetX favicons and app icons successfully.");
