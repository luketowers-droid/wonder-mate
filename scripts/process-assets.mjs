import fs from 'node:fs';
import path from 'node:path';
import jpeg from 'jpeg-js';
import { PNG } from 'pngjs';

const ARTIFACT_DIR =
  process.env.RAW_ASSETS_DIR ||
  'C:\\Users\\luket\\.gemini\\antigravity\\brain\\dcc1be71-d16a-47d3-8a1b-35b6d4857489';

const OUT_ROOT = path.resolve(process.cwd(), 'public', 'assets');
const OUT_BACKDROPS = path.join(OUT_ROOT, 'backdrops');
const OUT_SPRITES = path.join(OUT_ROOT, 'sprites');
const OUT_PORTRAITS = path.join(OUT_ROOT, 'portraits');

for (const dir of [OUT_BACKDROPS, OUT_SPRITES, OUT_PORTRAITS]) {
  fs.mkdirSync(dir, { recursive: true });
}

function readImageAsPng(filePath) {
  const buf = fs.readFileSync(filePath);
  if (filePath.toLowerCase().endsWith('.png')) {
    return PNG.sync.read(buf);
  }
  const decoded = jpeg.decode(buf, { useTArray: true });
  const png = new PNG({ width: decoded.width, height: decoded.height });
  png.data = Buffer.from(decoded.data);
  return png;
}

function writePng(png, filePath) {
  const buf = PNG.sync.write(png, { colorType: 6 });
  fs.writeFileSync(filePath, buf);
}

function findLatestByPrefix(dir, prefix) {
  if (!fs.existsSync(dir)) return null;
  const files = fs
    .readdirSync(dir)
    .filter((f) => f.startsWith(prefix) && /\.(jpg|jpeg|png)$/i.test(f))
    .sort();
  if (files.length === 0) return null;
  return path.join(dir, files[files.length - 1]);
}

function colorDist(r1, g1, b1, r2, g2, b2) {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

function isMagentaBg(r, g, b, bgR, bgG, bgB, strictness = 1) {
  const d = colorDist(r, g, b, bgR, bgG, bgB);
  if (d < 82 * strictness) return true;
  const bgLooksMagenta = bgR > 180 && bgB > 180 && bgG < 100;
  if (bgLooksMagenta) {
    const rbMin = Math.min(r, b);
    const magentaExcess = rbMin - g;
    if (magentaExcess > 70 / strictness && Math.abs(r - b) < 82) return true;
  }
  return false;
}

/**
 * Flood-fill from all 4 image borders removing connected magenta chroma-key pixels,
 * clears interior enclosed magenta gaps (e.g. between legs/arms), and defringes outer 1-2px halo.
 */
function stripBackgroundFloodFill(png) {
  const { width, height, data } = png;

  const corners = [
    [4, 4],
    [width - 5, 4],
    [4, height - 5],
    [width - 5, height - 5],
  ];
  let bgR = 0;
  let bgG = 0;
  let bgB = 0;
  for (const [cx, cy] of corners) {
    const i = (cy * width + cx) * 4;
    bgR += data[i];
    bgG += data[i + 1];
    bgB += data[i + 2];
  }
  bgR = Math.round(bgR / 4);
  bgG = Math.round(bgG / 4);
  bgB = Math.round(bgB / 4);

  const visited = new Uint8Array(width * height);
  const queue = new Int32Array(width * height);
  let head = 0;
  let tail = 0;

  const tryEnqueue = (x, y) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return;
    const idx = y * width + x;
    if (visited[idx]) return;
    const p = idx * 4;
    if (data[p + 3] === 0 || isMagentaBg(data[p], data[p + 1], data[p + 2], bgR, bgG, bgB, 1.0)) {
      visited[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < width; x++) {
    tryEnqueue(x, 0);
    tryEnqueue(x, height - 1);
  }
  for (let y = 0; y < height; y++) {
    tryEnqueue(0, y);
    tryEnqueue(width - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    const p = idx * 4;
    data[p + 3] = 0;

    const x = idx % width;
    const y = (idx - x) / width;
    tryEnqueue(x - 1, y);
    tryEnqueue(x + 1, y);
    tryEnqueue(x, y - 1);
    tryEnqueue(x, y + 1);
  }

  // Clear interior enclosed magenta pockets (e.g. between arm and balloon string / legs)
  const bgLooksMagenta = bgR > 180 && bgB > 180 && bgG < 100;
  if (bgLooksMagenta) {
    for (let i = 0; i < width * height; i++) {
      const p = i * 4;
      if (data[p + 3] === 0) continue;
      if (isMagentaBg(data[p], data[p + 1], data[p + 2], bgR, bgG, bgB, 0.9)) {
        data[p + 3] = 0;
      }
    }
  }

  // 2-pass defringe on border pixels with JPEG magenta spill
  for (let pass = 0; pass < 2; pass++) {
    const toClear = [];
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const idx = y * width + x;
        const p = idx * 4;
        if (data[p + 3] === 0) continue;
        const hasTransparentNeighbor =
          data[((y - 1) * width + x) * 4 + 3] === 0 ||
          data[((y + 1) * width + x) * 4 + 3] === 0 ||
          data[(y * width + (x - 1)) * 4 + 3] === 0 ||
          data[(y * width + (x + 1)) * 4 + 3] === 0;
        if (!hasTransparentNeighbor) continue;

        const r = data[p];
        const g = data[p + 1];
        const b = data[p + 2];
        const d = colorDist(r, g, b, bgR, bgG, bgB);
        if (d < 145 || (bgLooksMagenta && Math.min(r, b) - g > 34)) {
          toClear.push(p);
        }
      }
    }
    for (const p of toClear) {
      data[p + 3] = 0;
    }
  }

  return png;
}

function cropAlphaBounds(png, pad = 2) {
  const { width, height, data } = png;
  let minX = width;
  let minY = height;
  let maxX = 0;
  let maxY = 0;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > 20) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) return png;

  const sx = Math.max(0, minX - pad);
  const sy = Math.max(0, minY - pad);
  const cw = Math.min(width - sx, maxX - minX + 1 + pad * 2);
  const ch = Math.min(height - sy, maxY - minY + 1 + pad * 2);

  const out = new PNG({ width: cw, height: ch });
  PNG.bitblt(png, out, sx, sy, cw, ch, 0, 0);
  return out;
}

