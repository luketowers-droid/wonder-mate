import Phaser from 'phaser';
import type { BiomeId } from '../types/game';
import { PIXEL_SPECS, type PixelArtSpec } from './pixelMatrices';

function renderPixelSpec(scene: Phaser.Scene, key: string, spec: PixelArtSpec): void {
  if (scene.textures.exists(key)) return;
  const scale = spec.scale ?? 2;
  const rows = spec.grid.length;
  const cols = Math.max(...spec.grid.map((row) => row.length));
  const width = cols * scale;
  const height = rows * scale;

  const canvasTex = scene.textures.createCanvas(key, width, height);
  if (!canvasTex) return;
  const ctx = canvasTex.getContext();
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, width, height);

  for (let r = 0; r < rows; r++) {
    const row = spec.grid[r];
    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      const color = spec.palette[ch];
      if (!color || color === 'transparent') continue;
      ctx.fillStyle = color;
      ctx.fillRect(c * scale, r * scale, scale, scale);
    }
  }

  canvasTex.refresh();
}

function createBiomeBackdrop(
  scene: Phaser.Scene,
  biome: BiomeId,
  colors: { skyTop: string; skyBottom: string; farHill: string; midHill: string; accent: string },
): void {
  const skyKey = `bg-sky-${biome}`;
  if (!scene.textures.exists(skyKey)) {
    const tex = scene.textures.createCanvas(skyKey, 640, 360);
    if (tex) {
      const ctx = tex.getContext();
      ctx.imageSmoothingEnabled = false;
      const grad = ctx.createLinearGradient(0, 0, 0, 360);
      grad.addColorStop(0, colors.skyTop);
      grad.addColorStop(1, colors.skyBottom);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 640, 360);

      // Sun / Moon disc & Southern Cross stars for Uluru / Tasmania
      if (biome === 'uluru' || biome === 'tasmania') {
        ctx.fillStyle = '#fef9c3';
        const stars = [
          [70, 36],
          [112, 62],
          [140, 28],
          [165, 58],
          [145, 78], // Southern Cross
          [320, 44],
          [480, 32],
          [560, 64],
        ];
        for (const [sx, sy] of stars) {
          ctx.fillRect(sx, sy, 3, 3);
        }
      }

      // Pixel Sun
      ctx.fillStyle = biome === 'tasmania' ? '#e2e8f0' : '#fde047';
      ctx.beginPath();
      ctx.arc(520, 68, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.arc(520, 68, 38, 0, Math.PI * 2);
      ctx.fill();

      // Fluffy pixel clouds
      ctx.fillStyle = biome === 'melbourne' ? 'rgba(203,213,225,0.65)' : 'rgba(255,255,255,0.75)';
      const clouds = [
        [60, 52, 64],
        [240, 40, 80],
        [410, 74, 56],
      ];
      for (const [cx, cy, cw] of clouds) {
        ctx.fillRect(cx, cy, cw, 12);
        ctx.fillRect(cx + 10, cy - 8, cw - 20, 10);
      }

      tex.refresh();
    }
  }

  // Iconic landmark far parallax layer (tileable 640x240)
  const farKey = `bg-far-${biome}`;
  if (!scene.textures.exists(farKey)) {
    const tex = scene.textures.createCanvas(farKey, 640, 240);
    if (tex) {
      const ctx = tex.getContext();
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, 640, 240);

      // Base distant hills
      ctx.fillStyle = colors.farHill;
      for (let x = 0; x < 640; x += 4) {
        const h = Math.round(52 + Math.sin(x * 0.015) * 18 + Math.cos(x * 0.008) * 10);
        ctx.fillRect(x, 240 - h, 4, h);
      }

      // Iconic Australian Silhouettes per region!
      if (biome === 'sydney') {
        // Sydney Harbour Bridge arch
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(170, 210, 95, Math.PI, 0, false);
        ctx.stroke();
        ctx.fillStyle = '#475569';
        ctx.fillRect(70, 155, 16, 65);
        ctx.fillRect(256, 155, 16, 65);
        ctx.fillRect(55, 195, 232, 8);
        for (let bx = 92; bx <= 248; bx += 16) {
          ctx.fillRect(bx, 130, 3, 66);
        }

        // Sydney Opera House Sails
        ctx.fillStyle = '#f8fafc';
        const sails = [
          [380, 200, 405, 132, 430, 200],
          [418, 200, 452, 118, 482, 200],
          [466, 200, 496, 144, 522, 200],
          [512, 200, 534, 158, 554, 200],
        ];
        for (const [x1, y1, x2, y2, x3, y3] of sails) {
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.quadraticCurveTo(x2 - 8, y2, x2, y2);
          ctx.lineTo(x3, y3);
          ctx.closePath();
          ctx.fill();
        }
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(370, 200, 192, 14);
      } else if (biome === 'brisbane') {
        // Story Bridge silhouette
        ctx.fillStyle = '#475569';
        ctx.fillRect(70, 188, 220, 8);
        ctx.fillRect(108, 128, 10, 68);
        ctx.fillRect(240, 128, 10, 68);
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(74, 188);
        ctx.lineTo(113, 128);
        ctx.lineTo(176, 158);
        ctx.lineTo(245, 128);
        ctx.lineTo(286, 188);
        ctx.stroke();

        // South Bank Wheel of Brisbane
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(410, 146, 40, 0, Math.PI * 2);
        ctx.stroke();
        for (let a = 0; a < 8; a++) {
          const ang = (a * Math.PI) / 4;
          ctx.beginPath();
          ctx.moveTo(410, 146);
          ctx.lineTo(410 + Math.cos(ang) * 40, 146 + Math.sin(ang) * 40);
          ctx.stroke();
        }

        // Purple Jacaranda canopies
        ctx.fillStyle = '#a855f7';
        ctx.fillRect(500, 150, 44, 24);
        ctx.fillRect(508, 138, 28, 16);
        ctx.fillStyle = '#78350f';
        ctx.fillRect(518, 174, 8, 34);
      } else if (biome === 'melbourne') {
        // Melbourne City Skyline + Eureka Tower gold crown
        ctx.fillStyle = '#334155';
        const towers = [
          [60, 110, 34],
          [100, 86, 42],
          [150, 128, 36],
          [194, 96, 30],
        ];
        for (const [tx, ty, tw] of towers) {
          ctx.fillRect(tx, ty, tw, 240 - ty);
        }
        // Gold top on Eureka tower
        ctx.fillStyle = '#facc15';
        ctx.fillRect(100, 86, 42, 18);

        // Flinders Street Station Dome
        ctx.fillStyle = '#d97706';
        ctx.fillRect(260, 168, 92, 42);
        ctx.fillStyle = '#15803d';
        ctx.beginPath();
        ctx.arc(306, 168, 22, Math.PI, 0);
        ctx.fill();

        // Twelve Apostles Sea Stacks
        ctx.fillStyle = '#b45309';
        ctx.fillRect(430, 140, 26, 80);
        ctx.fillRect(474, 156, 22, 64);
        ctx.fillRect(520, 126, 32, 94);
        ctx.fillRect(572, 162, 20, 58);
      } else if (biome === 'fnq') {
        // Daintree Mountain Canopy & Waterfall
        ctx.fillStyle = '#14532d';
        ctx.fillRect(40, 112, 160, 110);
        ctx.fillRect(72, 92, 96, 30);
        // Sparkling waterfall
        ctx.fillStyle = '#7dd3fc';
        ctx.fillRect(110, 112, 18, 108);
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(116, 118, 6, 102);

        // Palm trees & Reef silhouettes
        const palms = [290, 345, 500, 560];
        for (const px of palms) {
          ctx.fillStyle = '#78350f';
          ctx.fillRect(px, 142, 8, 72);
          ctx.fillStyle = '#16a34a';
          ctx.fillRect(px - 18, 134, 44, 10);
          ctx.fillRect(px - 10, 126, 28, 10);
        }
      } else if (biome === 'uluru') {
        // Iconic Uluru Monolith!
        ctx.fillStyle = '#b91c1c';
        ctx.beginPath();
        ctx.moveTo(140, 215);
        ctx.lineTo(185, 118);
        ctx.lineTo(430, 114);
        ctx.lineTo(476, 215);
        ctx.closePath();
        ctx.fill();
        // Ochre sunset ridge highlight
        ctx.fillStyle = '#ea580c';
        ctx.fillRect(195, 118, 224, 14);
        ctx.fillStyle = '#7f1d1d';
        ctx.fillRect(240, 142, 14, 58);
        ctx.fillRect(320, 138, 18, 62);
        ctx.fillRect(388, 146, 12, 54);
      } else if (biome === 'tasmania') {
        // Jagged Cradle Mountain Peaks!
        ctx.fillStyle = '#475569';
        const peaks = [
          [50, 220, 155, 84, 260, 220],
          [190, 220, 290, 72, 390, 220],
          [320, 220, 445, 96, 570, 220],
        ];
        for (const [x1, y1, x2, y2, x3, y3] of peaks) {
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.lineTo(x3, y3);
          ctx.closePath();
          ctx.fill();
          // Snow caps
          ctx.fillStyle = '#f1f5f9';
          ctx.beginPath();
          ctx.moveTo(x2, y2);
          ctx.lineTo(x2 - 22, y2 + 30);
          ctx.lineTo(x2 + 22, y2 + 30);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#475569';
        }
      } else {
        // Custom: Gum tree silhouettes & distant ranges
        ctx.fillStyle = colors.midHill;
        for (const gx of [120, 310, 500]) {
          ctx.fillRect(gx, 146, 10, 74);
          ctx.fillRect(gx - 22, 128, 54, 22);
        }
      }

      tex.refresh();
    }
  }

  // Midground rolling bushes / gum trees / shoreline layer
  const midKey = `bg-mid-${biome}`;
  if (!scene.textures.exists(midKey)) {
    const tex = scene.textures.createCanvas(midKey, 640, 120);
    if (tex) {
      const ctx = tex.getContext();
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, 640, 120);
      ctx.fillStyle = colors.midHill;
      for (let x = 0; x < 640; x += 4) {
        const h = Math.round(32 + Math.sin(x * 0.03) * 14 + Math.cos(x * 0.06) * 6);
        ctx.fillRect(x, 120 - h, 4, h);
      }
      ctx.fillStyle = colors.accent;
      for (let x = 24; x < 640; x += 96) {
        ctx.fillRect(x, 76, 18, 8);
        ctx.fillRect(x + 4, 70, 10, 6);
      }
      tex.refresh();
    }
  }
}

