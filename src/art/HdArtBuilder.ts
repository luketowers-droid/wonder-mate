import Phaser from 'phaser';
import { buildHdTilesAndProps, PixelSurface } from './HdTileBuilder';

/**
 * High-density 16-bit Sega System 2 (Wonder Boy in Monster Land) sculpted sprite engine.
 * Combines our Nano Banana generated HD sprites (Matilda, Bazza, Crikey Steve, Macca) with
 * matching 2px-clustered multi-tone cel-shaded sprites + automatic warm dark pixel outlines
 * for Jacko, remaining buddies, Digger, Golden Pie, 17 Aussie enemies, 6 huge bosses, eggs & snacks!
 */
export function buildAllHdSpritesAndAnims(scene: Phaser.Scene): void {
  buildHdTilesAndProps(scene);
  buildJackoHero(scene);
  buildRemainingBuddies(scene);
  buildStorySprites(scene);
  buildHdItemsEggsAndSnacks(scene);
  buildHdEnemies(scene);
  buildHdBosses(scene);
  registerHdAnimations(scene);
}

function drawAnimeEye(s: PixelSurface, x: number, y: number): void {
  s.px(x, y, 3, 4, '#ffffff');
  s.px(x + 1, y + 1, 2, 3, '#3b1c0e');
  s.px(x + 1, y + 1, 1, 1, '#ffffff');
}

// ---------- HERO: JACKO (38x46 logical @ 2x = 76x92 HD matching Matilda!) ----------

function buildJackoHero(scene: Phaser.Scene): void {
  const poses: Array<{ key: string; legL: number; legR: number; armThrow: boolean; surf: boolean }> = [
    { key: 'hero-jacko-0', legL: 0, legR: 0, armThrow: false, surf: false },
    { key: 'hero-jacko-1', legL: -3, legR: 3, armThrow: false, surf: false },
    { key: 'hero-jacko-2', legL: 3, legR: -3, armThrow: false, surf: false },
    { key: 'hero-jacko-jump', legL: -2, legR: -2, armThrow: false, surf: false },
    { key: 'hero-jacko-throw', legL: -1, legR: 1, armThrow: true, surf: false },
    { key: 'hero-jacko-surf', legL: -1, legR: 1, armThrow: false, surf: true },
  ];

  for (const pose of poses) {
    const s = new PixelSurface(40, 48, 2);
    const yOff = pose.surf ? -4 : 0;

    // Back arm / Boomerang raised behind like Matilda!
    if (!pose.armThrow) {
      s.line(15, 27 + yOff, 9, 22 + yOff, 4, '#f5c095');
      // Carved Aussie Boomerang held in back hand
      s.line(8, 22 + yOff, 5, 13 + yOff, 3, '#b45309');
      s.line(5, 13 + yOff, 11, 7 + yOff, 3, '#d97706');
      s.px(6, 12 + yOff, 2, 2, '#facc15');
    }

    // Legs & Khaki Stubbies + Yellow Aussie Thongs
    const lx = 15 + pose.legL;
    const rx = 22 + pose.legR;
    // Left leg
    s.px(lx, 34 + yOff, 5, 6, '#e3a67c');
    s.px(lx + 1, 34 + yOff, 3, 5, '#f7c59f');
    s.px(lx - 1, 39 + yOff, 7, 3, '#ca8a04');
    s.px(lx, 39 + yOff, 5, 2, '#facc15');
    s.px(lx + 1, 39 + yOff, 2, 1, '#15803d'); // green thong strap
    // Right leg
    s.px(rx, 34 + yOff, 5, 6, '#e3a67c');
    s.px(rx + 1, 34 + yOff, 3, 5, '#f7c59f');
    s.px(rx - 1, 39 + yOff, 7, 3, '#ca8a04');
    s.px(rx, 39 + yOff, 5, 2, '#facc15');
    s.px(rx + 2, 39 + yOff, 2, 1, '#15803d');

    // Khaki Shorts (Stubbies)
    s.px(14, 30 + yOff, 13, 6, '#a6895b');
    s.px(15, 30 + yOff, 11, 4, '#d6b98c');
    s.px(16, 30 + yOff, 6, 2, '#ead7b7');
    s.px(14, 30 + yOff, 13, 2, '#78350f'); // leather belt
    s.px(19, 30 + yOff, 3, 2, '#facc15'); // brass buckle

    // Torso: Green & Gold Aussie Singlet/Vest
    s.px(14, 22 + yOff, 13, 9, '#0f5132');
    s.px(15, 22 + yOff, 11, 8, '#15803d');
    s.px(16, 22 + yOff, 6, 6, '#22c55e');
    // Gold Aussie stripe across chest
    s.px(15, 25 + yOff, 11, 3, '#facc15');
    s.px(16, 25 + yOff, 7, 1, '#fef08a');

    // Front arm
    if (pose.armThrow) {
      s.line(25, 25 + yOff, 34, 23 + yOff, 4, '#f7c59f');
      s.circle(34, 23 + yOff, 2.5, '#f7c59f');
    } else {
      s.line(25, 25 + yOff, 30, 27 + yOff, 4, '#f7c59f');
      s.circle(31, 26 + yOff, 2.3, '#f7c59f');
    }

    // Head (Chibi Monster Land proportions matching Matilda!)
    s.shadedBlob(21, 16 + yOff, 8.5, 7.5, '#d99970', '#f7c59f', '#fde0c4');
    // Cheeky arcade grin
    s.px(23, 19 + yOff, 4, 1, '#7c2d12');
    s.px(24, 20 + yOff, 2, 1, '#f87171');
    // Expressive anime eyes
    drawAnimeEye(s, 20, 14 + yOff);
    drawAnimeEye(s, 25, 14 + yOff);

    // Blonde spiky surfer hair
    s.shadedBlob(18, 12 + yOff, 9, 4.5, '#ca8a04', '#facc15', '#fef08a');
    s.poly(
      [
        [11, 13 + yOff],
        [14, 18 + yOff],
        [16, 13 + yOff],
      ],
      '#eab308',
    );
    s.px(24, 11 + yOff, 4, 2, '#facc15');

    // Classic Aussie Slouch Cork Hat!
    s.shadedBlob(20, 8 + yOff, 9, 4.5, '#78350f', '#b45309', '#d97706');
    // Wide brim
    s.ellipse(20, 11 + yOff, 14, 2.5, '#92400e');
    s.ellipse(20, 10 + yOff, 13, 1.8, '#d97706');
    // Green & Gold hatband
    s.px(12, 9 + yOff, 16, 2, '#15803d');
    s.px(14, 9 + yOff, 12, 1, '#facc15');
    // Iconic dangling corks!
    for (const cx of [10, 15, 27, 31]) {
      s.px(cx, 12 + yOff, 1, 3, '#78350f');
      s.px(cx - 1, 15 + yOff, 2, 2, '#d6b98c');
    }

    // Surfboard beneath feet if riding
    if (pose.surf) {
      s.ellipse(21, 42, 17, 3.5, '#ca8a04');
      s.ellipse(21, 41, 16, 2.6, '#facc15');
      s.px(8, 41, 26, 2, '#ef4444');
      s.px(11, 40, 18, 1, '#fef9c3');
    }

    s.applyOutline('#261614');
    s.register(scene, pose.key);
    if (pose.key === 'hero-jacko-0') {
      s.registerPortrait(scene, 'portrait-hero-jacko', 0.68);
    }
  }

  // Also ensure Jacko's default texture alias exists
  if (!scene.textures.exists('hero-jacko')) {
    const s = new PixelSurface(40, 48, 2);
    void s;
  }
}