function resizePng(src, targetW, targetH, alphaCutoff = 115) {
  const out = new PNG({ width: targetW, height: targetH });
  const scaleX = src.width / targetW;
  const scaleY = src.height / targetH;

  for (let y = 0; y < targetH; y++) {
    const sy0 = Math.floor(y * scaleY);
    const sy1 = Math.max(sy0 + 1, Math.min(src.height, Math.ceil((y + 1) * scaleY)));
    for (let x = 0; x < targetW; x++) {
      const sx0 = Math.floor(x * scaleX);
      const sx1 = Math.max(sx0 + 1, Math.min(src.width, Math.ceil((x + 1) * scaleX)));

      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      let weightSum = 0;
      let count = 0;

      for (let sy = sy0; sy < sy1; sy++) {
        for (let sx = sx0; sx < sx1; sx++) {
          const i = (sy * src.width + sx) * 4;
          const pa = src.data[i + 3];
          a += pa;
          count++;
          if (pa > 0) {
            r += src.data[i] * pa;
            g += src.data[i + 1] * pa;
            b += src.data[i + 2] * pa;
            weightSum += pa;
          }
        }
      }

      const oi = (y * targetW + x) * 4;
      const avgA = a / Math.max(1, count);
      if (alphaCutoff > 0 && avgA < alphaCutoff) {
        out.data[oi + 3] = 0;
      } else if (weightSum > 0) {
        out.data[oi] = Math.round(r / weightSum);
        out.data[oi + 1] = Math.round(g / weightSum);
        out.data[oi + 2] = Math.round(b / weightSum);
        out.data[oi + 3] = alphaCutoff > 0 ? 255 : Math.round(avgA);
      }
    }
  }
  return out;
}

function resizeCover(src, targetW, targetH) {
  const srcRatio = src.width / src.height;
  const dstRatio = targetW / targetH;
  let sx = 0;
  let sy = 0;
  let sw = src.width;
  let sh = src.height;

  if (srcRatio > dstRatio) {
    sw = Math.round(src.height * dstRatio);
    sx = Math.floor((src.width - sw) / 2);
  } else {
    sh = Math.round(src.width / dstRatio);
    sy = Math.floor((src.height - sh) / 2);
  }

  const cropped = new PNG({ width: sw, height: sh });
  PNG.bitblt(src, cropped, sx, sy, sw, sh, 0, 0);
  return resizePng(cropped, targetW, targetH, 0);
}