function createTileTextures(scene: Phaser.Scene): void {
  const tileConfigs: Array<{ key: string; top: string; body: string; detail: string }> = [
    { key: 'tile-sydney', top: '#facc15', body: '#d97706', detail: '#fef08a' },
    { key: 'tile-brisbane', top: '#22c55e', body: '#92400e', detail: '#a855f7' },
    { key: 'tile-melbourne', top: '#64748b', body: '#334155', detail: '#f97316' },
    { key: 'tile-fnq', top: '#16a34a', body: '#713f12', detail: '#38bdf8' },
    { key: 'tile-uluru', top: '#ea580c', body: '#9a3412', detail: '#fdba74' },
    { key: 'tile-tasmania', top: '#38bdf8', body: '#475569', detail: '#e2e8f0' },
    { key: 'tile-custom', top: '#22c55e', body: '#92400e', detail: '#facc15' },
    { key: 'tile-moving', top: '#facc15', body: '#15803d', detail: '#fef08a' },
    { key: 'tile-crumble', top: '#d6b98c', body: '#78350f', detail: '#451a03' },
  ];

  for (const cfg of tileConfigs) {
    if (scene.textures.exists(cfg.key)) continue;
    const tex = scene.textures.createCanvas(cfg.key, 32, 32);
    if (!tex) continue;
    const ctx = tex.getContext();
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = cfg.body;
    ctx.fillRect(0, 0, 32, 32);
    ctx.fillStyle = cfg.top;
    ctx.fillRect(0, 0, 32, 7);
    ctx.fillStyle = '#14121d';
    ctx.fillRect(0, 0, 32, 2);
    ctx.fillRect(0, 7, 32, 1);
    ctx.fillStyle = cfg.detail;
    ctx.fillRect(4, 12, 6, 4);
    ctx.fillRect(18, 20, 8, 4);
    ctx.fillRect(24, 10, 4, 3);
    tex.refresh();
  }

  // Water tile
  if (!scene.textures.exists('tile-water')) {
    const tex = scene.textures.createCanvas('tile-water', 32, 24);
    if (tex) {
      const ctx = tex.getContext();
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(0, 4, 32, 20);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(0, 2, 16, 4);
      ctx.fillRect(16, 4, 16, 4);
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(4, 2, 8, 2);
      ctx.fillRect(20, 4, 8, 2);
      tex.refresh();
    }
  }

  // 4x4 white particle pixel
  if (!scene.textures.exists('fx-pixel')) {
    const tex = scene.textures.createCanvas('fx-pixel', 4, 4);
    if (tex) {
      const ctx = tex.getContext();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 4, 4);
      tex.refresh();
    }
  }
}