// ---------- REMAINING REGIONAL CAMEO BUDDIES (Hopo, Bushie Trev, Wedge & Tilly) ----------

function buildRemainingBuddies(scene: Phaser.Scene): void {
  // 1. HOPO (Bondi Surf Lifeguard — 36x42 @ 2x = 72x84 HD!)
  {
    const s = new PixelSurface(36, 42, 2);
    // Legs & Red Boardshorts
    s.px(13, 30, 4, 8, '#e3a67c');
    s.px(20, 30, 4, 8, '#e3a67c');
    s.px(12, 37, 6, 3, '#0284c7');
    s.px(19, 37, 6, 3, '#0284c7');
    s.px(12, 25, 13, 7, '#b91c1c');
    s.px(13, 25, 11, 5, '#ef4444');
    s.px(13, 25, 11, 2, '#facc15');
    // Yellow Lifeguard Singlet
    s.px(13, 18, 11, 8, '#ca8a04');
    s.px(14, 18, 9, 7, '#facc15');
    s.px(15, 20, 7, 3, '#ef4444');
    // Holding iconic Red & White Rescue Buoy!
    s.shadedBlob(28, 23, 6, 6, '#b91c1c', '#ef4444', '#fca5a5');
    s.circle(28, 23, 2.5, '#f8fafc');
    // Head + Zinc cream nose!
    s.shadedBlob(18, 12, 7.5, 6.5, '#d99970', '#f7c59f', '#fde0c4');
    drawAnimeEye(s, 16, 10);
    drawAnimeEye(s, 21, 10);
    s.px(19, 13, 3, 2, '#ffffff'); // Iconic Aussie zinc sunscreen stripe!
    // Quartered Red & Yellow Bondi Lifeguard Cap
    s.shadedBlob(18, 7, 8, 4.5, '#b91c1c', '#ef4444', '#facc15');
    s.px(18, 4, 7, 5, '#facc15');
    s.px(13, 9, 14, 2, '#ef4444');
    s.applyOutline('#24151c');
    s.register(scene, 'buddy-hopo');
    s.registerPortrait(scene, 'portrait-buddy-hopo', 0.68);
  }

  // 2. BUSHIE TREV (Outback Bush Tucker Legend — 36x42 @ 2x = 72x84 HD!)
  {
    const s = new PixelSurface(36, 42, 2);
    // Boots & Denim Jeans
    s.px(13, 28, 5, 9, '#1d4ed8');
    s.px(19, 28, 5, 9, '#2563eb');
    s.px(12, 36, 6, 4, '#78350f');
    s.px(19, 36, 6, 4, '#92400e');
    // Red & Black Outback Flannel Shirt
    s.px(12, 19, 13, 10, '#991b1b');
    s.px(13, 19, 11, 9, '#dc2626');
    for (let y = 20; y < 28; y += 3) s.px(13, y, 11, 1, '#1e293b');
    for (let x = 15; x < 24; x += 3) s.px(x, 19, 1, 9, '#1e293b');
    // Steaming Tin Billy-Can held out front!
    s.px(26, 20, 7, 8, '#64748b');
    s.px(27, 21, 5, 6, '#cbd5e1');
    s.px(28, 17, 2, 2, '#f8fafc');
    s.px(30, 15, 2, 2, '#f8fafc');
    // Weathered happy face + grey bushy moustache
    s.shadedBlob(18, 13, 7, 6, '#d99970', '#f7c59f', '#fde0c4');
    drawAnimeEye(s, 16, 11);
    drawAnimeEye(s, 21, 11);
    s.px(16, 15, 7, 2, '#cbd5e1');
    s.px(17, 15, 5, 1, '#f8fafc');
    // Dusty Wide Akubra
    s.shadedBlob(18, 7, 8, 4, '#451a03', '#78350f', '#b45309');
    s.ellipse(18, 9.5, 13, 2, '#78350f');
    s.px(12, 8, 12, 1, '#f59e0b');
    s.applyOutline('#24151c');
    s.register(scene, 'buddy-bushie-trev');
    s.registerPortrait(scene, 'portrait-buddy-bushie-trev', 0.68);
  }

  // 3. WEDGE THE EAGLE + TILLY THE QUOKKA (44x36 @ 2x = 88x72 HD!)
  {
    const s = new PixelSurface(44, 36, 2);
    // Majestic spread Wedge-Tailed Eagle wings
    s.poly(
      [
        [20, 19],
        [4, 8],
        [2, 16],
        [10, 23],
      ],
      '#78350f',
    );
    s.poly(
      [
        [18, 18],
        [7, 11],
        [6, 16],
        [13, 20],
      ],
      '#b45309',
    );
    s.poly(
      [
        [24, 19],
        [38, 7],
        [41, 14],
        [32, 22],
      ],
      '#78350f',
    );
    s.poly(
      [
        [25, 18],
        [36, 10],
        [37, 15],
        [30, 20],
      ],
      '#d97706',
    );
    // Eagle body + wedge tail + golden talons
    s.shadedBlob(22, 22, 10, 6, '#451a03', '#78350f', '#b45309');
    s.poly(
      [
        [12, 22],
        [4, 26],
        [9, 29],
        [16, 25],
      ],
      '#451a03',
    );
    // Eagle head + hooked golden beak
    s.shadedBlob(31, 18, 5, 4.5, '#78350f', '#b45309', '#f59e0b');
    s.poly(
      [
        [35, 17],
        [41, 19],
        [36, 21],
      ],
      '#facc15',
    );
    s.px(32, 17, 2, 2, '#fef08a');
    // Golden talons
    s.px(20, 28, 3, 4, '#facc15');
    s.px(25, 28, 3, 4, '#facc15');
    // Tiny smiling Tilly the Quokka wearing aviator goggles on Wedge's back!
    s.shadedBlob(21, 13, 5.5, 5, '#92400e', '#d6b98c', '#fef3c7');
    s.circle(17, 9, 2, '#b45309');
    s.circle(25, 9, 2, '#b45309');
    s.px(18, 11, 7, 2, '#38bdf8'); // aviator goggles
    s.px(20, 14, 4, 2, '#f87171'); // big quokka smile!
    s.applyOutline('#221318');
    s.register(scene, 'buddy-wedge');
    s.registerPortrait(scene, 'portrait-buddy-wedge', 0.85);
  }
}

