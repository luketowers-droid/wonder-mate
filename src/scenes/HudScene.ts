import Phaser from 'phaser';
import { soundEngine } from '../audio/SoundEngine';
import {
  ARCADE_FONT,
  createArcadeButton,
  createArcadePanel,
  createPortraitFrame,
} from '../entities/ArcadeUi';
import { saveManager } from '../state/SaveManager';
import type { HudSnapshot } from '../types/game';
import type { GameScene } from './GameScene';

export class HudScene extends Phaser.Scene {
  private gameScene!: GameScene;

  private heroPortraitWrap?: Phaser.GameObjects.Container;
  private buddyPortraitWrap?: Phaser.GameObjects.Container;
  private bossPortraitWrap?: Phaser.GameObjects.Container;
  private portraitsReadyFor = '';

  private vitalitySegments: Phaser.GameObjects.Rectangle[] = [];
  private livesText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private coinText!: Phaser.GameObjects.Text;
  private stageText!: Phaser.GameObjects.Text;
  private gearText!: Phaser.GameObjects.Text;
  private buddyBarFill!: Phaser.GameObjects.Rectangle;
  private buddyLabel!: Phaser.GameObjects.Text;

  private bossContainer!: Phaser.GameObjects.Container;
  private bossBarFill!: Phaser.GameObjects.Rectangle;
  private bossNameText!: Phaser.GameObjects.Text;

  private toastPanel!: Phaser.GameObjects.Container;
  private toastText!: Phaser.GameObjects.Text;
  private toastTimer?: Phaser.Time.TimerEvent;

  private pauseOverlay?: Phaser.GameObjects.Container;
  private onHudUpdate?: (snap: HudSnapshot) => void;
  private onHudToast?: (payload: { text: string; color: string; durationMs: number }) => void;

  constructor() {
    super('HudScene');
  }

  init(data: { gameScene: GameScene }): void {
    this.gameScene = data.gameScene;
    this.portraitsReadyFor = '';
  }