export function buildAllGameTextures(scene: Phaser.Scene): void {
  for (const [key, spec] of Object.entries(PIXEL_SPECS)) {
    renderPixelSpec(scene, key, spec);
  }

  createTileTextures(scene);

  const biomePalettes: Record<
    BiomeId,
    { skyTop: string; skyBottom: string; farHill: string; midHill: string; accent: string }
  > = {
    sydney: {
      skyTop: '#0284c7',
      skyBottom: '#7dd3fc',
      farHill: '#1d4ed8',
      midHill: '#15803d',
      accent: '#facc15',
    },
    brisbane: {
      skyTop: '#0ea5e9',
      skyBottom: '#bae6fd',
      farHill: '#4f46e5',
      midHill: '#16a34a',
      accent: '#a855f7',
    },
    melbourne: {
      skyTop: '#334155',
      skyBottom: '#94a3b8',
      farHill: '#475569',
      midHill: '#1e293b',
      accent: '#f59e0b',
    },
    fnq: {
      skyTop: '#0369a1',
      skyBottom: '#5eead4',
      farHill: '#115e59',
      midHill: '#15803d',
      accent: '#facc15',
    },
    uluru: {
      skyTop: '#7c2d12',
      skyBottom: '#fb923c',
      farHill: '#9a3412',
      midHill: '#c2410c',
      accent: '#fde047',
    },
    tasmania: {
      skyTop: '#1e1b4b',
      skyBottom: '#6366f1',
      farHill: '#312e81',
      midHill: '#1e293b',
      accent: '#38bdf8',
    },
    custom: {
      skyTop: '#1d4ed8',
      skyBottom: '#fde68a',
      farHill: '#1e40af',
      midHill: '#15803d',
      accent: '#f97316',
    },
  };

  for (const [biome, palette] of Object.entries(biomePalettes) as Array<
    [BiomeId, (typeof biomePalettes)[BiomeId]]
  >) {
    createBiomeBackdrop(scene, biome, palette);
  }

  registerAllAnimations(scene);
}