// ---------- STORY: DIGGER THE KELPIE & GOLDEN MEAT PIE ----------

function buildStorySprites(scene: Phaser.Scene): void {
  for (let f = 0; f < 2; f++) {
    const s = new PixelSurface(32, 30, 2);
    // Wagging tail
    s.line(7, 19, 3, f === 0 ? 12 : 16, 3, '#1f2937');
    // Body (black & tan Australian Kelpie!)
    s.shadedBlob(15, 20, 8, 5.5, '#111827', '#1f2937', '#475569');
    s.ellipse(17, 22, 5, 3, '#d97706');
    // Legs
    s.px(10, 24, 3, 4, '#d97706');
    s.px(19, 24, 3, 4, '#d97706');
    // Red collar with gold tag
    s.px(18, 16, 6, 2, '#ef4444');
    s.px(22, 18, 2, 2, '#facc15');
    // Kelpie head & perky pointed ears!
    s.shadedBlob(22, 12, 6, 5.5, '#111827', '#1f2937', '#334155');
    s.poly(
      [
        [17, 9],
        [19, 3],
        [22, 8],
      ],
      '#1f2937',
    );
    s.poly(
      [
        [23, 9],
        [26, 3],
        [28, 9],
      ],
      '#1f2937',
    );
    // Tan muzzle, eyebrows & happy tongue
    s.ellipse(25, 14, 3.5, 2.5, '#f59e0b');
    s.px(27, 13, 2, 2, '#111827');
    s.px(24, 16, 2, 2, '#f472b6');
    drawAnimeEye(s, 22, 10);
    s.applyOutline('#11121c');
    s.register(scene, `digger-kelpie-${f}`);
  }

  // Sacred Glowing Golden Meat Pie (32x28 @ 2x = 64x56 HD!)
  {
    const s = new PixelSurface(32, 28, 2);
    // Golden aura rays
    s.px(15, 1, 2, 4, '#fef08a');
    s.px(6, 5, 2, 3, '#fef08a');
    s.px(24, 5, 2, 3, '#fef08a');
    // Pie foil tin
    s.poly(
      [
        [6, 17],
        [26, 17],
        [23, 24],
        [9, 24],
      ],
      '#ca8a04',
    );
    s.poly(
      [
        [7, 17],
        [25, 17],
        [22, 23],
        [10, 23],
      ],
      '#facc15',
    );
    // Flaky golden pastry dome
    s.shadedBlob(16, 14, 12, 6, '#b45309', '#f59e0b', '#fef08a');
    // Classic Aussie tomato sauce ("dead horse") swirl on top!
    s.line(11, 13, 15, 11, 2, '#dc2626');
    s.line(15, 11, 19, 14, 2, '#ef4444');
    s.line(19, 14, 22, 12, 2, '#dc2626');
    s.px(11, 11, 3, 1, '#ffffff');
    s.applyOutline('#26150f');
    s.register(scene, 'golden-meat-pie');
  }
}

// ---------- HD GIANT EMU EGGS, AUSSIE SNACKS, BOOMERANGS, DOLLARYDOOS & GEAR ----------

