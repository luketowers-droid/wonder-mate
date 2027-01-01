import Phaser from 'phaser';
import type { BiomeId } from '../types/game';

/**
 * Pixel-snapped 2x HD offscreen surface so all sculpted tiles, props, and sprites
 * match the exact 2px crisp Sega System 2 pixel cluster density on a 1280x720 HD canvas.
 */
export class PixelSurface {
  readonly logicalW: number;
  readonly logicalH: number;
  readonly scale: number;
  private buf: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;

  constructor(logicalW: number, logicalH: number, scale = 2) {
    this.logicalW = logicalW;
    this.logicalH = logicalH;
    this.scale = scale;
    this.buf = document.createElement('canvas');
    this.buf.width = logicalW;
    this.buf.height = logicalH;
    const ctx = this.buf.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('Failed to create 2D context for PixelSurface');
    ctx.imageSmoothingEnabled = false;
    this.ctx = ctx;
  }

  px(x: number, y: number, w: number, h: number, color: string): void {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  circle(cx: number, cy: number, r: number, color: string): void {
    this.ctx.fillStyle = color;
    const r2 = r * r;
    const x0 = Math.floor(cx - r);
    const x1 = Math.ceil(cx + r);
    const y0 = Math.floor(cy - r);
    const y1 = Math.ceil(cy + r);
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx;
        const dy = y - cy;
        if (dx * dx + dy * dy <= r2) {
          this.ctx.fillRect(x, y, 1, 1);
        }
      }
    }
  }

  ellipse(cx: number, cy: number, rx: number, ry: number, color: string): void {
    this.ctx.fillStyle = color;
    const x0 = Math.floor(cx - rx);
    const x1 = Math.ceil(cx + rx);
    const y0 = Math.floor(cy - ry);
    const y1 = Math.ceil(cy + ry);
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const nx = (x - cx) / Math.max(0.5, rx);
        const ny = (y - cy) / Math.max(0.5, ry);
        if (nx * nx + ny * ny <= 1.0) {
          this.ctx.fillRect(x, y, 1, 1);
        }
      }
    }
  }

  /**
   * Shaded 3-tone arcade sphere/blob (shadow base, midtone upper-left, specular highlight).
   */
  shadedBlob(
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    dark: string,
    mid: string,
    light: string,
  ): void {
    this.ellipse(cx, cy, rx, ry, dark);
    this.ellipse(cx - rx * 0.1, cy - ry * 0.12, rx * 0.85, ry * 0.84, mid);
    this.ellipse(cx - rx * 0.25, cy - ry * 0.28, rx * 0.44, ry * 0.38, light);
  }

  poly(points: Array<[number, number]>, color: string): void {
    if (points.length < 3) return;
    this.ctx.fillStyle = color;
    this.ctx.beginPath();
    this.ctx.moveTo(Math.round(points[0][0]), Math.round(points[0][1]));
    for (let i = 1; i < points.length; i++) {
      this.ctx.lineTo(Math.round(points[i][0]), Math.round(points[i][1]));
    }
    this.ctx.closePath();
    this.ctx.fill();
    this.thresholdAlpha();
  }

  line(x1: number, y1: number, x2: number, y2: number, thickness: number, color: string): void {
    const steps = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1) * 2;
    this.ctx.fillStyle = color;
    const half = Math.floor(thickness / 2);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = Math.round(x1 + (x2 - x1) * t);
      const y = Math.round(y1 + (y2 - y1) * t);
      this.ctx.fillRect(x - half, y - half, thickness, thickness);
    }
  }

  thresholdAlpha(cutoff = 110): void {
    const img = this.ctx.getImageData(0, 0, this.logicalW, this.logicalH);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      d[i + 3] = d[i + 3] >= cutoff ? 255 : 0;
    }
    this.ctx.putImageData(img, 0, 0);
  }

  /**
   * Adds a crisp 1px Sega System 2 dark colored pixel outline around opaque pixels.
   */
  applyOutline(outlineHex = '#23151d'): void {
    const r = parseInt(outlineHex.slice(1, 3), 16);
    const g = parseInt(outlineHex.slice(3, 5), 16);
    const b = parseInt(outlineHex.slice(5, 7), 16);

    const img = this.ctx.getImageData(0, 0, this.logicalW, this.logicalH);
    const d = img.data;
    const w = this.logicalW;
    const h = this.logicalH;
    const toOutline: number[] = [];

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = (y * w + x) * 4;
        if (d[idx + 3] > 0) continue;
        const touchesOpaque =
          (x > 0 && d[(y * w + (x - 1)) * 4 + 3] > 0) ||
          (x < w - 1 && d[(y * w + (x + 1)) * 4 + 3] > 0) ||
          (y > 0 && d[((y - 1) * w + x) * 4 + 3] > 0) ||
          (y < h - 1 && d[((y + 1) * w + x) * 4 + 3] > 0);
        if (touchesOpaque) toOutline.push(idx);
      }
    }

    for (const idx of toOutline) {
      d[idx] = r;
      d[idx + 1] = g;
      d[idx + 2] = b;
      d[idx + 3] = 255;
    }
    this.ctx.putImageData(img, 0, 0);
  }

  register(scene: Phaser.Scene, key: string): void {
    if (scene.textures.exists(key)) return;
    const outW = this.logicalW * this.scale;
    const outH = this.logicalH * this.scale;
    const tex = scene.textures.createCanvas(key, outW, outH);
    if (!tex) return;
    const ctx = tex.getContext();
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, outW, outH);
    ctx.drawImage(this.buf, 0, 0, outW, outH);
    tex.refresh();
  }

  /**
   * Also registers an upper-body square portrait texture for HUD & Road-Trip Postcards.
   */
  registerPortrait(scene: Phaser.Scene, key: string, cropTopRatio = 0.72): void {
    if (scene.textures.exists(key)) return;
    const size = 76;
    const tex = scene.textures.createCanvas(key, size, size);
    if (!tex) return;
    const ctx = tex.getContext();
    ctx.imageSmoothingEnabled = false;
    const side = Math.min(this.logicalW, Math.round(this.logicalH * cropTopRatio));
    const sx = Math.max(0, Math.floor((this.logicalW - side) / 2));
    ctx.clearRect(0, 0, size, size);
    ctx.drawImage(this.buf, sx, 0, side, side, 2, 2, size - 4, size - 4);
    tex.refresh();
  }
}