function makePortrait(croppedSprite, size = 76) {
  const side = Math.min(croppedSprite.width, Math.round(croppedSprite.height * 0.72));
  const sx = Math.max(0, Math.floor((croppedSprite.width - side) / 2));
  const safeW = Math.min(side, croppedSprite.width - sx);
  const safeH = Math.min(side, croppedSprite.height);
  const square = new PNG({ width: safeW, height: safeH });
  PNG.bitblt(croppedSprite, square, sx, 0, safeW, safeH, 0, 0);
  return resizePng(square, size, size, 100);
}

const BACKDROP_MAP = [
  { prefix: 'bg_title_', out: 'bg-title.png', w: 1280, h: 720 },
  { prefix: 'bg_worldmap_', out: 'bg-worldmap.png', w: 1280, h: 720 },
  { prefix: 'bg_servo_interior_', out: 'bg-servo-interior.png', w: 1280, h: 720 },
  { prefix: 'bg_sydney_', out: 'bg-sydney.png', w: 1280, h: 720 },
  { prefix: 'bg_brisbane_', out: 'bg-brisbane.png', w: 1280, h: 720 },
  { prefix: 'bg_melbourne_', out: 'bg-melbourne.png', w: 1280, h: 720 },
  { prefix: 'bg_fnq_', out: 'bg-fnq.png', w: 1280, h: 720 },
  { prefix: 'bg_uluru_', out: 'bg-uluru.png', w: 1280, h: 720 },
  { prefix: 'bg_tasmania_', out: 'bg-tasmania.png', w: 1280, h: 720 },
];

const SPRITE_MAP = [
  { prefix: 'hero_matilda_', out: 'hero-matilda.png', portrait: 'hero-matilda.png', maxW: 96, maxH: 96 },
  { prefix: 'buddy_bazza_', out: 'buddy-bazza.png', portrait: 'buddy-bazza.png', maxW: 84, maxH: 96 },
  { prefix: 'buddy_crikey_steve_', out: 'buddy-crikey-steve.png', portrait: 'buddy-crikey-steve.png', maxW: 86, maxH: 92 },
  { prefix: 'buddy_macca_', out: 'buddy-macca.png', portrait: 'buddy-macca.png', maxW: 84, maxH: 88 },
];

let count = 0;

for (const b of BACKDROP_MAP) {
  const srcPath = findLatestByPrefix(ARTIFACT_DIR, b.prefix);
  if (!srcPath) {
    console.log(`[skip] backdrop ${b.prefix}`);
    continue;
  }
  const src = readImageAsPng(srcPath);
  const resized = resizeCover(src, b.w, b.h);
  writePng(resized, path.join(OUT_BACKDROPS, b.out));
  console.log(`[ok] backdrop ${b.out} (${b.w}x${b.h}) from ${path.basename(srcPath)}`);
  count++;
}

for (const s of SPRITE_MAP) {
  const srcPath = findLatestByPrefix(ARTIFACT_DIR, s.prefix);
  if (!srcPath) {
    console.log(`[skip] sprite ${s.prefix}`);
    continue;
  }
  const src = readImageAsPng(srcPath);
  stripBackgroundFloodFill(src);
  const cropped = cropAlphaBounds(src, 2);

  const scale = Math.min(s.maxW / cropped.width, s.maxH / cropped.height);
  const dw = Math.max(16, Math.round(cropped.width * scale));
  const dh = Math.max(16, Math.round(cropped.height * scale));
  const resized = resizePng(cropped, dw, dh, 120);
  writePng(resized, path.join(OUT_SPRITES, s.out));

  if (s.portrait) {
    const portrait = makePortrait(cropped, 76);
    writePng(portrait, path.join(OUT_PORTRAITS, s.portrait));
  }
  console.log(`[ok] sprite ${s.out} (${dw}x${dh}) from ${path.basename(srcPath)}`);
  count++;
}

console.log(`Processed ${count} HD Sega arcade assets into public/assets/`);