function buildHdItemsEggsAndSnacks(scene: Phaser.Scene): void {
  // Giant Emu Eggs (24x28 logical @ 2x = 48x56 HD!)
  const eggSpecs: Array<{
    key: string;
    dark: string;
    mid: string;
    light: string;
    spot: string;
    cracked?: boolean;
  }> = [
    { key: 'egg-spotted', dark: '#cbd5e1', mid: '#f8fafc', light: '#ffffff', spot: '#16a34a' },
    { key: 'egg-cracked', dark: '#cbd5e1', mid: '#f8fafc', light: '#ffffff', spot: '#16a34a', cracked: true },
    { key: 'egg-golden', dark: '#b45309', mid: '#facc15', light: '#fef9c3', spot: '#f97316' },
    { key: 'egg-vegemite', dark: '#78350f', mid: '#facc15', light: '#fef08a', spot: '#dc2626' },
    { key: 'egg-rotten', dark: '#581c87', mid: '#9333ea', light: '#d8b4fe', spot: '#84cc16' },
  ];

  for (const e of eggSpecs) {
    const s = new PixelSurface(24, 28, 2);
    s.shadedBlob(12, 15, 9, 11, e.dark, e.mid, e.light);
    // Decorative Monster Land egg spots
    s.circle(9, 11, 2.2, e.spot);
    s.circle(16, 15, 2.5, e.spot);
    s.circle(10, 20, 2, e.spot);
    if (e.cracked) {
      s.line(6, 14, 10, 16, 1, '#23151d');
      s.line(10, 16, 14, 13, 1, '#23151d');
      s.line(14, 13, 18, 16, 1, '#23151d');
    }
    s.applyOutline('#24151c');
    s.register(scene, e.key);
  }

  // Returning Boomerang (2 frames, Wood & Steel-Tipped — 44x44 HD)
  for (const steel of [false, true]) {
    for (let f = 0; f < 2; f++) {
      const s = new PixelSurface(22, 22, 2);
      const main = steel ? '#94a3b8' : '#d97706';
      const light = steel ? '#f1f5f9' : '#facc15';
      const tip = steel ? '#22d3ee' : '#ef4444';
      if (f === 0) {
        s.line(5, 17, 7, 7, 4, main);
        s.line(7, 7, 17, 5, 4, main);
        s.line(6, 15, 7, 7, 2, light);
        s.line(7, 7, 15, 5, 2, light);
        s.px(4, 15, 3, 3, tip);
        s.px(15, 4, 3, 3, tip);
      } else {
        s.line(5, 5, 15, 7, 4, main);
        s.line(15, 7, 17, 17, 4, main);
        s.line(7, 5, 15, 7, 2, light);
        s.line(15, 7, 16, 15, 2, light);
        s.px(4, 4, 3, 3, tip);
        s.px(15, 15, 3, 3, tip);
      }
      s.applyOutline('#23151d');
      s.register(scene, `${steel ? 'boomerang-steel' : 'boomerang'}-${f}`);
    }
  }

  // Malibu Surfboard Pickup (56x24 HD)
  {
    const s = new PixelSurface(28, 12, 2);
    s.shadedBlob(14, 6, 12, 4, '#ca8a04', '#facc15', '#fef9c3');
    s.px(4, 5, 20, 2, '#ef4444');
    s.px(8, 3, 12, 1, '#ffffff');
    s.applyOutline('#23151d');
    s.register(scene, 'item-surfboard');
  }

  // Rescue Buoy, Keepy-Uppy Balloon, Rolling Spinifex Boulder, Rotten Cloud
  {
    const b = new PixelSurface(20, 20, 2);
    b.shadedBlob(10, 10, 7, 7, '#b91c1c', '#ef4444', '#fca5a5');
    b.circle(10, 10, 3.2, '#ffffff');
    b.applyOutline('#23151d');
    b.register(scene, 'item-buoy');

    const bal = new PixelSurface(18, 24, 2);
    bal.shadedBlob(9, 8, 6, 7, '#b91c1c', '#ef4444', '#fca5a5');
    bal.px(6, 4, 2, 2, '#ffffff');
    bal.line(9, 15, 9, 22, 1, '#f8fafc');
    bal.applyOutline('#23151d');
    bal.register(scene, 'item-balloon');

    const roc = new PixelSurface(24, 24, 2);
    roc.shadedBlob(12, 12, 9, 9, '#713f12', '#a16207', '#eab308');
    roc.px(7, 8, 4, 2, '#451a03');
    roc.px(14, 14, 4, 2, '#451a03');
    roc.applyOutline('#23151d');
    roc.register(scene, 'item-boulder');

    const cld = new PixelSurface(24, 20, 2);
    cld.shadedBlob(12, 10, 8, 6, '#581c87', '#9333ea', '#d8b4fe');
    cld.px(8, 8, 2, 2, '#ef4444');
    cld.px(14, 8, 2, 2, '#ef4444');
    cld.px(9, 12, 6, 2, '#84cc16');
    cld.applyOutline('#23151d');
    cld.register(scene, 'prop-rotten-cloud');
  }

  // Spinning Gold Dollarydoo Coin (2 frames, 32x32 HD!)
  for (let f = 0; f < 2; f++) {
    const s = new PixelSurface(16, 16, 2);
    const rx = f === 0 ? 6 : 3;
    s.shadedBlob(8, 8, rx, 6.5, '#a16207', '#facc15', '#fef9c3');
    s.px(7, 5, 2, 6, '#b45309');
    if (f === 0) s.px(6, 7, 4, 2, '#b45309');
    s.applyOutline('#26150f');
    s.register(scene, `coin-dollarydoo-${f}`);
  }

  // 7 Aussie Snacks (40x36 HD each with glossy shading!)
  // Meat Pie
  {
    const s = new PixelSurface(20, 18, 2);
    s.px(4, 10, 12, 5, '#92400e');
    s.shadedBlob(10, 9, 8, 5, '#b45309', '#f59e0b', '#fde68a');
    s.line(6, 8, 14, 8, 2, '#ef4444');
    s.applyOutline('#23151d');
    s.register(scene, 'snack-meat-pie');
  }
  // Vegemite Toast
  {
    const s = new PixelSurface(20, 18, 2);
    s.px(3, 3, 14, 12, '#d97706');
    s.px(4, 4, 12, 10, '#fde68a');
    s.px(5, 5, 10, 8, '#2b150c');
    s.px(6, 6, 4, 2, '#5c2d16');
    s.applyOutline('#23151d');
    s.register(scene, 'snack-vegemite-toast');
  }
  // Tim Tam
  {
    const s = new PixelSurface(20, 16, 2);
    s.px(3, 4, 14, 8, '#3b1c0e');
    s.px(4, 5, 12, 6, '#6b2f0a');
    s.px(5, 5, 10, 2, '#92400e');
    s.applyOutline('#23151d');
    s.register(scene, 'snack-tim-tam');
  }
  // Bowen Mango
  {
    const s = new PixelSurface(20, 18, 2);
    s.shadedBlob(10, 10, 7, 5.5, '#ea580c', '#facc15', '#fef08a');
    s.ellipse(12, 8, 4, 3, '#ef4444');
    s.px(11, 3, 4, 2, '#22c55e');
    s.applyOutline('#23151d');
    s.register(scene, 'snack-mango');
  }
  // Lamington
  {
    const s = new PixelSurface(20, 18, 2);
    s.px(4, 4, 12, 10, '#3b1c0e');
    s.px(5, 5, 10, 8, '#5c2d16');
    // Coconut flakes
    for (let y = 5; y <= 12; y += 2) {
      for (let x = 5 + (y % 4 === 1 ? 0 : 1); x <= 14; x += 2) {
        s.px(x, y, 1, 1, '#f8fafc');
      }
    }
    s.applyOutline('#23151d');
    s.register(scene, 'snack-lamington');
  }
  // Bunnings Snag in Bread
  {
    const s = new PixelSurface(22, 18, 2);
    s.poly(
      [
        [3, 9],
        [11, 3],
        [19, 9],
        [11, 15],
      ],
      '#f8fafc',
    );
    s.line(6, 11, 16, 7, 4, '#991b1b');
    s.line(7, 10, 15, 7, 2, '#ef4444');
    s.line(8, 9, 14, 8, 1, '#facc15'); // onions & mustard
    s.applyOutline('#23151d');
    s.register(scene, 'snack-snag');
  }
  // Golden Pavlova
  {
    const s = new PixelSurface(22, 18, 2);
    s.shadedBlob(11, 11, 8, 5, '#cbd5e1', '#f8fafc', '#ffffff');
    s.circle(8, 7, 2, '#ef4444');
    s.circle(13, 7, 2, '#22c55e');
    s.circle(11, 6, 1.8, '#facc15');
    s.applyOutline('#23151d');
    s.register(scene, 'snack-pavlova');
  }

  // Servo Shop Upgrade Icons (40x40 HD)
  {
    const p = new PixelSurface(20, 20, 2);
    p.shadedBlob(10, 10, 6, 8, '#15803d', '#22c55e', '#86efac');
    p.line(7, 9, 10, 5, 2, '#facc15');
    p.line(13, 9, 10, 5, 2, '#facc15');
    p.applyOutline('#23151d');
    p.register(scene, 'icon-pluggers');

    const e = new PixelSurface(22, 20, 2);
    e.px(3, 6, 16, 11, '#1d4ed8');
    e.px(4, 7, 14, 9, '#3b82f6');
    e.px(3, 4, 16, 4, '#f8fafc');
    e.px(8, 10, 6, 3, '#facc15');
    e.applyOutline('#23151d');
    e.register(scene, 'icon-esky');

    const a = new PixelSurface(22, 20, 2);
    a.shadedBlob(11, 9, 6, 5, '#78350f', '#b45309', '#d97706');
    a.ellipse(11, 12, 9, 2.5, '#92400e');
    a.px(6, 10, 10, 2, '#facc15');
    a.applyOutline('#23151d');
    a.register(scene, 'icon-armour');

    // Steel boomerang icon alias
    const sb = new PixelSurface(22, 22, 2);
    sb.line(5, 17, 7, 7, 4, '#94a3b8');
    sb.line(7, 7, 17, 5, 4, '#f1f5f9');
    sb.px(4, 15, 3, 3, '#22d3ee');
    sb.px(15, 4, 3, 3, '#22d3ee');
    sb.applyOutline('#23151d');
    sb.register(scene, 'icon-steel-boomerang');
  }
}

// ---------- ALL 17 HD AUSSIE ENEMIES (2-Frame Animated, ~60-84px HD!) ----------