function createTwoFrameAnim(
  scene: Phaser.Scene,
  key: string,
  frame0: string,
  frame1: string,
  frameRate = 7,
): void {
  if (scene.anims.exists(key)) return;
  scene.anims.create({
    key,
    frames: [{ key: frame0 }, { key: frame1 }],
    frameRate,
    repeat: -1,
  });
}

function registerAllAnimations(scene: Phaser.Scene): void {
  // Heroes
  for (const hero of ['jacko', 'matilda']) {
    createTwoFrameAnim(scene, `anim-hero-${hero}-run`, `hero-${hero}-run-0`, `hero-${hero}-run-1`, 10);
  }

  // Buddies
  for (const buddy of ['hopo', 'bazza', 'macca', 'crikey-steve', 'bushie-trev', 'wedge']) {
    createTwoFrameAnim(scene, `anim-buddy-${buddy}`, `buddy-${buddy}-0`, `buddy-${buddy}-1`, 6);
  }

  // Enemies
  const enemies = [
    'bin-chicken',
    'magpie',
    'bluebottle',
    'cane-toad',
    'brush-turkey',
    'possum',
    'coffee-cart',
    'seagull',
    'posh-pigeon',
    'saltie',
    'cassowary',
    'box-stinger',
    'boxing-roo',
    'drop-bear',
    'redback',
    'tassie-devil',
    'tiger-snake',
  ];
  for (const enemy of enemies) {
    createTwoFrameAnim(scene, `anim-enemy-${enemy}`, `enemy-${enemy}-0`, `enemy-${enemy}-1`, 6);
  }

  // Bosses
  for (const boss of ['swoopzilla', 'big-bruce', 'mega-tram', 'chomper', 'bazza-claw', 'bunyip']) {
    createTwoFrameAnim(scene, `anim-boss-${boss}`, `boss-${boss}-0`, `boss-${boss}-1`, 5);
  }

  // Items & Story
  createTwoFrameAnim(scene, 'anim-digger', 'digger-kelpie-0', 'digger-kelpie-1', 6);
  createTwoFrameAnim(scene, 'anim-coin', 'coin-dollarydoo-0', 'coin-dollarydoo-1', 6);
  createTwoFrameAnim(scene, 'anim-boomerang', 'boomerang-0', 'boomerang-1', 14);
  createTwoFrameAnim(scene, 'anim-boomerang-steel', 'boomerang-steel-0', 'boomerang-steel-1', 16);
}
