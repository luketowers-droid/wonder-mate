import Phaser from 'phaser';
import { buildAllHdSpritesAndAnims } from '../art/HdArtBuilder';
import { soundEngine } from '../audio/SoundEngine';
import { ARCADE_FONT } from '../entities/ArcadeUi';
import { saveManager } from '../state/SaveManager';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  preload(): void {
    // Sleek HD 1280x720 Sega Arcade loading bar
    this.add.rectangle(640, 360, 1280, 720, 0x07111e);
    this.add
      .text(640, 290, 'WONDER MATE', {
        fontFamily: ARCADE_FONT,
        fontSize: '38px',
        color: '#facc15',
        stroke: '#14121d',
        strokeThickness: 8,
      })
      .setOrigin(0.5);

    this.add
      .text(640, 344, 'LOADING 16-BIT SEGA ARCADE HD ASSETS...', {
        fontFamily: ARCADE_FONT,
        fontSize: '12px',
        color: '#4ade80',
      })
      .setOrigin(0.5);

    this.add.rectangle(640, 396, 488, 28, 0x1e293b).setStrokeStyle(3, 0xfacc15);
    const barFill = this.add.rectangle(400, 396, 0, 20, 0x22c55e).setOrigin(0, 0.5);

    this.load.on('progress', (value: number) => {
      barFill.width = 480 * value;
    });

    // 9 Lush HD 1280x720 Sega System 2 Backdrops
    const backdrops = [
      'bg-title',
      'bg-worldmap',
      'bg-servo-interior',
      'bg-sydney',
      'bg-brisbane',
      'bg-melbourne',
      'bg-fnq',
      'bg-uluru',
      'bg-tasmania',
    ];
    for (const key of backdrops) {
      this.load.image(key, `/assets/backdrops/${key}.png`);
    }

    // HD Processed Sprites & Portraits
    const sprites = ['hero-matilda', 'buddy-bazza', 'buddy-crikey-steve', 'buddy-macca'];
    for (const key of sprites) {
      this.load.image(key, `/assets/sprites/${key}.png`);
      this.load.image(`portrait-${key}`, `/assets/portraits/${key}.png`);
    }
  }

  create(): void {
    const save = saveManager.getData();
    soundEngine.setSettings(
      save.settings.muted,
      save.settings.musicVolume,
      save.settings.sfxVolume,
    );

    // Sculpt HD 64x64 Monster Land tilesets, props, Jacko, remaining buddies, enemies & bosses
    buildAllHdSpritesAndAnims(this);

    // Ensure bundled Press Start 2P bitmap font is loaded before painting TitleScene
    const startTitle = () => {
      if (this.scene.isActive('BootScene')) {
        this.scene.start('TitleScene');
      }
    };

    if (typeof document !== 'undefined' && document.fonts && document.fonts.ready) {
      document.fonts.ready.then(startTitle).catch(startTitle);
    } else {
      startTitle();
    }
  }
}