interface BiomeTilePalette {
  topHighlight: string;
  topMid: string;
  topShadow: string;
  bodyHighlight: string;
  bodyMid: string;
  bodyShadow: string;
  mortar: string;
  pebble: string;
  outline: string;
}

const BIOME_TILES: Record<BiomeId, BiomeTilePalette> = {
  sydney: {
    // Sun-drenched Bondi sandstone + lush headland grass
    topHighlight: '#86efac',
    topMid: '#22c55e',
    topShadow: '#15803d',
    bodyHighlight: '#fcd34d',
    bodyMid: '#d97706',
    bodyShadow: '#92400e',
    mortar: '#78350f',
    pebble: '#fef08a',
    outline: '#2b1912',
  },
  brisbane: {
    // Lush subtropical turf + Queensland warm sandstone brick + jacaranda petals
    topHighlight: '#86efac',
    topMid: '#16a34a',
    topShadow: '#14532d',
    bodyHighlight: '#d97706',
    bodyMid: '#a16207',
    bodyShadow: '#713f12',
    mortar: '#451a03',
    pebble: '#c084fc',
    outline: '#21141c',
  },
  melbourne: {
    // Bluestone laneway cobbles + heritage red-brick courses
    topHighlight: '#cbd5e1',
    topMid: '#64748b',
    topShadow: '#334155',
    bodyHighlight: '#dc2626',
    bodyMid: '#991b1b',
    bodyShadow: '#5b1414',
    mortar: '#475569',
    pebble: '#f59e0b',
    outline: '#161421',
  },
  fnq: {
    // Emerald rainforest moss + ancient jungle river stone
    topHighlight: '#a3e635',
    topMid: '#16a34a',
    topShadow: '#14532d',
    bodyHighlight: '#78716c',
    bodyMid: '#57534e',
    bodyShadow: '#292524',
    mortar: '#1c1917',
    pebble: '#38bdf8',
    outline: '#111c17',
  },
  uluru: {
    // Red Centre layered ochre rock + sunlit sandstone strata
    topHighlight: '#fdba74',
    topMid: '#ea580c',
    topShadow: '#9a3412',
    bodyHighlight: '#dc2626',
    bodyMid: '#b91c1c',
    bodyShadow: '#7f1d1d',
    mortar: '#450a0a',
    pebble: '#fde047',
    outline: '#2a0e0c',
  },
  tasmania: {
    // Snow-frosted alpine slate + mossy granite cliff blocks
    topHighlight: '#f8fafc',
    topMid: '#bae6fd',
    topShadow: '#38bdf8',
    bodyHighlight: '#64748b',
    bodyMid: '#475569',
    bodyShadow: '#1e293b',
    mortar: '#0f172a',
    pebble: '#a855f7',
    outline: '#111226',
  },
  custom: {
    // Golden WA limestone + turquoise coastal accents
    topHighlight: '#fde047',
    topMid: '#22c55e',
    topShadow: '#15803d',
    bodyHighlight: '#fbbf24',
    bodyMid: '#d97706',
    bodyShadow: '#92400e',
    mortar: '#78350f',
    pebble: '#38bdf8',
    outline: '#231612',
  },
};

