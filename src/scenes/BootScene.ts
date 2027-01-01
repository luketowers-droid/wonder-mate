import Phaser from 'phaser';
import { buildAllGameTextures } from '../art/SpriteAtlasBuilder';
import { soundEngine } from '../audio/SoundEngine';
import { saveManager } from '../state/SaveManager';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  create(): void {
    const save = saveManager.getData();
    soundEngine.setSettings(
      save.settings.muted,
      save.settings.musicVolume,
      save.settings.sfxVolume,
    );

    // Build all 16-bit programmatic pixel art textures & parallax landmarks
    buildAllGameTextures(this);

    this.scene.start('TitleScene');
  }
}
