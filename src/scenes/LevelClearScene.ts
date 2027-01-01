import Phaser from 'phaser';
import { soundEngine } from '../audio/SoundEngine';
import { getNextCampaignLevelId } from '../levels/registry';
import { BUDDY_PROFILES, calculateStageClearBonus, HERO_PROFILES } from '../state/GameRules';
import { saveManager } from '../state/SaveManager';
import type { LevelClearPayload } from '../types/game';

const FONT = '"Courier New", Courier, monospace';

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

    // Backdrop
    this.add.image(320, 180, this.payload.isFinale ? 'bg-sky-uluru' : 'bg-sky-sydney');
    this.add.rectangle(320, 180, 640, 360, 0x0f172a, 0.72);

    const panel = this.add.rectangle(320, 180, 560, 316, 0x0f172a, 0.94).setStrokeStyle(3, 0xfacc15);
    void panel;

    const hero = HERO_PROFILES[this.payload.hero];
    const buddy = BUDDY_PROFILES[this.payload.buddyId];

    // Header
    this.add
      .text(
        320,
        44,
        this.payload.isFinale
          ? 'FAIR DINKUM LEGEND! AUSTRALIA SAVED!'
          : `${this.payload.levelName.toUpperCase()} CLEARED!`,
        {
          fontFamily: FONT,
          fontSize: '19px',
          fontStyle: 'bold',
          color: '#facc15',
        },
      )
      .setOrigin(0.5);

    this.add
      .text(
        320,
        66,
        this.payload.isFinale
          ? 'Digger the Kelpie & the Golden Meat Pie are safe back home!'
          : `"${hero.clearQuip}"  •  High-five from ${buddy.name}!`,
        {
          fontFamily: FONT,
          fontSize: '10px',
          color: '#86efac',
        },
      )
      .setOrigin(0.5);

    // Character Showcase
    const heroSprite = this.add.sprite(116, 124, `hero-${this.payload.hero}-run-0`).setScale(1.8);
    heroSprite.play(`anim-hero-${this.payload.hero}-run`);

    const buddySprite = this.add.sprite(524, 124, `${buddy.spriteKey}-0`).setScale(1.7);
    buddySprite.play(`anim-${buddy.spriteKey}`);

    if (this.payload.isFinale) {
      const digger = this.add.sprite(174, 132, 'digger-kelpie-0').setScale(1.4);
      digger.play('anim-digger');
      const pie = this.add.sprite(466, 130, 'golden-meat-pie').setScale(1.5);
      this.tweens.add({ targets: pie, y: 122, duration: 700, yoyo: true, repeat: -1 });

      // All 6 Cameo Buddies cheering along the bottom banner!
      const allBuddies = ['hopo', 'bazza', 'macca', 'crikey-steve', 'bushie-trev', 'wedge'] as const;
      allBuddies.forEach((bId, idx) => {
        const bSpr = this.add.sprite(145 + idx * 70, 260, `buddy-${bId}-0`).setScale(1.05);
        bSpr.play(`anim-buddy-${bId}`);
      });
    }

    // Score Breakdown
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
      .text(320, 148, rows.join('\n'), {
        fontFamily: FONT,
        fontSize: '11px',
        color: '#f8fafc',
        lineSpacing: 4,
      })
      .setOrigin(0.5);

    // High-Score 3-Letter Initials Entry if qualifying
    const qualifies = saveManager.isQualifyingHighScore(this.finalScore);
    if (qualifies) {
      const hsY = this.payload.isFinale ? 228 : 244;
      this.add
        .text(224, hsY, 'NEW HIGH SCORE! TYPE INITIALS:', {
          fontFamily: FONT,
          fontSize: '10px',
          fontStyle: 'bold',
          color: '#38bdf8',
        })
        .setOrigin(0.5);

      this.initialsText = this.add
        .text(380, hsY, `[ ${this.initials} ]`, {
          fontFamily: FONT,
          fontSize: '13px',
          fontStyle: 'bold',
          color: '#facc15',
          backgroundColor: '#1e293b',
          padding: { x: 6, y: 2 },
        })
        .setOrigin(0.5);

      const saveBtn = this.add
        .rectangle(466, hsY, 82, 22, 0x15803d)
        .setStrokeStyle(1, 0xfacc15)
        .setInteractive({ useHandCursor: true });
      const saveLbl = this.add
        .text(466, hsY, 'SAVE', {
          fontFamily: FONT,
          fontSize: '10px',
          fontStyle: 'bold',
          color: '#ffffff',
        })
        .setOrigin(0.5);

      const commitInitials = () => {
        if (this.initialsSaved) return;
        this.initialsSaved = true;
        saveManager.recordHighScore(this.initials, this.finalScore, this.payload.levelName);
        soundEngine.playSfx('shop-buy');
        saveLbl.setText('SAVED!');
        saveBtn.setFillStyle(0x166534);
      };

      saveBtn.on('pointerdown', commitInitials);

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

    // Navigation Buttons
    const btnY = 304;
    this.createActionButton(210, btnY, 178, 30, 'VISIT SERVO SHOP', 0x1d4ed8, () => {
      this.autoSaveHighScoreIfPending();
      this.scene.start('ServoShopScene', { returnLevelId: nextLevelId ?? this.payload.levelId });
    });

    this.createActionButton(
      430,
      btnY,
      194,
      30,
      nextLevelId ? 'NEXT AUSSIE REGION →' : 'AUSTRALIA MAP →',
      0x15803d,
      () => {
        this.autoSaveHighScoreIfPending();
        this.scene.start('RoadTripMapScene', { selectLevelId: nextLevelId ?? this.payload.levelId });
      },
    );
  }

  private autoSaveHighScoreIfPending(): void {
    if (!this.initialsSaved && saveManager.isQualifyingHighScore(this.finalScore)) {
      this.initialsSaved = true;
      saveManager.recordHighScore(this.initials || 'AUS', this.finalScore, this.payload.levelName);
    }
  }

  private createActionButton(
    x: number,
    y: number,
    w: number,
    h: number,
    label: string,
    fill: number,
    onClick: () => void,
  ): void {
    const rect = this.add
      .rectangle(x, y, w, h, fill)
      .setStrokeStyle(2, 0xfacc15)
      .setInteractive({ useHandCursor: true });
    this.add
      .text(x, y, label, {
        fontFamily: FONT,
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5);
    rect.on('pointerdown', onClick);
  }
}