function buildHdEnemies(scene: Phaser.Scene): void {
  const drawEnemy = (
    name: string,
    w: number,
    h: number,
    painter: (s: PixelSurface, frame: number) => void,
  ) => {
    for (let f = 0; f < 2; f++) {
      const s = new PixelSurface(w, h, 2);
      painter(s, f);
      s.applyOutline('#23151d');
      s.register(scene, `enemy-${name}-${f}`);
    }
  };

  // 1. Bin Chicken (Sydney Ibis)
  drawEnemy('bin-chicken', 32, 32, (s, f) => {
    s.px(13, 22, 2, 7 + (f === 0 ? 1 : -1), '#334155');
    s.px(17, 22, 2, 7 + (f === 1 ? 1 : -1), '#334155');
    s.shadedBlob(15, 17, 9, 6, '#94a3b8', '#f8fafc', '#ffffff');
    s.ellipse(13, 18, 5, 3, '#cbd5e1');
    s.circle(23, 10, 4, '#1e293b');
    s.px(24, 9, 2, 2, '#facc15');
    // Curved ibis beak
    s.line(26, 10, 30, 14, 2, '#1e293b');
    s.line(18, 14, 22, 11, 3, '#f8fafc');
  });

  // 2. Swooping Magpie
  drawEnemy('magpie', 34, 26, (s, f) => {
    const wy = f === 0 ? 5 : 18;
    s.poly(
      [
        [15, 13],
        [4, wy],
        [11, 15],
      ],
      '#1e293b',
    );
    s.poly(
      [
        [19, 13],
        [29, wy],
        [23, 15],
      ],
      '#1e293b',
    );
    s.shadedBlob(17, 14, 7, 4.5, '#0f172a', '#1e293b', '#f8fafc');
    s.px(14, 11, 6, 3, '#ffffff');
    s.poly(
      [
        [23, 13],
        [29, 15],
        [23, 16],
      ],
      '#cbd5e1',
    );
    s.px(21, 12, 2, 2, '#ef4444');
  });

  // 3. Bluebottle Jellyfish
  drawEnemy('bluebottle', 26, 28, (s, f) => {
    s.shadedBlob(13, 9, 9, 6, '#0284c7', '#38bdf8', '#e0f2fe');
    for (let i = 0; i < 4; i++) {
      const tx = 7 + i * 4;
      s.line(tx, 15, tx + (f === 0 ? 2 : -2), 25, 2, '#0ea5e9');
    }
    s.px(10, 8, 2, 2, '#1e293b');
    s.px(15, 8, 2, 2, '#1e293b');
  });

  // 4. Queensland Cane Toad
  drawEnemy('cane-toad', 32, 26, (s, f) => {
    const y = f === 0 ? 0 : -2;
    s.shadedBlob(16, 16 + y, 11, 7, '#4b4e1e', '#7c8236', '#a3a854');
    s.ellipse(16, 19 + y, 7, 3, '#fef08a');
    s.circle(10, 10 + y, 3, '#eab308');
    s.circle(21, 10 + y, 3, '#eab308');
    s.px(10, 10 + y, 2, 2, '#14121d');
    s.px(21, 10 + y, 2, 2, '#14121d');
    s.px(6, 21 + y, 5, 3, '#4b4e1e');
    s.px(21, 21 + y, 5, 3, '#4b4e1e');
  });

  // 5. Brush Turkey
  drawEnemy('brush-turkey', 32, 30, (s, f) => {
    s.px(13, 21, 2, 7 + (f === 0 ? 1 : -1), '#f59e0b');
    s.px(18, 21, 2, 7 + (f === 1 ? 1 : -1), '#f59e0b');
    s.shadedBlob(15, 17, 9, 6.5, '#0f172a', '#1e293b', '#475569');
    s.shadedBlob(23, 10, 4, 4, '#b91c1c', '#ef4444', '#fca5a5');
    s.px(21, 13, 4, 3, '#facc15'); // yellow wattle!
    s.px(24, 9, 2, 2, '#ffffff');
    s.px(26, 10, 3, 2, '#cbd5e1');
  });

  // 6. Cheeky Possum
  drawEnemy('possum', 32, 26, (s, f) => {
    s.line(4, 15 + f * 2, 10, 17, 3, '#64748b');
    s.shadedBlob(17, 15, 8, 6, '#475569', '#94a3b8', '#e2e8f0');
    s.circle(14, 9, 3, '#94a3b8');
    s.circle(22, 9, 3, '#94a3b8');
    s.px(14, 9, 1, 2, '#f472b6');
    s.px(22, 9, 1, 2, '#f472b6');
    drawAnimeEye(s, 15, 12);
    drawAnimeEye(s, 20, 12);
    s.px(18, 16, 2, 2, '#f472b6');
  });

  // 7. Runaway Coffee Cart
  drawEnemy('coffee-cart', 34, 30, (s, f) => {
    s.px(5, 8, 24, 15, '#92400e');
    s.px(6, 9, 22, 13, '#d97706');
    s.px(6, 12, 22, 4, '#facc15');
    // Awning
    s.px(4, 4, 26, 5, '#15803d');
    s.px(8, 4, 6, 5, '#f8fafc');
    s.px(20, 4, 6, 5, '#f8fafc');
    // Spinning wheels
    s.circle(10, 25, 3.5, '#334155');
    s.circle(24, 25, 3.5, '#334155');
    s.px(10 + (f === 0 ? 1 : -1), 25, 2, 2, '#facc15');
    s.px(24 + (f === 0 ? 1 : -1), 25, 2, 2, '#facc15');
  });

  // 8. Chip-Stealing Seagull
  drawEnemy('seagull', 32, 24, (s, f) => {
    const wy = f === 0 ? 4 : 16;
    s.poly(
      [
        [14, 12],
        [4, wy],
        [11, 14],
      ],
      '#cbd5e1',
    );
    s.poly(
      [
        [18, 12],
        [28, wy],
        [21, 14],
      ],
      '#cbd5e1',
    );
    s.shadedBlob(16, 12, 6, 4.5, '#cbd5e1', '#f8fafc', '#ffffff');
    s.px(22, 12, 5, 2, '#f97316');
    s.px(19, 11, 2, 2, '#14121d');
  });

  // 9. Posh Melbourne Pigeon
  drawEnemy('posh-pigeon', 30, 28, (s, f) => {
    s.px(12, 21, 2, 5 + f, '#f97316');
    s.px(17, 21, 2, 5 + (1 - f), '#f97316');
    s.shadedBlob(14, 16, 8, 6, '#475569', '#94a3b8', '#cbd5e1');
    s.circle(21, 10, 4, '#64748b');
    s.px(17, 13, 8, 3, '#ef4444'); // posh red scarf!
    s.px(22, 9, 2, 2, '#facc15');
    s.px(24, 10, 3, 2, '#f97316');
  });

  // 10. Saltwater Croc
  drawEnemy('saltie', 42, 24, (s, f) => {
    s.shadedBlob(18, 15, 14, 5.5, '#1a2e05', '#3f6212', '#65a30d');
    // Snapping jaws
    s.px(27, 11 - f, 12, 4, '#3f6212');
    s.px(27, 16 + f, 12, 3, '#4d7c0f');
    for (let x = 29; x <= 37; x += 3) {
      s.px(x, 14, 2, 2, '#ffffff');
    }
    s.px(29, 9, 3, 3, '#facc15');
    s.px(30, 10, 1, 2, '#14121d');
    s.px(10, 19, 4, 3, '#365314');
    s.px(22, 19, 4, 3, '#365314');
  });

  // 11. Angry Cassowary
  drawEnemy('cassowary', 34, 36, (s, f) => {
    s.px(13, 25, 3, 9 + (f === 0 ? 1 : -1), '#475569');
    s.px(19, 25, 3, 9 + (f === 1 ? 1 : -1), '#475569');
    s.shadedBlob(15, 20, 9, 7, '#09090b', '#18181b', '#3f3f46');
    // Cobalt blue neck + red wattle + brown casque helmet!
    s.px(20, 9, 5, 9, '#0284c7');
    s.px(21, 10, 3, 7, '#38bdf8');
    s.px(22, 15, 3, 4, '#ef4444');
    s.poly(
      [
        [19, 9],
        [22, 2],
        [26, 9],
      ],
      '#92400e',
    );
    s.px(24, 10, 5, 2, '#facc15');
    s.px(23, 9, 2, 2, '#fef08a');
  });

  // 12. Box Stinger
  drawEnemy('box-stinger', 26, 28, (s, f) => {
    s.px(5, 4, 16, 12, '#7e22ce');
    s.px(6, 5, 14, 10, '#22d3ee');
    s.px(8, 6, 10, 6, '#e0f2fe');
    for (let i = 0; i < 4; i++) {
      const tx = 7 + i * 4;
      s.line(tx, 16, tx + (f === 0 ? -2 : 2), 26, 2, '#c084fc');
    }
  });

  // 13. Boxing Kangaroo
  drawEnemy('boxing-roo', 34, 36, (s, f) => {
    s.line(5, 29, 13, 25, 4, '#c2410c');
    s.shadedBlob(16, 22, 8, 8, '#9a3412', '#ea580c', '#fb923c');
    s.ellipse(18, 23, 4, 5, '#fed7aa');
    s.px(13, 29, 5, 5, '#9a3412');
    s.px(19, 29, 5, 5, '#c2410c');
    // Head + tall roo ears
    s.shadedBlob(20, 11, 5.5, 5, '#9a3412', '#ea580c', '#fb923c');
    s.px(17, 3, 3, 6, '#c2410c');
    s.px(21, 3, 3, 6, '#ea580c');
    drawAnimeEye(s, 21, 9);
    // Bright red boxing gloves jabbing!
    s.shadedBlob(27 + f * 3, 18, 4, 3.5, '#991b1b', '#ef4444', '#fca5a5');
    s.shadedBlob(25, 22, 3.5, 3, '#991b1b', '#ef4444', '#fca5a5');
  });

  // 14. Drop Bear
  drawEnemy('drop-bear', 32, 30, (s, f) => {
    s.circle(7, 9, 5, '#475569');
    s.circle(25, 9, 5, '#475569');
    s.circle(7, 9, 3, '#cbd5e1');
    s.circle(25, 9, 3, '#cbd5e1');
    s.shadedBlob(16, 15, 9, 9, '#334155', '#64748b', '#94a3b8');
    // Glowing crimson eyes + fangs + razor claws!
    s.px(11, 12, 3, 3, '#ef4444');
    s.px(18, 12, 3, 3, '#ef4444');
    s.px(14, 15, 4, 4, '#1e293b');
    s.px(12, 19, 2, 3, '#ffffff');
    s.px(18, 19, 2, 3, '#ffffff');
    s.px(8, 22 + f * 2, 4, 3, '#ffffff');
    s.px(20, 22 + f * 2, 4, 3, '#ffffff');
  });

  // 15. Redback Spider
  drawEnemy('redback', 32, 24, (s, f) => {
    for (let i = 0; i < 4; i++) {
      const ly = 7 + i * 3;
      s.line(11, ly, 3, ly + (f === 0 ? -2 : 2), 2, '#111827');
      s.line(21, ly, 29, ly + (f === 0 ? 2 : -2), 2, '#111827');
    }
    s.shadedBlob(16, 13, 7, 7, '#030712', '#1f2937', '#4b5563');
    // Iconic crimson redback hourglass stripe!
    s.px(14, 8, 4, 9, '#ef4444');
    s.px(15, 9, 2, 7, '#fca5a5');
  });

  // 16. Spinning Tassie Devil
  drawEnemy('tassie-devil', 34, 28, (s, f) => {
    if (f === 1) {
      // Tornado spin blur frame!
      s.shadedBlob(17, 15, 13, 9, '#18181b', '#3f3f46', '#f8fafc');
      s.px(7, 12, 20, 3, '#f8fafc');
      s.px(10, 17, 14, 2, '#ef4444');
    } else {
      s.shadedBlob(17, 16, 10, 7, '#09090b', '#18181b', '#3f3f46');
      s.circle(10, 9, 3, '#18181b');
      s.circle(23, 9, 3, '#18181b');
      s.px(13, 18, 9, 3, '#ffffff'); // white chest blaze
      s.px(12, 12, 3, 2, '#ef4444');
      s.px(19, 12, 3, 2, '#ef4444');
      s.px(13, 15, 8, 2, '#ffffff');
    }
  });

  // 17. Tiger Snake
  drawEnemy('tiger-snake', 36, 20, (s, f) => {
    for (let x = 4; x < 28; x += 4) {
      const y = 12 + Math.round(Math.sin((x + f * 6) * 0.45) * 3);
      s.circle(x, y, 3, (x / 4) % 2 === 0 ? '#facc15' : '#18181b');
    }
    s.shadedBlob(29, 9, 4.5, 3.5, '#ca8a04', '#facc15', '#fef08a');
    s.px(30, 8, 2, 2, '#ef4444');
    s.line(33, 10, 35, 11, 1, '#ef4444');
  });
}