/**
 * Generates sculpted 64x64 HD Monster-Land-style ground & ledge tilesets,
 * animated shimmering water, timber bridges, shop doors, secret blocks, and regional Aussie props.
 */
export function buildHdTilesAndProps(scene: Phaser.Scene): void {
  // 1. Sculpted 64x96 Biome Ground Tiles (32x48 logical @ 2x = 64x96 HD — zero bottom grass repeat!)
  for (const [biome, pal] of Object.entries(BIOME_TILES) as Array<[BiomeId, BiomeTilePalette]>) {
    const s = new PixelSurface(32, 48, 2);

    // Base masonry / rock strata extending cleanly through full 96px floor depth
    s.px(0, 7, 32, 41, pal.bodyMid);

    // Sculpted interlocking Wonder Boy in Monster Land arcade cliff/brick courses
    const stones = [
      [0, 9, 15, 10],
      [16, 9, 16, 10],
      [0, 20, 9, 12],
      [10, 20, 14, 12],
      [25, 20, 7, 12],
      [0, 33, 14, 15],
      [15, 33, 17, 15],
    ];
    for (const [bx, by, bw, bh] of stones) {
      s.px(bx, by, bw, bh, pal.mortar);
      s.px(bx + 1, by + 1, bw - 2, bh - 2, pal.bodyMid);
      // Top-left bevel highlight
      s.px(bx + 1, by + 1, bw - 3, 2, pal.bodyHighlight);
      s.px(bx + 1, by + 1, 1, bh - 3, pal.bodyHighlight);
      // Bottom-right shadow bevel
      s.px(bx + 1, by + bh - 2, bw - 2, 1, pal.bodyShadow);
      s.px(bx + bw - 2, by + 2, 1, bh - 3, pal.bodyShadow);
      // Dithered stone texture specks
      s.px(bx + 3, by + 4, 2, 1, pal.bodyShadow);
      if (bw > 10) s.px(bx + bw - 5, by + 5, 2, 2, pal.bodyHighlight);
    }

    // Occasional bright regional accent pebble/petal
    s.px(6, 14, 2, 2, pal.pebble);
    s.px(22, 25, 2, 2, pal.pebble);
    s.px(9, 39, 2, 2, pal.pebble);

    // Rich scalloped top overhang turf / snow / sandstone cap (Wonder Boy signature!)
    s.px(0, 0, 32, 2, pal.outline);
    s.px(0, 2, 32, 2, pal.topHighlight);
    s.px(0, 4, 32, 3, pal.topMid);
    const scallops = [
      [1, 3],
      [5, 4],
      [10, 2],
      [14, 5],
      [20, 3],
      [25, 4],
      [29, 2],
    ];
    for (const [sx, len] of scallops) {
      s.px(sx, 7, 3, len, pal.topMid);
      s.px(sx, 7 + len - 1, 3, 1, pal.topShadow);
      s.px(sx, 7 + len, 3, 1, pal.outline);
      s.px(sx + 1, 3, 1, 2, pal.topHighlight);
    }
    s.px(0, 7, 32, 1, pal.topShadow);

    s.register(scene, `tile-${biome}`);
  }

  // 2. Sculpted Timber Moving Platform (Ferry / Tram Deck — 64x32 HD)
  {
    const s = new PixelSurface(32, 16, 2);
    s.px(0, 0, 32, 16, '#23151d');
    s.px(1, 1, 30, 5, '#facc15');
    s.px(1, 1, 30, 2, '#fef08a');
    s.px(1, 6, 30, 8, '#15803d');
    s.px(1, 12, 30, 2, '#0f5132');
    // Brass rivets & plank seams
    for (let x = 4; x < 30; x += 8) {
      s.px(x, 3, 2, 2, '#92400e');
      s.px(x, 8, 3, 3, '#facc15');
      s.px(x + 1, 9, 1, 1, '#fef9c3');
    }
    s.register(scene, 'tile-moving');
  }

  // 3. Sculpted Crumbling Timber Log Bridge (64x32 HD)
  {
    const s = new PixelSurface(32, 16, 2);
    s.px(0, 0, 32, 16, '#23151d');
    for (let x = 1; x < 31; x += 7) {
      s.px(x, 1, 6, 13, '#b45309');
      s.px(x, 1, 6, 3, '#f59e0b');
      s.px(x, 11, 6, 3, '#78350f');
      s.px(x + 2, 5, 2, 4, '#78350f');
      // Rope binding
      s.px(x, 6, 6, 2, '#fde68a');
    }
    s.register(scene, 'tile-crumble');
  }

  // 4. Shimmering Animated Water Tiles (2 frames, 64x48 HD)
  for (let frame = 0; frame < 2; frame++) {
    const s = new PixelSurface(32, 24, 2);
    s.px(0, 4, 32, 20, '#0284c7');
    s.px(0, 12, 32, 12, '#0369a1');
    s.px(0, 18, 32, 6, '#075985');
    // Undulating pixel wave crests
    const shift = frame * 8;
    for (let x = 0; x < 32; x++) {
      const waveY = Math.round(3 + Math.sin(((x + shift) / 32) * Math.PI * 2) * 2);
      s.px(x, waveY, 1, 3, '#e0f2fe');
      s.px(x, waveY + 2, 1, 3, '#38bdf8');
    }
    // Underwater sparkle lines
    s.px((4 + shift) % 28, 10, 6, 1, '#7dd3fc');
    s.px((18 + shift) % 26, 15, 7, 1, '#38bdf8');
    s.register(scene, `tile-water-${frame}`);
  }

  // 5. Monster Land Iconic In-Level Shop / Milk Bar Door (88x108 HD!)
  {
    const s = new PixelSurface(44, 54, 2);
    // Stone archway frame
    s.px(4, 10, 36, 44, '#78716c');
    s.px(6, 12, 32, 42, '#a8a29e');
    // Striped Aussie Surf/Milk-Bar Awning at top!
    for (let x = 2; x < 42; x += 6) {
      const col = (x / 6) % 2 === 0 ? '#15803d' : '#facc15';
      const hi = (x / 6) % 2 === 0 ? '#22c55e' : '#fef08a';
      s.px(x, 6, 6, 9, col);
      s.px(x, 6, 6, 3, hi);
      s.px(x + 1, 15, 4, 2, col);
    }
    // Warm golden lit doorway interior
    s.px(11, 18, 22, 36, '#451a03');
    s.px(13, 20, 18, 34, '#92400e');
    s.px(15, 22, 14, 30, '#d97706');
    // Glowing shop window pane + warm lantern light
    s.px(16, 24, 12, 11, '#fef08a');
    s.px(18, 25, 8, 8, '#ffffff');
    s.px(21, 24, 2, 11, '#92400e');
    s.px(16, 29, 12, 2, '#92400e');
    // Brass doorknob
    s.px(27, 40, 3, 3, '#facc15');
    // Hanging brass sign above awning
    s.px(12, 1, 20, 6, '#facc15');
    s.px(13, 2, 18, 4, '#15803d');
    s.px(16, 3, 12, 2, '#fef08a');
    s.applyOutline('#221318');
    s.register(scene, 'prop-shop-door');
  }

  // 6. Hidden Secret Coin Block (sparkle & revealed golden Aussie crest block)
  {
    const sp = new PixelSurface(24, 24, 2);
    sp.px(11, 4, 2, 16, '#fef9c3');
    sp.px(4, 11, 16, 2, '#fef9c3');
    sp.px(9, 9, 6, 6, '#facc15');
    sp.px(10, 10, 4, 4, '#ffffff');
    sp.register(scene, 'prop-secret-sparkle');

    const blk = new PixelSurface(28, 28, 2);
    blk.px(2, 2, 24, 24, '#b45309');
    blk.px(3, 3, 22, 22, '#facc15');
    blk.px(3, 3, 22, 3, '#fef08a');
    blk.px(3, 22, 22, 3, '#a16207');
    // Corner rivets + Southern Cross star emblem
    blk.px(5, 5, 2, 2, '#78350f');
    blk.px(21, 5, 2, 2, '#78350f');
    blk.px(5, 21, 2, 2, '#78350f');
    blk.px(21, 21, 2, 2, '#78350f');
    blk.px(12, 8, 4, 12, '#15803d');
    blk.px(8, 12, 12, 4, '#15803d');
    blk.px(13, 12, 2, 4, '#fef08a');
    blk.applyOutline('#23151d');
    blk.register(scene, 'prop-secret-hit');
  }

  // 7. Hills Hoist Springboard (72x36 HD!)
  {
    const s = new PixelSurface(36, 18, 2);
    // Steel post & coiled spring base
    s.px(16, 6, 4, 11, '#94a3b8');
    s.px(17, 6, 1, 11, '#e2e8f0');
    s.px(11, 10, 14, 2, '#cbd5e1');
    s.px(13, 13, 10, 2, '#94a3b8');
    s.px(9, 15, 18, 3, '#475569');
    // Classic green & gold springy top pad
    s.px(3, 2, 30, 5, '#15803d');
    s.px(4, 2, 28, 2, '#4ade80');
    s.px(6, 4, 24, 2, '#facc15');
    s.applyOutline('#1e1522');
    s.register(scene, 'prop-spring');
  }

  // 8. Checkpoints (Off & Lit Aussie Servo Sign — 44x64 HD!)
  for (const active of [false, true]) {
    const s = new PixelSurface(22, 32, 2);
    s.px(9, 14, 4, 16, '#92400e');
    s.px(10, 14, 1, 16, '#d97706');
    s.px(6, 28, 10, 3, '#78716c');
    // Retro diamond / servo flag sign
    s.px(3, 3, 16, 12, active ? '#15803d' : '#475569');
    s.px(4, 4, 14, 3, active ? '#4ade80' : '#94a3b8');
    s.px(6, 7, 10, 5, active ? '#facc15' : '#cbd5e1');
    if (active) {
      s.px(8, 8, 6, 3, '#ffffff');
    }
    s.applyOutline('#221318');
    s.register(scene, active ? 'prop-checkpoint-on' : 'prop-checkpoint-off');
  }

  // 9. Yellow Diamond Aussie Road Signpost (44x60 HD!)
  {
    const s = new PixelSurface(22, 30, 2);
    s.px(10, 15, 2, 14, '#78350f');
    s.px(11, 15, 1, 14, '#b45309');
    s.poly(
      [
        [11, 2],
        [20, 11],
        [11, 20],
        [2, 11],
      ],
      '#facc15',
    );
    s.poly(
      [
        [11, 4],
        [18, 11],
        [11, 18],
        [4, 11],
      ],
      '#fde047',
    );
    // Tiny roo silhouette inside diamond!
    s.px(9, 9, 4, 4, '#23151d');
    s.px(12, 7, 2, 3, '#23151d');
    s.px(7, 12, 3, 2, '#23151d');
    s.applyOutline('#23151d');
    s.register(scene, 'prop-signpost');
  }

  // 10. Sculpted Spikes Hazard (64x28 HD)
  {
    const s = new PixelSurface(32, 14, 2);
    for (let x = 2; x <= 24; x += 7) {
      s.poly(
        [
          [x, 12],
          [x + 3, 2],
          [x + 6, 12],
        ],
        '#64748b',
      );
      s.poly(
        [
          [x + 1, 12],
          [x + 3, 3],
          [x + 4, 12],
        ],
        '#e2e8f0',
      );
    }
    s.applyOutline('#1e1522');
    s.register(scene, 'prop-spikes');
  }

  // 11. Environmental Foreground Story Props (Gum Tree, Bondi Flag, Jacaranda Bush, Beach Umbrella, Streetlamp, Campfire)
  buildDecorativeProps(scene);

  // 12. 4x4 Particle Pixel
  if (!scene.textures.exists('fx-pixel')) {
    const tex = scene.textures.createCanvas('fx-pixel', 6, 6);
    if (tex) {
      const ctx = tex.getContext();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 6, 6);
      tex.refresh();
    }
  }
}

