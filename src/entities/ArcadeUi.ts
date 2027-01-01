import Phaser from 'phaser';

export const ARCADE_FONT = '"Press Start 2P", "Courier New", monospace';

/**
 * Draws a bevelled 16-bit Sega Monster Land arcade panel with warm golden border & inner shadow.
 */
export function createArcadePanel(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  h: number,
  options?: { fill?: number; alpha?: number; border?: number; accent?: number },
): Phaser.GameObjects.Container {
  const fill = options?.fill ?? 0x0b132b;
  const alpha = options?.alpha ?? 0.9;
  const border = options?.border ?? 0xfacc15;
  const accent = options?.accent ?? 0x92400e;

  const container = scene.add.container(x, y);
  const shadow = scene.add.rectangle(4, 5, w, h, 0x020617, 0.55);
  const outer = scene.add.rectangle(0, 0, w, h, accent, 1);
  const inner = scene.add.rectangle(0, 0, w - 6, h - 6, fill, alpha).setStrokeStyle(2, border);
  container.add([shadow, outer, inner]);
  return container;
}

/**
 * Draws a chunky glossy HD arcade button with hover glow and crisp pixel typography.
 */
export function createArcadeButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  onClick: () => void,
  options?: {
    fill?: number;
    hoverFill?: number;
    border?: number;
    textColor?: string;
    fontSize?: string;
    disabled?: boolean;
  },
): Phaser.GameObjects.Container {
  const fill = options?.fill ?? 0x15803d;
  const hoverFill = options?.hoverFill ?? 0x16a34a;
  const border = options?.border ?? 0xfacc15;
  const textColor = options?.textColor ?? '#ffffff';
  const fontSize = options?.fontSize ?? '14px';
  const disabled = options?.disabled ?? false;

  const container = scene.add.container(x, y);
  const shadow = scene.add.rectangle(3, 4, w, h, 0x020617, 0.65);
  const bg = scene.add
    .rectangle(0, 0, w, h, disabled ? 0x334155 : fill, 0.96)
    .setStrokeStyle(3, disabled ? 0x64748b : border);
  const gloss = scene.add.rectangle(0, -h * 0.28, w - 10, Math.max(4, h * 0.18), 0xffffff, 0.16);
  const txt = scene.add
    .text(0, 1, label, {
      fontFamily: ARCADE_FONT,
      fontSize,
      color: disabled ? '#94a3b8' : textColor,
      stroke: '#0f172a',
      strokeThickness: 4,
    })
    .setOrigin(0.5);

  container.add([shadow, bg, gloss, txt]);

  if (!disabled) {
    bg.setInteractive({ useHandCursor: true });
    bg.on('pointerover', () => {
      bg.setFillStyle(hoverFill, 1);
      container.setScale(1.03);
    });
    bg.on('pointerout', () => {
      bg.setFillStyle(fill, 0.96);
      container.setScale(1);
    });
    bg.on('pointerdown', onClick);
  }

  return container;
}

/**
 * Draws a framed square Sega RPG character portrait plate.
 */
export function createPortraitFrame(
  scene: Phaser.Scene,
  x: number,
  y: number,
  size: number,
  textureKey: string,
  borderColor = 0xfacc15,
): Phaser.GameObjects.Container {
  const container = scene.add.container(x, y);
  const bg = scene.add.rectangle(0, 0, size, size, 0x1e293b, 0.95).setStrokeStyle(3, borderColor);
  const items: Phaser.GameObjects.GameObject[] = [bg];

  if (scene.textures.exists(textureKey)) {
    const img = scene.add.image(0, 0, textureKey);
    const scale = Math.min((size - 8) / img.width, (size - 8) / img.height);
    img.setScale(scale);
    items.push(img);
  }

  container.add(items);
  return container;
}