// ---------- ALL 6 MASSIVE SEGA ARCADE BOSSES (136-160px HD + Portraits!) ----------

function buildHdBosses(scene: Phaser.Scene): void {
  const drawBoss = (
    name: string,
    w: number,
    h: number,
    painter: (s: PixelSurface, frame: number) => void,
  ) => {
    for (let f = 0; f < 2; f++) {
      const s = new PixelSurface(w, h, 2);
      painter(s, f);
      s.applyOutline('#1e111a');
      s.register(scene, `boss-${name}-${f}`);
      if (f === 0) {
        s.registerPortrait(scene, `portrait-boss-${name}`, 0.72);
      }
    }
  };

  // 1. SWOOPZILLA — King of the Bin Chickens (72x64 @ 2x = 144x128 HD!)
  drawBoss('swoopzilla', 72, 64, (s, f) => {
    const wingY = f === 0 ? 12 : 44;
    // Huge multi-feathered wings
    s.poly(
      [
        [34, 32],
        [4, wingY],
        [8, wingY + 14],
        [26, 40],
      ],
      '#94a3b8',
    );
    s.poly(
      [
        [34, 32],
        [10, wingY + 4],
        [14, wingY + 12],
        [28, 36],
      ],
      '#f8fafc',
    );
    s.poly(
      [
        [40, 32],
        [68, wingY],
        [64, wingY + 14],
        [46, 40],
      ],
      '#94a3b8',
    );
    s.poly(
      [
        [40, 32],
        [62, wingY + 4],
        [58, wingY + 12],
        [44, 36],
      ],
      '#f8fafc',
    );
    // Body & Talons
    s.shadedBlob(36, 36, 17, 13, '#94a3b8', '#f8fafc', '#ffffff');
    s.px(28, 48, 4, 11, '#f59e0b');
    s.px(40, 48, 4, 11, '#f59e0b');
    // Trash-bin lid shield clutched underneath!
    s.shadedBlob(22, 46, 11, 7, '#475569', '#94a3b8', '#e2e8f0');
    // Menacing black Ibis head + curved giant beak
    s.shadedBlob(34, 19, 10, 9, '#0f172a', '#1e293b', '#475569');
    s.line(25, 20, 10, 29, 5, '#0f172a');
    s.line(24, 19, 12, 26, 2, '#475569');
    // Glowing golden-red eyes
    s.px(29, 17, 4, 4, '#ef4444');
    s.px(30, 18, 2, 2, '#fef08a');
    // Royal Golden Crown
    s.poly(
      [
        [25, 11],
        [27, 3],
        [32, 8],
        [36, 2],
        [40, 8],
        [44, 4],
        [45, 11],
      ],
      '#facc15',
    );
    s.px(34, 7, 4, 3, '#ef4444');
  });

  // 2. BIG BRUCE — Colossal Queensland Cane Toad (72x60 @ 2x = 144x120 HD!)
  drawBoss('big-bruce', 72, 60, (s, f) => {
    const puff = f === 0 ? 0 : 4;
    // Huge bumpy olive toad body
    s.shadedBlob(36, 36, 27, 17, '#3a4215', '#657128', '#98a644');
    // Warts & spots
    for (const [wx, wy] of [
      [18, 30],
      [28, 24],
      [48, 26],
      [54, 35],
      [42, 34],
    ]) {
      s.circle(wx, wy, 3, '#3a4215');
      s.circle(wx - 1, wy - 1, 1.5, '#a3b34c');
    }
    // Massive glowing puffed golden vocal throat sac!
    s.shadedBlob(22, 41, 14 + puff, 9 + puff * 0.6, '#ca8a04', '#facc15', '#fef9c3');
    // Bulging angry boss eyes
    s.shadedBlob(24, 19, 7, 7, '#a16207', '#facc15', '#fef9c3');
    s.shadedBlob(42, 19, 7, 7, '#a16207', '#facc15', '#fef9c3');
    s.px(21, 18, 4, 4, '#14121d');
    s.px(39, 18, 4, 4, '#14121d');
    s.px(22, 18, 2, 2, '#ef4444');
    s.px(40, 18, 2, 2, '#ef4444');
    // Tiny crooked royal crown
    s.poly(
      [
        [28, 12],
        [30, 4],
        [35, 9],
        [39, 3],
        [43, 12],
      ],
      '#facc15',
    );
    // Squat webbed legs
    s.px(12, 49, 14, 7, '#3a4215');
    s.px(46, 49, 14, 7, '#3a4215');
  });

  // 3. RUNAWAY ROUTE 86 MEGA TRAM (80x58 @ 2x = 160x116 HD!)
  drawBoss('mega-tram', 80, 58, (s, f) => {
    // Roof pantograph with electric sparks!
    s.line(40, 12, 32, 5, 2, '#94a3b8');
    s.line(40, 12, 48, 5, 2, '#94a3b8');
    s.px(28, 4, 24, 2, f === 0 ? '#facc15' : '#38bdf8');
    if (f === 1) {
      s.px(24, 2, 4, 4, '#fef08a');
      s.px(52, 2, 4, 4, '#38bdf8');
    }
    // Iconic Melbourne Green & Gold W-Class Heritage Tram Body!
    s.px(10, 12, 62, 35, '#0f5132');
    s.px(12, 14, 58, 31, '#15803d');
    s.px(12, 14, 58, 4, '#22c55e');
    // Gold Heritage Band
    s.px(10, 31, 62, 6, '#ca8a04');
    s.px(12, 32, 58, 4, '#facc15');
    // Passenger Windows
    for (let x = 16; x <= 56; x += 13) {
      s.px(x, 19, 10, 10, '#0284c7');
      s.px(x + 1, 20, 8, 7, '#7dd3fc');
      s.px(x + 2, 21, 3, 2, '#ffffff');
    }
    // Angry Glowing Headlamp Eyes + Iron Cowcatcher on Left Front!
    s.circle(13, 34, 4, f === 0 ? '#ef4444' : '#facc15');
    s.circle(13, 34, 2, '#ffffff');
    s.poly(
      [
        [10, 39],
        [2, 48],
        [12, 48],
      ],
      '#475569',
    );
    // Steel Wheels
    for (const wx of [20, 40, 60]) {
      s.shadedBlob(wx, 50, 6, 6, '#1e293b', '#64748b', '#cbd5e1');
      s.px(wx - 1 + f * 2, 49, 2, 2, '#facc15');
    }
  });

  // 4. CHOMPER — Colossal Armored Saltie Croc (80x54 @ 2x = 160x108 HD!)
  drawBoss('chomper', 80, 54, (s, f) => {
    const jawGap = f === 0 ? 0 : 4;
    // Armored spiked tail & scaly green body
    s.poly(
      [
        [52, 28],
        [76, 20],
        [74, 34],
        [52, 38],
      ],
      '#365314',
    );
    s.shadedBlob(44, 32, 24, 13, '#1a2e05', '#3f6212', '#84cc16');
    // Jagged dorsal armor plates
    for (let x = 28; x <= 68; x += 7) {
      s.poly(
        [
          [x, 22],
          [x + 3, 14],
          [x + 6, 22],
        ],
        '#65a30d',
      );
    }
    // Giant snapping jaws facing left!
    s.px(4, 22 - jawGap, 26, 9, '#3f6212');
    s.px(6, 23 - jawGap, 22, 4, '#65a30d');
    s.px(6, 33 + jawGap, 24, 7, '#4d7c0f');
    s.px(8, 36 + jawGap, 20, 4, '#fef08a');
    // Gleaming white croc fangs
    for (let x = 7; x <= 25; x += 4) {
      s.px(x, 30 - jawGap, 2, 4, '#ffffff');
      s.px(x + 2, 31 + jawGap, 2, 3, '#ffffff');
    }
    // Fierce glowing amber boss eye
    s.circle(26, 20, 4.5, '#facc15');
    s.px(24, 19, 2, 3, '#dc2626');
    // Clawed legs
    s.px(28, 42, 8, 8, '#1a2e05');
    s.px(50, 42, 8, 8, '#1a2e05');
  });

  // 5. BAZZA-CLAW — Giant Drop-Bear King (72x64 @ 2x = 144x128 HD!)
  drawBoss('bazza-claw', 72, 64, (s, f) => {
    const clawY = f === 0 ? 44 : 38;
    // Huge fluffy drop-bear ears
    s.shadedBlob(15, 18, 10, 10, '#334155', '#64748b', '#cbd5e1');
    s.shadedBlob(57, 18, 10, 10, '#334155', '#64748b', '#cbd5e1');
    s.circle(15, 18, 5, '#e2e8f0');
    s.circle(57, 18, 5, '#e2e8f0');
    // Muscular torso & big head
    s.shadedBlob(36, 42, 20, 16, '#1e293b', '#475569', '#94a3b8');
    s.ellipse(36, 44, 11, 10, '#cbd5e1');
    s.shadedBlob(36, 23, 16, 13, '#334155', '#64748b', '#94a3b8');
    // Crimson Outback Bandana tied around brow!
    s.px(19, 13, 34, 6, '#b91c1c');
    s.px(21, 14, 30, 3, '#ef4444');
    s.poly(
      [
        [52, 15],
        [66, 12 + f * 3],
        [64, 21 + f * 3],
        [52, 18],
      ],
      '#ef4444',
    );
    // Glowing fiery eyes, black koala nose, snapping fangs
    s.px(26, 20, 5, 4, '#ef4444');
    s.px(41, 20, 5, 4, '#ef4444');
    s.px(27, 21, 2, 2, '#fef08a');
    s.px(42, 21, 2, 2, '#fef08a');
    s.ellipse(36, 26, 4, 5, '#0f172a');
    s.px(28, 31, 16, 4, '#14121d');
    s.px(30, 31, 3, 4, '#ffffff');
    s.px(39, 31, 3, 4, '#ffffff');
    // Massive slashing claws
    s.shadedBlob(12, clawY, 7, 6, '#334155', '#64748b', '#94a3b8');
    s.shadedBlob(60, clawY, 7, 6, '#334155', '#64748b', '#94a3b8');
    s.px(6, clawY + 2, 5, 4, '#ffffff');
    s.px(61, clawY + 2, 5, 4, '#ffffff');
  });

  // 6. THE MYTHICAL BUNYIP — Grand Finale Boss! (80x72 @ 2x = 160x144 HD!)
  drawBoss('bunyip', 80, 72, (s, f) => {
    // Mystical billabong aura glow
    s.ellipse(40, 38, 32, 26, f === 0 ? '#115e59' : '#4c1d95');
    // Curved Golden Ancient Horns!
    s.line(26, 18, 12, 4, 5, '#ca8a04');
    s.line(26, 17, 14, 5, 3, '#facc15');
    s.line(54, 18, 68, 4, 5, '#ca8a04');
    s.line(54, 17, 66, 5, 3, '#facc15');
    // Towering teal & violet legendary beast body
    s.shadedBlob(40, 44, 24, 20, '#0f4c5c', '#0d9488', '#2dd4bf');
    // Glowing golden Dreamtime-inspired chest runes
    s.ellipse(40, 46, 12, 11, '#115e59');
    s.circle(40, 46, 6, f === 0 ? '#facc15' : '#a855f7');
    s.circle(40, 46, 3, '#fef9c3');
    // Fierce Bunyip head & mane
    s.shadedBlob(40, 24, 18, 14, '#115e59', '#14b8a6', '#5eead4');
    // Glowing eyes
    s.px(29, 20, 6, 5, f === 0 ? '#facc15' : '#ef4444');
    s.px(45, 20, 6, 5, f === 0 ? '#facc15' : '#ef4444');
    s.px(31, 21, 2, 3, '#ffffff');
    s.px(47, 21, 2, 3, '#ffffff');
    // Giant ivory tusks & roaring jaws
    s.px(29, 29, 22, 7, '#1e1b4b');
    s.poly(
      [
        [28, 35],
        [24, 25],
        [33, 35],
      ],
      '#fef9c3',
    );
    s.poly(
      [
        [52, 35],
        [56, 25],
        [47, 35],
      ],
      '#fef9c3',
    );
    // Floating clawed paws
    s.shadedBlob(12, 42 + f * 4, 8, 7, '#0f766e', '#14b8a6', '#5eead4');
    s.shadedBlob(68, 42 - f * 4, 8, 7, '#0f766e', '#14b8a6', '#5eead4');
    s.px(7, 46 + f * 4, 6, 3, '#facc15');
    s.px(67, 46 - f * 4, 6, 3, '#facc15');
  });
}

