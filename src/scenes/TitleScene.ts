import Phaser from 'phaser';
import { soundEngine } from '../audio/SoundEngine';
import { ARCADE_FONT, createArcadeButton, createArcadePanel } from '../entities/ArcadeUi';
import { isDomModalOrControlFocused } from '../input/InputManager';
import { HERO_PROFILES } from '../state/GameRules';
import { saveManager } from '../state/SaveManager';
import type { HeroId } from '../types/game';

export class TitleScene extends Phaser.Scene {
  private selectedHero: HeroId = 'jacko';
  private heroRing!: Phaser.GameObjects.Rectangle;
  private quipText!: Phaser.GameObjects.Text;
  private highScoreOverlay?: Phaser.GameObjects.Container;

  constructor() {
    super('TitleScene');
  }

  create(): void {
    const save = saveManager.getData();
    this.selectedHero = save.hero;

    this.input.once('pointerdown', () => {
      soundEngine.unlock();
      soundEngine.playMusic('title');
    });
    this.input.keyboard?.once('keydown', () => {
      soundEngine.unlock();
      soundEngine.playMusic('title');
    });
    soundEngine.playMusic('title');

    // Full-bleed 1280x720 HD 16-bit Australian Adventure Sunrise Vista!
    this.add.image(640, 360, 'bg-title').setDisplaySize(1280, 720);

    // Subtle dark gradient scrim along lower half for ultra-crisp arcade contrast
    this.add.rectangle(640, 540, 1280, 360, 0x07111e, 0.36);

    // Iconic Bevelled Sega Arcade Marquee Crest (Upper Sky)
    createArcadePanel(this, 640, 108, 760, 134, {
      fill: 0x0b132b,
      alpha: 0.86,
      border: 0xfacc15,
      accent: 0xb45309,
    });

    this.add
      .text(640, 82, 'WONDER MATE', {
        fontFamily: ARCADE_FONT,
        fontSize: '46px',
        color: '#facc15',
        stroke: '#1e111a',
        strokeThickness: 10,
      })
      .setOrigin(0.5);

    this.add
      .text(640, 140, 'GREAT AUSSIE ADVENTURE  ★  MONSTER LAND HD', {
        fontFamily: ARCADE_FONT,
        fontSize: '13px',
        color: '#4ade80',
        stroke: '#0f172a',
        strokeThickness: 5,
      })
      .setOrigin(0.5);

    // Story Hook Banner
    this.add
      .text(640, 206, 'The Mythical Bunyip pinched Digger the Kelpie & the Golden Meat Pie!', {
        fontFamily: ARCADE_FONT,
        fontSize: '12px',
        color: '#fef9c3',
        stroke: '#0f172a',
        strokeThickness: 6,
      })
      .setOrigin(0.5);

    // Story Showcase Sprites flanking Hero Select
    const digger = this.add.sprite(108, 344, 'digger-kelpie-0').setScale(1.5);
    digger.play('anim-digger');
    this.add
      .text(108, 414, 'DIGGER!', {
        fontFamily: ARCADE_FONT,
        fontSize: '9px',
        color: '#fde047',
        stroke: '#0f172a',
        strokeThickness: 5,
      })
      .setOrigin(0.5);

    const pie = this.add.sprite(1172, 342, 'golden-meat-pie').setScale(1.55);
    this.tweens.add({
      targets: pie,
      y: 326,
      duration: 950,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    this.add
      .text(1172, 414, 'GOLDEN PIE', {
        fontFamily: ARCADE_FONT,
        fontSize: '9px',
        color: '#fde047',
        stroke: '#0f172a',
        strokeThickness: 5,
      })
      .setOrigin(0.5);

    // Animated Regional Cameo Buddy Preview Ribbon (Bazza & Crikey Steve!)
    const bazza = this.add.image(232, 344, 'buddy-bazza').setScale(0.92);
    this.tweens.add({
      targets: bazza,
      y: 332,
      duration: 850,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    this.add
      .text(232, 414, 'BAZZA!', {
        fontFamily: ARCADE_FONT,
        fontSize: '9px',
        color: '#38bdf8',
        stroke: '#0f172a',
        strokeThickness: 5,
      })
      .setOrigin(0.5);

    const steve = this.add.image(1048, 344, 'buddy-crikey-steve').setScale(0.92).setFlipX(true);
    this.tweens.add({
      targets: steve,
      y: 332,
      duration: 920,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    this.add
      .text(1048, 414, 'CRIKEY STEVE!', {
        fontFamily: ARCADE_FONT,
        fontSize: '9px',
        color: '#a3e635',
        stroke: '#0f172a',
        strokeThickness: 5,
      })
      .setOrigin(0.5);

    // Hero Selection Glowing Frame
    this.heroRing = this.add
      .rectangle(465, 342, 316, 174, 0xfacc15, 0.2)
      .setStrokeStyle(5, 0xfacc15);
    this.tweens.add({
      targets: this.heroRing,
      alpha: 0.45,
      duration: 550,
      yoyo: true,
      repeat: -1,
    });

    this.createHeroCard('jacko', 465, 342);
    this.createHeroCard('matilda', 815, 342);

    // Hero Quote Strip
    this.quipText = this.add
      .text(640, 462, '', {
        fontFamily: ARCADE_FONT,
        fontSize: '12px',
        color: '#ffffff',
        backgroundColor: '#0b132bd9',
        padding: { x: 18, y: 10 },
      })
      .setOrigin(0.5);

    this.updateHeroSelection(this.selectedHero, false);

    // Primary Start CTA + Secondary Arcade Menu Row
    const hasProgress = save.completedLevelIds.length > 0;
    createArcadeButton(
      this,
      640,
      542,
      440,
      62,
      hasProgress ? 'CONTINUE AUSSIE ROAD TRIP' : 'START AUSSIE ROAD TRIP',
      () => {
        soundEngine.unlock();
        soundEngine.playSfx('kookaburra');
        this.scene.start('RoadTripMapScene');
      },
      { fill: 0x15803d, hoverFill: 0x16a34a, border: 0xfacc15, fontSize: '15px' },
    );

    createArcadeButton(
      this,
      368,
      636,
      244,
      48,
      'HIGH SCORES',
      () => {
        soundEngine.unlock();
        this.toggleHighScores();
      },
      { fill: 0x1e293b, hoverFill: 0x334155, border: 0x38bdf8, fontSize: '12px' },
    );

    createArcadeButton(
      this,
      640,
      636,
      244,
      48,
      '+ CUSTOM LEVEL',
      () => {
        soundEngine.unlock();
        window.dispatchEvent(new CustomEvent('wonder-mate:open-custom-loader'));
      },
      { fill: 0x4c1d95, hoverFill: 0x6d28d9, border: 0xc084fc, fontSize: '12px' },
    );

    createArcadeButton(
      this,
      912,
      636,
      244,
      48,
      'HOW TO PLAY',
      () => {
        soundEngine.unlock();
        window.dispatchEvent(new CustomEvent('wonder-mate:open-controls'));
      },
      { fill: 0x1e293b, hoverFill: 0x334155, border: 0xfacc15, fontSize: '12px' },
    );

    // Keyboard shortcuts (guarded while DOM modals/toolbar controls hold focus)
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
      if (isDomModalOrControlFocused() || this.highScoreOverlay) return;
      soundEngine.unlock();
      soundEngine.playSfx('kookaburra');
      this.scene.start('RoadTripMapScene');
    });
    this.input.keyboard?.on('keydown-ESC', () => {
      if (this.highScoreOverlay) this.toggleHighScores();
    });
  }

  private createHeroCard(heroId: HeroId, x: number, y: number): void {
    const profile = HERO_PROFILES[heroId];
    const panel = createArcadePanel(this, x, y, 300, 158, {
      fill: 0x0b132b,
      alpha: 0.9,
      border: 0x475569,
      accent: 0x1e293b,
    });
    void panel;

    const hitArea = this.add
      .rectangle(x, y, 300, 158, 0xffffff, 0.001)
      .setInteractive({ useHandCursor: true });

    if (heroId === 'jacko') {
      const spr = this.add.sprite(x - 86, y + 4, 'hero-jacko-0').setScale(1.25);
      spr.play('anim-hero-jacko-run');
    } else {
      const spr = this.add.image(x - 86, y + 4, 'hero-matilda').setScale(1.25);
      this.tweens.add({
        targets: spr,
        y: y - 5,
        duration: 420,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    this.add.text(x - 24, y - 48, profile.name.toUpperCase(), {
      fontFamily: ARCADE_FONT,
      fontSize: '18px',
      color: profile.accentColor,
      stroke: '#0f172a',
      strokeThickness: 5,
    });

    this.add.text(x - 24, y - 12, profile.title, {
      fontFamily: ARCADE_FONT,
      fontSize: '10px',
      color: '#e2e8f0',
      wordWrap: { width: 162 },
      lineSpacing: 6,
    });

    this.add.text(x - 24, y + 36, 'CLICK TO SELECT', {
      fontFamily: ARCADE_FONT,
      fontSize: '8px',
      color: '#94a3b8',
    });

    hitArea.on('pointerdown', () => {
      soundEngine.unlock();
      this.updateHeroSelection(heroId, true);
    });
  }

  private updateHeroSelection(heroId: HeroId, playSound: boolean): void {
    this.selectedHero = heroId;
    saveManager.setHero(heroId);
    this.heroRing.setPosition(heroId === 'jacko' ? 465 : 815, 342);
    this.quipText.setText(`"${HERO_PROFILES[heroId].startQuip}"`);
    if (playSound) soundEngine.playSfx('coin');
  }

  private toggleHighScores(): void {
    if (this.highScoreOverlay) {
      this.highScoreOverlay.destroy();
      this.highScoreOverlay = undefined;
      return;
    }

    const save = saveManager.getData();
    const overlay = this.add.container(640, 360).setDepth(50);

    const dimmer = this.add.rectangle(0, 0, 1280, 720, 0x020617, 0.8).setInteractive();
    const panel = createArcadePanel(this, 0, 0, 820, 500, {
      fill: 0x0b132b,
      alpha: 0.97,
      border: 0xfacc15,
      accent: 0x92400e,
    });
    const heading = this.add
      .text(0, -206, 'AUSSIE ARCADE HALL OF FAME', {
        fontFamily: ARCADE_FONT,
        fontSize: '20px',
        color: '#facc15',
        stroke: '#0f172a',
        strokeThickness: 6,
      })
      .setOrigin(0.5);

    const items: Phaser.GameObjects.GameObject[] = [dimmer, panel, heading];

    save.highScores.slice(0, 8).forEach((entry, idx) => {
      const rowY = -142 + idx * 38;
      const line = `${String(idx + 1).padStart(2, ' ')}. ${entry.initials}   ${String(entry.score).padStart(7, ' ')}   ${entry.hero.toUpperCase().padEnd(7, ' ')}   ${entry.levelName}`;
      const row = this.add
        .text(0, rowY, line, {
          fontFamily: ARCADE_FONT,
          fontSize: '12px',
          color: idx === 0 ? '#fde047' : idx < 3 ? '#38bdf8' : '#e2e8f0',
        })
        .setOrigin(0.5);
      items.push(row);
    });

    const closeBtn = createArcadeButton(
      this,
      0,
      196,
      240,
      46,
      'CLOSE [ESC]',
      () => this.toggleHighScores(),
      { fill: 0x15803d, border: 0xfacc15, fontSize: '12px' },
    );
    items.push(closeBtn);

    overlay.add(items);
    this.highScoreOverlay = overlay;
  }
}
