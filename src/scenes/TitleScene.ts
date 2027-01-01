import Phaser from 'phaser';
import { soundEngine } from '../audio/SoundEngine';
import { isDomModalOrControlFocused } from '../input/InputManager';
import { HERO_PROFILES } from '../state/GameRules';
import { saveManager } from '../state/SaveManager';
import type { HeroId } from '../types/game';

const FONT = '"Courier New", Courier, monospace';

export class TitleScene extends Phaser.Scene {
  private selectedHero: HeroId = 'jacko';
  private heroCards: Record<HeroId, Phaser.GameObjects.Container> = {} as Record<
    HeroId,
    Phaser.GameObjects.Container
  >;
  private heroOutline!: Phaser.GameObjects.Rectangle;
  private quipText!: Phaser.GameObjects.Text;
  private highScoreOverlay?: Phaser.GameObjects.Container;

  constructor() {
    super('TitleScene');
  }

  create(): void {
    const save = saveManager.getData();
    this.selectedHero = save.hero;

    // Unlock audio on first click/key
    this.input.once('pointerdown', () => {
      soundEngine.unlock();
      soundEngine.playMusic('title');
    });
    this.input.keyboard?.once('keydown', () => {
      soundEngine.unlock();
      soundEngine.playMusic('title');
    });
    soundEngine.playMusic('title');

    // Outback sunset & iconic Sydney Opera House silhouette backdrop
    this.add.image(320, 180, 'bg-sky-uluru');
    this.add.image(320, 232, 'bg-far-sydney').setAlpha(0.92);
    this.add.tileSprite(320, 336, 640, 48, 'tile-sydney');

    // Title Banner
    const bannerBg = this.add.rectangle(320, 52, 540, 74, 0x0f172a, 0.82);
    bannerBg.setStrokeStyle(3, 0xfacc15);

    this.add
      .text(320, 36, 'WONDER MATE', {
        fontFamily: FONT,
        fontSize: '34px',
        fontStyle: 'bold',
        color: '#facc15',
        stroke: '#14121d',
        strokeThickness: 6,
      })
      .setOrigin(0.5);

    this.add
      .text(320, 68, 'GREAT AUSSIE ADVENTURE  •  6 REGIONS + CUSTOM LEVELS', {
        fontFamily: FONT,
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#4ade80',
      })
      .setOrigin(0.5);

    // Story hook with Digger & Golden Meat Pie
    this.add
      .text(320, 102, 'The Mythical Bunyip pinched Digger the Kelpie & the Golden Meat Pie!', {
        fontFamily: FONT,
        fontSize: '11px',
        color: '#fef9c3',
        stroke: '#14121d',
        strokeThickness: 3,
      })
      .setOrigin(0.5);

    // Animated Digger + Golden Pie preview on the sides
    const digger = this.add.sprite(74, 152, 'digger-kelpie-0').setScale(1.4);
    digger.play('anim-digger');
    this.add
      .text(74, 180, 'DIGGER', {
        fontFamily: FONT,
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#fde047',
        stroke: '#14121d',
        strokeThickness: 3,
      })
      .setOrigin(0.5);

    const pie = this.add.sprite(566, 152, 'golden-meat-pie').setScale(1.5);
    this.tweens.add({
      targets: pie,
      y: 144,
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    this.add
      .text(566, 180, 'GOLDEN PIE', {
        fontFamily: FONT,
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#fde047',
        stroke: '#14121d',
        strokeThickness: 3,
      })
      .setOrigin(0.5);

    // Hero Picker Cards
    this.heroOutline = this.add
      .rectangle(225, 166, 164, 88, 0xfacc15, 0.16)
      .setStrokeStyle(3, 0xfacc15);

    this.createHeroCard('jacko', 225, 166);
    this.createHeroCard('matilda', 415, 166);

    this.quipText = this.add
      .text(320, 224, `"${HERO_PROFILES[this.selectedHero].startQuip}"`, {
        fontFamily: FONT,
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#ffffff',
        backgroundColor: '#0f172acc',
        padding: { x: 10, y: 4 },
      })
      .setOrigin(0.5);

    this.updateHeroSelection(this.selectedHero, false);

    // Main CTA Buttons
    const hasProgress = save.completedLevelIds.length > 0;
    this.createButton(
      320,
      268,
      230,
      36,
      hasProgress ? 'CONTINUE ROAD TRIP' : 'START AUSSIE ROAD TRIP',
      0x15803d,
      0xfacc15,
      () => {
        soundEngine.unlock();
        soundEngine.playSfx('kookaburra');
        this.scene.start('RoadTripMapScene');
      },
    );

    this.createButton(175, 316, 140, 28, 'HIGH SCORES', 0x1e293b, 0x38bdf8, () => {
      soundEngine.unlock();
      this.toggleHighScores();
    });

    this.createButton(320, 316, 130, 28, '+ CUSTOM LVL', 0x1e293b, 0xa855f7, () => {
      soundEngine.unlock();
      window.dispatchEvent(new CustomEvent('wonder-mate:open-custom-loader'));
    });

    this.createButton(465, 316, 140, 28, 'HOW TO PLAY', 0x1e293b, 0xfacc15, () => {
      soundEngine.unlock();
      window.dispatchEvent(new CustomEvent('wonder-mate:open-controls'));
    });

    // Keyboard shortcuts (ignored while a modal dialog or toolbar button holds focus)
    this.input.keyboard?.on('keydown-LEFT', () => {
      if (isDomModalOrControlFocused()) return;
      this.updateHeroSelection('jacko', true);
    });
    this.input.keyboard?.on('keydown-RIGHT', () => {
      if (isDomModalOrControlFocused()) return;
      this.updateHeroSelection('matilda', true);
    });
    this.input.keyboard?.on('keydown-A', () => {
      if (isDomModalOrControlFocused()) return;
      this.updateHeroSelection('jacko', true);
    });
    this.input.keyboard?.on('keydown-D', () => {
      if (isDomModalOrControlFocused()) return;
      this.updateHeroSelection('matilda', true);
    });
    this.input.keyboard?.on('keydown-ENTER', () => {
      if (isDomModalOrControlFocused()) return;
      if (this.highScoreOverlay) {
        this.toggleHighScores();
        return;
      }
      soundEngine.unlock();
      soundEngine.playSfx('kookaburra');
      this.scene.start('RoadTripMapScene');
    });
    this.input.keyboard?.on('keydown-SPACE', () => {
      if (isDomModalOrControlFocused()) return;
      if (this.highScoreOverlay) return;
      soundEngine.unlock();
      soundEngine.playSfx('kookaburra');
      this.scene.start('RoadTripMapScene');
    });
  }

  private createHeroCard(heroId: HeroId, x: number, y: number): void {
    const profile = HERO_PROFILES[heroId];
    const container = this.add.container(x, y);

    const bg = this.add
      .rectangle(0, 0, 156, 80, 0x0f172a, 0.85)
      .setStrokeStyle(2, 0x475569)
      .setInteractive({ useHandCursor: true });

    const sprite = this.add.sprite(-46, 0, `hero-${heroId}-run-0`).setScale(1.6);
    sprite.play(`anim-hero-${heroId}-run`);

    const name = this.add.text(-16, -24, profile.name.toUpperCase(), {
      fontFamily: FONT,
      fontSize: '15px',
      fontStyle: 'bold',
      color: profile.accentColor,
    });

    const title = this.add.text(-16, -4, profile.title, {
      fontFamily: FONT,
      fontSize: '10px',
      color: '#cbd5e1',
      wordWrap: { width: 92 },
    });

    const badge = this.add.text(-16, 22, 'CLICK TO PICK', {
      fontFamily: FONT,
      fontSize: '9px',
      color: '#94a3b8',
    });

    bg.on('pointerdown', () => {
      soundEngine.unlock();
      this.updateHeroSelection(heroId, true);
    });

    container.add([bg, sprite, name, title, badge]);
    this.heroCards[heroId] = container;
  }

  private updateHeroSelection(heroId: HeroId, playSound: boolean): void {
    this.selectedHero = heroId;
    saveManager.setHero(heroId);
    const targetX = heroId === 'jacko' ? 225 : 415;
    this.heroOutline.setPosition(targetX, 166);
    this.quipText.setText(`"${HERO_PROFILES[heroId].startQuip}"`);
    if (playSound) {
      soundEngine.playSfx('coin');
    }
  }

  private createButton(
    x: number,
    y: number,
    width: number,
    height: number,
    label: string,
    fill: number,
    border: number,
    onClick: () => void,
  ): Phaser.GameObjects.Container {
    const container = this.add.container(x, y);
    const rect = this.add
      .rectangle(0, 0, width, height, fill, 0.94)
      .setStrokeStyle(2, border)
      .setInteractive({ useHandCursor: true });

    const text = this.add
      .text(0, 0, label, {
        fontFamily: FONT,
        fontSize: height >= 34 ? '14px' : '11px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5);

    rect.on('pointerover', () => rect.setScale(1.03));
    rect.on('pointerout', () => rect.setScale(1));
    rect.on('pointerdown', onClick);

    container.add([rect, text]);
    return container;
  }

  private toggleHighScores(): void {
    if (this.highScoreOverlay) {
      this.highScoreOverlay.destroy();
      this.highScoreOverlay = undefined;
      return;
    }

    const save = saveManager.getData();
    const overlay = this.add.container(320, 180).setDepth(50);

    const dimmer = this.add
      .rectangle(0, 0, 640, 360, 0x020617, 0.78)
      .setInteractive();
    const panel = this.add.rectangle(0, 0, 440, 270, 0x0f172a, 0.97).setStrokeStyle(3, 0xfacc15);

    const heading = this.add
      .text(0, -110, 'AUSSIE ARCADE HALL OF FAME', {
        fontFamily: FONT,
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#facc15',
      })
      .setOrigin(0.5);

    const items: Phaser.GameObjects.GameObject[] = [dimmer, panel, heading];

    save.highScores.slice(0, 8).forEach((entry, idx) => {
      const rowY = -78 + idx * 21;
      const line = `${String(idx + 1).padStart(2, ' ')}. ${entry.initials}  ${String(entry.score).padStart(7, ' ')}  ${entry.hero.toUpperCase().padEnd(7, ' ')}  ${entry.levelName}`;
      const row = this.add
        .text(0, rowY, line, {
          fontFamily: FONT,
          fontSize: '11px',
          color: idx === 0 ? '#fde047' : idx < 3 ? '#38bdf8' : '#e2e8f0',
        })
        .setOrigin(0.5);
      items.push(row);
    });

    const closeBtn = this.add
      .rectangle(0, 108, 120, 28, 0x15803d)
      .setStrokeStyle(2, 0xfacc15)
      .setInteractive({ useHandCursor: true });
    const closeLbl = this.add
      .text(0, 108, 'CLOSE [ESC]', {
        fontFamily: FONT,
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5);

    closeBtn.on('pointerdown', () => this.toggleHighScores());
    items.push(closeBtn, closeLbl);

    overlay.add(items);
    this.highScoreOverlay = overlay;
  }
}