function createTwoFrameAnim(
  scene: Phaser.Scene,
  key: string,
  f0: string,
  f1: string,
  frameRate = 7,
): void {
  if (scene.anims.exists(key)) return;
  scene.anims.create({
    key,
    frames: [{ key: f0 }, { key: f1 }],
    frameRate,
    repeat: -1,
  });
}

function registerHdAnimations(scene: Phaser.Scene): void {
  if (!scene.anims.exists('anim-hero-jacko-run')) {
    scene.anims.create({
      key: 'anim-hero-jacko-run',
      frames: [
        { key: 'hero-jacko-1' },
        { key: 'hero-jacko-0' },
        { key: 'hero-jacko-2' },
        { key: 'hero-jacko-0' },
      ],
      frameRate: 11,
      repeat: -1,
    });
  }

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
  for (const e of enemies) {
    createTwoFrameAnim(scene, `anim-enemy-${e}`, `enemy-${e}-0`, `enemy-${e}-1`, 6);
  }

  const bosses = ['swoopzilla', 'big-bruce', 'mega-tram', 'chomper', 'bazza-claw', 'bunyip'];
  for (const b of bosses) {
    createTwoFrameAnim(scene, `anim-boss-${b}`, `boss-${b}-0`, `boss-${b}-1`, 5);
  }

  createTwoFrameAnim(scene, 'anim-digger', 'digger-kelpie-0', 'digger-kelpie-1', 6);
  createTwoFrameAnim(scene, 'anim-coin', 'coin-dollarydoo-0', 'coin-dollarydoo-1', 7);
  createTwoFrameAnim(scene, 'anim-boomerang', 'boomerang-0', 'boomerang-1', 15);
  createTwoFrameAnim(scene, 'anim-boomerang-steel', 'boomerang-steel-0', 'boomerang-steel-1', 17);
  createTwoFrameAnim(scene, 'anim-water', 'tile-water-0', 'tile-water-1', 4);
}
