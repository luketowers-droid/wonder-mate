import Phaser from 'phaser';
import { soundEngine } from '../audio/SoundEngine';
import { ARCADE_FONT, createArcadeButton, createArcadePanel } from '../entities/ArcadeUi';
import { getNextCampaignLevelId } from '../levels/registry';
import { BUDDY_PROFILES, calculateStageClearBonus, HERO_PROFILES } from '../state/GameRules';
import { saveManager } from '../state/SaveManager';
import type { LevelClearPayload } from '../types/game';

export class LevelClearScene extends Phaser.Scene {
  private payload!: LevelClearPayload;
  private finalScore = 0;
  private initials = 'AUS';
  private initialsSaved = false;
  private initialsText?: Phaser.GameObjects.Text;

  constructor() {
    super('LevelClearScene');
  }

  init(data: LevelClearPayload): void {
    this.payload = data;
    this.initials = data.hero === 'jacko' ? 'JCK' : 'MAT';
    this.initialsSaved = false;
  }

  create(): void {
    soundEngine.playMusic('victory');

    const bonus = calculateStageClearBonus({
      vitalityRemaining: this.payload.vitalityRemaining,
      dollarydoosCollected: this.payload.dollarydoosCollected,
      elapsedSec: this.payload.elapsedSec,
      noDamage: this.payload.noDamage,
    });
    this.finalScore = this.payload.baseScore + bonus.totalBonus;

    const nextLevelId = this.payload.isCustom
      ? undefined
      : getNextCampaignLevelId(this.payload.levelId);

    saveManager.recordLevelClear({
      levelId: this.payload.levelId,
      nextLevelId,
      stageScore: this.finalScore,
      dollarydoosEarned: this.payload.dollarydoosCollected,
      elapsedSec: this.payload.elapsedSec,
      buddyId: this.payload.buddyId,
    });

    this.add
      .image(640, 360, this.payload.isFinale ? 'bg-uluru' : 'bg-title')
      .setDisplaySize(1280, 720);
    this.add.rectangle(640, 360, 1280, 720, 0x07111e, 0.58);

    createArcadePanel(this, 640, 360, 1080, 616, {
      fill: 0x0b132b,
      alpha: 0.94,
      border: 0xfacc15,
      accent: 0x92400e,
    });

    const hero = HERO_PROFILES[this.payload.hero];
    const buddy = BUDDY_PROFILES[this.payload.buddyId];

    this.add
      .text(
        640,
        104,
        this.payload.isFinale
          ? 'FAIR DINKUM LEGEND! AUSTRALIA SAVED!'
          : `${this.payload.levelName.toUpperCase()} CLEARED!`,
        {
          fontFamily: ARCADE_FONT,
          fontSize: '26px',
          color: '#facc15',
          stroke: '#020617',
          strokeThickness: 6,
        },
      )
      .setOrigin(0.5);

    this.add
      .text(
        640,
        150,
        this.payload.isFinale
          ? 'Digger the Kelpie & the Golden Meat Pie are safe back home!'
          : `"${hero.clearQuip}"  •  High-five from ${buddy.name}!`,
        {
          fontFamily: '"Courier New", monospace',
          fontSize: '18px',
          fontStyle: 'bold',
          color: '#86efac',
        },
      )
      .setOrigin(0.5);

    // HD Hero & Buddy Showcase
    if (this.payload.hero === 'jacko') {
      const hSpr = this.add.sprite(224, 286, 'hero-jacko-0').setScale(1.65);
      hSpr.play('anim-hero-jacko-run');
    } else {
      const hImg = this.add.image(224, 286, 'hero-matilda').setScale(1.65);
      this.tweens.add({ targets: hImg, y: 274, duration: 450, yoyo: true, repeat: -1 });
    }

    const bImg = this.add.image(1056, 286, buddy.spriteKey).setScale(1.55);
    this.tweens.add({ targets: bImg, y: 272, duration: 500, yoyo: true, repeat: -1 });

    if (this.payload.isFinale) {
      const digger = this.add.sprite(336, 314, 'digger-kelpie-0').setScale(1.3);
      digger.play('anim-digger');
      const pie = this.add.sprite(944, 308, 'golden-meat-pie').setScale(1.4);
      this.tweens.add({ targets: pie, y: 294, duration: 700, yoyo: true, repeat: -1 });

      const allBuddies = ['hopo', 'bazza', 'macca', 'crikey-steve', 'bushie-trev', 'wedge'] as const;
      allBuddies.forEach((bId, idx) => {
        const spr = this.add.image(280 + idx * 144, 524, `buddy-${bId}`).setScale(0.9);
        this.tweens.add({
          targets: spr,
          y: 512,
          duration: 480 + idx * 60,
          yoyo: true,
          repeat: -1,
        });
      });
    }

    const rows = [
      `STAGE SCORE ................ ${String(this.payload.baseScore).padStart(7, ' ')}`,
      `TUCKER BONUS (${this.payload.vitalityRemaining}%) ....... ${String(bonus.vitalityBonus).padStart(7, ' ')}`,
      `DOLLARYDOOS ($${this.payload.dollarydoosCollected}) ......... ${String(bonus.dollarydooBonus).padStart(7, ' ')}`,
      `ROAD-TRIP SPEED (${this.payload.elapsedSec}s) ... ${String(bonus.speedBonus).padStart(7, ' ')}`,
      `NO-DAMAGE BONUS ............ ${String(bonus.noDamageBonus).padStart(7, ' ')}`,
      `-------------------------------------`,
      `TOTAL STAGE SCORE .......... ${String(this.finalScore).padStart(7, ' ')}`,
    ];

    this.add
      .text(640, 296, rows.join('\n'), {
        fontFamily: ARCADE_FONT,
        fontSize: '13px',
        color: '#f8fafc',
        lineSpacing: 12,
      })
      .setOrigin(0.5);

    const qualifies = saveManager.isQualifyingHighScore(this.finalScore);
    if (qualifies) {
      const hsY = this.payload.isFinale ? 452 : 488;
      this.add
        .text(460, hsY, 'NEW HIGH SCORE! INITIALS:', {
          fontFamily: ARCADE_FONT,
          fontSize: '12px',
          color: '#38bdf8',
        })
        .setOrigin(0.5);

      this.initialsText = this.add
        .text(720, hsY, `[ ${this.initials} ]`, {
          fontFamily: ARCADE_FONT,
          fontSize: '18px',
          color: '#facc15',
          backgroundColor: '#1e293b',
          padding: { x: 12, y: 6 },
        })
        .setOrigin(0.5);

      const commitInitials = () => {
        if (this.initialsSaved) return;
        this.initialsSaved = true;
        saveManager.recordHighScore(this.initials, this.finalScore, this.payload.levelName);
        soundEngine.playSfx('shop-buy');
        this.initialsText?.setColor('#4ade80');
      };

      createArcadeButton(this, 874, hsY, 136, 40, 'SAVE', commitInitials, {
        fill: 0x15803d,
        fontSize: '11px',
      });

      this.input.keyboard?.on('keydown', (evt: KeyboardEvent) => {
        if (this.initialsSaved) return;
        if (evt.key === 'Backspace') {
          this.initials = this.initials.slice(0, -1);
        } else if (/^[a-zA-Z0-9]$/.test(evt.key) && this.initials.length < 3) {
          this.initials += evt.key.toUpperCase();
        } else if (evt.key === 'Enter') {
          commitInitials();
          return;
        }
        this.initialsText?.setText(`[ ${this.initials.padEnd(3, '_')} ]`);
      });
    }

    createArcadeButton(
      this,
      430,
      604,
      340,
      54,
      "VISIT BIG DAVE'S SERVO",
      () => {
        this.autoSaveHighScoreIfPending();
        this.scene.start('ServoShopScene', { returnLevelId: nextLevelId ?? this.payload.levelId });
      },
      { fill: 0x1d4ed8, hoverFill: 0x2563eb, fontSize: '12px' },
    );

    createArcadeButton(
      this,
      850,
      604,
      360,
      54,
      nextLevelId ? 'NEXT AUSSIE REGION →' : 'AUSTRALIA MAP →',
      () => {
        this.autoSaveHighScoreIfPending();
        this.scene.start('RoadTripMapScene', { selectLevelId: nextLevelId ?? this.payload.levelId });
      },
      { fill: 0x15803d, hoverFill: 0x16a34a, fontSize: '12px' },
    );
  }

  private autoSaveHighScoreIfPending(): void {
    if (!this.initialsSaved && saveManager.isQualifyingHighScore(this.finalScore)) {
      this.initialsSaved = true;
      saveManager.recordHighScore(this.initials || 'AUS', this.finalScore, this.payload.levelName);
    }
  }
}