function buildDecorativeProps(scene: Phaser.Scene): void {
  // Bondi Red & Yellow Surf Lifesaving Flags (64x84 HD)
  {
    const s = new PixelSurface(32, 42, 2);
    s.px(6, 6, 2, 34, '#e2e8f0');
    s.px(8, 7, 18, 6, '#ef4444');
    s.px(8, 7, 18, 2, '#f87171');
    s.px(8, 13, 18, 6, '#facc15');
    s.px(8, 13, 18, 2, '#fef08a');
    s.applyOutline('#23151d');
    s.register(scene, 'decor-bondi-flag');
  }

  // Eucalyptus Gum Tree (88x128 HD)
  {
    const s = new PixelSurface(44, 64, 2);
    // Pale-bark Australian ghost gum trunk
    s.px(19, 28, 7, 34, '#d6d3d1');
    s.px(20, 28, 3, 34, '#f5f5f4');
    s.px(24, 30, 2, 32, '#a8a29e');
    s.line(21, 34, 12, 22, 3, '#d6d3d1');
    s.line(24, 32, 32, 22, 3, '#d6d3d1');
    // Multi-shaded eucalyptus leaf clusters
    s.shadedBlob(22, 18, 15, 11, '#14532d', '#15803d', '#4ade80');
    s.shadedBlob(12, 22, 9, 7, '#14532d', '#16a34a', '#86efac');
    s.shadedBlob(33, 21, 9, 7, '#14532d', '#16a34a', '#86efac');
    s.applyOutline('#16201a');
    s.register(scene, 'decor-gum-tree');
  }

  // Blooming Purple Jacaranda Bush (76x64 HD)
  {
    const s = new PixelSurface(38, 32, 2);
    s.shadedBlob(19, 20, 14, 10, '#14532d', '#16a34a', '#4ade80');
    s.shadedBlob(12, 16, 8, 6, '#6b21a8', '#a855f7', '#e9d5ff');
    s.shadedBlob(24, 15, 9, 7, '#6b21a8', '#a855f7', '#e9d5ff');
    s.shadedBlob(18, 11, 7, 5, '#7e22ce', '#c084fc', '#f3e8ff');
    s.applyOutline('#1e1326');
    s.register(scene, 'decor-jacaranda');
  }

  // Melbourne Heritage Streetlamp (48x112 HD)
  {
    const s = new PixelSurface(24, 56, 2);
    s.px(11, 14, 3, 40, '#334155');
    s.px(12, 14, 1, 40, '#64748b');
    s.px(8, 50, 9, 5, '#1e293b');
    // Ornate glowing lantern top
    s.px(7, 5, 11, 10, '#facc15');
    s.px(9, 7, 7, 6, '#fef9c3');
    s.px(6, 3, 13, 3, '#1e293b');
    s.px(10, 1, 5, 2, '#475569');
    s.applyOutline('#14121d');
    s.register(scene, 'decor-streetlamp');
  }

  // Tropical Fern & Palm Cluster (76x64 HD)
  {
    const s = new PixelSurface(38, 32, 2);
    s.shadedBlob(19, 24, 15, 7, '#064e3b', '#15803d', '#4ade80');
    s.line(19, 24, 6, 10, 3, '#16a34a');
    s.line(19, 24, 32, 10, 3, '#16a34a');
    s.line(19, 24, 19, 6, 3, '#22c55e');
    s.px(14, 21, 3, 3, '#f43f5e');
    s.px(23, 20, 3, 3, '#facc15');
    s.applyOutline('#0f1f18');
    s.register(scene, 'decor-fern');
  }

  // Outback Campfire (56x48 HD)
  {
    const s = new PixelSurface(28, 24, 2);
    s.px(5, 18, 18, 4, '#78350f');
    s.px(7, 16, 14, 3, '#92400e');
    s.shadedBlob(14, 12, 6, 8, '#dc2626', '#f97316', '#fde047');
    s.ellipse(14, 13, 3, 5, '#fef9c3');
    s.applyOutline('#23151d');
    s.register(scene, 'decor-campfire');
  }
}