  create(): void {
    // Authentic HD 1280x720 Monster Land Bevelled Top Arcade Bar
    this.add.rectangle(640, 42, 1280, 84, 0x0b132b, 0.9).setStrokeStyle(3, 0xfacc15);

    // Classic Segmented TUCKER / VITALITY Meter (12 chunky bevelled segments)
    this.add.text(92, 12, 'TUCKER', {
      fontFamily: ARCADE_FONT,
      fontSize: '11px',
      color: '#facc15',
    });

    this.vitalitySegments = [];
    for (let i = 0; i < 12; i++) {
      const seg = this.add
        .rectangle(102 + i * 20, 46, 16, 22, 0x22c55e)
        .setStrokeStyle(2, 0x020617);
      this.vitalitySegments.push(seg);
    }

    // Lives & Active Gear Badges
    this.livesText = this.add.text(354, 14, 'LIVES x3', {
      fontFamily: ARCADE_FONT,
      fontSize: '11px',
      color: '#fca5a5',
    });

    this.gearText = this.add.text(354, 42, '', {
      fontFamily: ARCADE_FONT,
      fontSize: '9px',
      color: '#38bdf8',
    });

    // Center Stage + Framed Regional Buddy Portrait & Charge Meter
    this.stageText = this.add
      .text(676, 10, 'SYDNEY', {
        fontFamily: ARCADE_FONT,
        fontSize: '11px',
        color: '#ffffff',
      })
      .setOrigin(0.5, 0);

    this.buddyLabel = this.add
      .text(676, 34, 'MATE [C]', {
        fontFamily: ARCADE_FONT,
        fontSize: '8px',
        color: '#7dd3fc',
        stroke: '#020617',
        strokeThickness: 3,
      })
      .setOrigin(0.5);

    this.add.rectangle(676, 56, 224, 16, 0x1e293b).setStrokeStyle(2, 0x38bdf8);
    this.buddyBarFill = this.add.rectangle(566, 56, 220, 12, 0x38bdf8).setOrigin(0, 0.5);

    // Right Score & Dollarydoos
    this.scoreText = this.add.text(850, 14, 'SCORE 000000', {
      fontFamily: ARCADE_FONT,
      fontSize: '13px',
      color: '#fef08a',
    });

    this.coinText = this.add.text(850, 44, '$0 DOLLARYDOOS', {
      fontFamily: ARCADE_FONT,
      fontSize: '11px',
      color: '#4ade80',
    });

    // Quick Pause & Mute Buttons
    createArcadeButton(this, 1172, 42, 68, 44, 'II', () => this.gameScene.togglePause(), {
      fill: 0x1e293b,
      hoverFill: 0x334155,
      border: 0xfacc15,
      textColor: '#facc15',
      fontSize: '13px',
    });

    const muteBtn = this.add
      .rectangle(1240, 42, 48, 44, 0x1e293b)
      .setStrokeStyle(3, 0x94a3b8)
      .setInteractive({ useHandCursor: true });
    const muteLabel = this.add
      .text(1240, 42, soundEngine.isMuted() ? 'X' : '♪', {
        fontFamily: ARCADE_FONT,
        fontSize: '14px',
        color: '#ffffff',
      })
      .setOrigin(0.5);
    muteBtn.on('pointerdown', () => {
      const nextMuted = !soundEngine.isMuted();
      saveManager.updateSettings({ muted: nextMuted });
      soundEngine.setSettings(nextMuted);
      muteLabel.setText(nextMuted ? 'X' : '♪');
    });

    // Dramatic Boss Health Bar with Framed Boss Portrait
    this.bossContainer = this.add.container(640, 126).setVisible(false);
    const bossPanel = createArcadePanel(this, 0, 0, 620, 60, {
      fill: 0x260c14,
      alpha: 0.94,
      border: 0xef4444,
      accent: 0x7f1d1d,
    });
    this.bossBarFill = this.add.rectangle(-212, 10, 496, 16, 0xef4444).setOrigin(0, 0.5);
    const bossBarFrame = this.add.rectangle(36, 10, 500, 20, 0x000000, 0).setStrokeStyle(2, 0xfca5a5);
    this.bossNameText = this.add
      .text(36, -12, 'BOSS', {
        fontFamily: ARCADE_FONT,
        fontSize: '11px',
        color: '#fca5a5',
      })
      .setOrigin(0.5);
    this.bossContainer.add([bossPanel, this.bossBarFill, bossBarFrame, this.bossNameText]);

    // Framed Aussie Speech Dialogue Banner (compact bar resting cleanly near bottom)
    this.toastPanel = createArcadePanel(this, 640, 682, 980, 46, {
      fill: 0x0b132b,
      alpha: 0.92,
      border: 0xfacc15,
      accent: 0x92400e,
    }).setVisible(false);
    this.toastText = this.add
      .text(640, 682, '', {
        fontFamily: ARCADE_FONT,
        fontSize: '11px',
        color: '#facc15',
        align: 'center',
        wordWrap: { width: 930 },
      })
      .setOrigin(0.5)
      .setVisible(false);

    this.onHudUpdate = (snap) => this.renderHud(snap);
    this.onHudToast = (payload) => this.showToast(payload.text, payload.color, payload.durationMs);

    this.gameScene.events.on('hud:update', this.onHudUpdate);
    this.gameScene.events.on('hud:toast', this.onHudToast);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      if (this.onHudUpdate) this.gameScene.events.off('hud:update', this.onHudUpdate);
      if (this.onHudToast) this.gameScene.events.off('hud:toast', this.onHudToast);
    });
  }

  private ensurePortraits(snap: HudSnapshot): void {
    const key = `${snap.hero}:${snap.buddyId}:${snap.bossArchetype}`;
    if (this.portraitsReadyFor === key) return;
    this.portraitsReadyFor = key;

    this.heroPortraitWrap?.destroy();
    this.heroPortraitWrap = createPortraitFrame(this, 44, 42, 62, `portrait-hero-${snap.hero}`, 0xfacc15);

    this.buddyPortraitWrap?.destroy();
    this.buddyPortraitWrap = createPortraitFrame(
      this,
      532,
      46,
      54,
      `portrait-buddy-${snap.buddyId}`,
      0x38bdf8,
    );

    this.bossPortraitWrap?.destroy();
    this.bossPortraitWrap = createPortraitFrame(
      this,
      -268,
      0,
      50,
      `portrait-boss-${snap.bossArchetype}`,
      0xef4444,
    );
    this.bossContainer.add(this.bossPortraitWrap);
  }

  private renderHud(snap: HudSnapshot): void {
    this.ensurePortraits(snap);

    const ratio = snap.vitality / snap.maxVitality;
    const lit = Math.ceil(ratio * this.vitalitySegments.length);
    const low = ratio <= 0.25;
    const flash = low && Math.floor(this.time.now / 200) % 2 === 0;

    this.vitalitySegments.forEach((seg, idx) => {
      if (idx < lit) {
        seg.setFillStyle(
          snap.rottenCurseActive
            ? 0xa855f7
            : low
              ? flash
                ? 0xef4444
                : 0xf97316
              : ratio < 0.55
                ? 0xfacc15
                : 0x22c55e,
        );
      } else {
        seg.setFillStyle(0x1e293b);
      }
    });

    this.livesText.setText(`LIVES x${snap.lives}`);
    const badges: string[] = [];
    if (snap.hasSurfboard) badges.push('SURF');
    if (snap.hasArmour) badges.push('SHLD');
    if (snap.hasSteelBoomerang) badges.push('STEEL');
    if (snap.invincibleRatio > 0) badges.push('VEGEMITE!');
    this.gearText.setText(badges.join(' '));

    this.stageText.setText(
      snap.weatherLabel
        ? `${snap.levelName.toUpperCase()} • ${snap.weatherLabel}`
        : snap.levelName.toUpperCase(),
    );

    if (snap.buddyActiveRatio > 0) {
      this.buddyBarFill.setDisplaySize(220 * snap.buddyActiveRatio, 12);
      this.buddyBarFill.setFillStyle(0x4ade80);
      this.buddyLabel.setText(`${snap.buddyName.split(' ')[0].toUpperCase()} ACTIVE!`);
    } else {
      this.buddyBarFill.setDisplaySize(220 * (snap.buddyCharge / 100), 12);
      this.buddyBarFill.setFillStyle(snap.buddyCharge >= 100 ? 0xfacc15 : 0x38bdf8);
      this.buddyLabel.setText(
        snap.buddyCharge >= 100
          ? `SUMMON ${snap.buddyName.split(' ')[0].toUpperCase()} [C]`
          : `MATE ${Math.floor(snap.buddyCharge)}%`,
      );
    }

    this.scoreText.setText(`SCORE ${String(snap.score).padStart(6, '0')}`);
    this.coinText.setText(`$${snap.dollarydoos} DOLLARYDOOS`);

    this.bossContainer.setVisible(snap.bossActive);
    if (snap.bossActive) {
      this.bossNameText.setText(
        `BOSS: ${snap.bossName.toUpperCase()} (${snap.bossHp}/${snap.bossMaxHp})`,
      );
      this.bossBarFill.setDisplaySize(496 * (snap.bossHp / Math.max(1, snap.bossMaxHp)), 16);
    }

    if (snap.paused && !this.pauseOverlay) {
      this.openPauseMenu();
    } else if (!snap.paused && this.pauseOverlay) {
      this.pauseOverlay.destroy();
      this.pauseOverlay = undefined;
    }
  }

  private showToast(text: string, color: string, durationMs: number): void {
    if (this.toastTimer) this.toastTimer.remove(false);
    this.toastPanel.setVisible(true);
    this.toastText.setVisible(true).setText(text).setColor(color);
    this.toastTimer = this.time.delayedCall(durationMs, () => {
      this.toastPanel.setVisible(false);
      this.toastText.setVisible(false);
    });
  }

  private openPauseMenu(): void {
    const overlay = this.add.container(640, 360).setDepth(80);
    const dim = this.add.rectangle(0, 0, 1280, 720, 0x020617, 0.74).setInteractive();
    const box = createArcadePanel(this, 0, 0, 520, 360, {
      fill: 0x0b132b,
      alpha: 0.97,
      border: 0xfacc15,
      accent: 0x92400e,
    });
    const title = this.add
      .text(0, -124, 'SMOKO BREAK (PAUSED)', {
        fontFamily: ARCADE_FONT,
        fontSize: '18px',
        color: '#facc15',
      })
      .setOrigin(0.5);

    const resumeBtn = createArcadeButton(
      this,
      0,
      -42,
      390,
      54,
      'RESUME ADVENTURE [P]',
      () => this.gameScene.togglePause(),
      { fill: 0x15803d, fontSize: '12px' },
    );

    const restartBtn = createArcadeButton(
      this,
      0,
      32,
      390,
      54,
      'RESTART STAGE',
      () => this.gameScene.restartLevel(),
      { fill: 0x1d4ed8, hoverFill: 0x2563eb, fontSize: '12px' },
    );

    const exitBtn = createArcadeButton(
      this,
      0,
      106,
      390,
      54,
      'BACK TO AUSTRALIA MAP',
      () => this.gameScene.exitToMap(),
      { fill: 0x991b1b, hoverFill: 0xb91c1c, fontSize: '12px' },
    );

    overlay.add([dim, box, title, resumeBtn, restartBtn, exitBtn]);
    this.pauseOverlay = overlay;
  }
}
