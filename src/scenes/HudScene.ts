import Phaser from 'phaser';
import { soundEngine } from '../audio/SoundEngine';
import { saveManager } from '../state/SaveManager';
import type { HudSnapshot } from '../types/game';
import type { GameScene } from './GameScene';

const FONT = '"Courier New", Courier, monospace';

export class HudScene extends Phaser.Scene {
  private gameScene!: GameScene;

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

  private toastBg!: Phaser.GameObjects.Rectangle;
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
  }

  create(): void {
    // Top translucent arcade HUD bar
    this.add.rectangle(320, 20, 640, 40, 0x0f172a, 0.84).setStrokeStyle(1, 0x334155);

    // Classic Wonder Boy segmented Tucker / Vitality bar (12 chunky segments)
    this.add.text(10, 5, 'TUCKER', {
      fontFamily: FONT,
      fontSize: '9px',
      fontStyle: 'bold',
      color: '#facc15',
    });

    this.vitalitySegments = [];
    for (let i = 0; i < 12; i++) {
      const seg = this.add
        .rectangle(14 + i * 11, 24, 9, 12, 0x22c55e)
        .setStrokeStyle(1, 0x0f172a);
      this.vitalitySegments.push(seg);
    }

    // Lives & Gear badges
    this.livesText = this.add.text(154, 5, 'LIVES x3', {
      fontFamily: FONT,
      fontSize: '10px',
      fontStyle: 'bold',
      color: '#fca5a5',
    });

    this.gearText = this.add.text(154, 21, '', {
      fontFamily: FONT,
      fontSize: '9px',
      fontStyle: 'bold',
      color: '#38bdf8',
    });

    // Center Stage & Buddy Meter
    this.stageText = this.add
      .text(322, 5, 'SYDNEY', {
        fontFamily: FONT,
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5, 0);

    this.add.rectangle(322, 26, 122, 10, 0x1e293b).setStrokeStyle(1, 0x38bdf8);
    this.buddyBarFill = this.add
      .rectangle(262, 26, 120, 8, 0x38bdf8)
      .setOrigin(0, 0.5);
    this.buddyLabel = this.add
      .text(322, 26, 'MATE [C]', {
        fontFamily: FONT,
        fontSize: '8px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5);

    // Right Score, Dollarydoos, and Quick Pause/Mute buttons
    this.scoreText = this.add.text(404, 5, 'SCORE 000000', {
      fontFamily: FONT,
      fontSize: '10px',
      fontStyle: 'bold',
      color: '#fef08a',
    });

    this.coinText = this.add.text(404, 21, '$0 DOLLARYDOOS', {
      fontFamily: FONT,
      fontSize: '9px',
      fontStyle: 'bold',
      color: '#4ade80',
    });

    // Quick Pause Button
    const pauseBtn = this.add
      .rectangle(586, 20, 44, 24, 0x1e293b)
      .setStrokeStyle(1, 0xfacc15)
      .setInteractive({ useHandCursor: true });
    this.add
      .text(586, 20, 'II', {
        fontFamily: FONT,
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#facc15',
      })
      .setOrigin(0.5);
    pauseBtn.on('pointerdown', () => this.gameScene.togglePause());

    // Quick Mute Button
    const muteBtn = this.add
      .rectangle(624, 20, 24, 24, 0x1e293b)
      .setStrokeStyle(1, 0x94a3b8)
      .setInteractive({ useHandCursor: true });
    const muteLabel = this.add
      .text(624, 20, soundEngine.isMuted() ? 'X' : '♪', {
        fontFamily: FONT,
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5);
    muteBtn.on('pointerdown', () => {
      const nextMuted = !soundEngine.isMuted();
      saveManager.updateSettings({ muted: nextMuted });
      soundEngine.setSettings(nextMuted);
      muteLabel.setText(nextMuted ? 'X' : '♪');
    });

    // Boss HP Bar (hidden until boss fight starts)
    this.bossContainer = this.add.container(320, 56).setVisible(false);
    const bossBg = this.add.rectangle(0, 0, 320, 22, 0x0f172a, 0.92).setStrokeStyle(2, 0xef4444);
    this.bossBarFill = this.add.rectangle(-154, 4, 308, 8, 0xef4444).setOrigin(0, 0.5);
    this.bossNameText = this.add
      .text(0, -6, 'BOSS', {
        fontFamily: FONT,
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#fca5a5',
      })
      .setOrigin(0.5);
    this.bossContainer.add([bossBg, this.bossBarFill, this.bossNameText]);

    // Aussie Speech Bubble Toast (bottom-center above ground)
    this.toastBg = this.add
      .rectangle(320, 338, 560, 26, 0x0f172a, 0.92)
      .setStrokeStyle(2, 0xfacc15)
      .setVisible(false);
    this.toastText = this.add
      .text(320, 338, '', {
        fontFamily: FONT,
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#facc15',
      })
      .setOrigin(0.5)
      .setVisible(false);

    // Subscribe to GameScene HUD events
    this.onHudUpdate = (snap) => this.renderHud(snap);
    this.onHudToast = (payload) => this.showToast(payload.text, payload.color, payload.durationMs);

    this.gameScene.events.on('hud:update', this.onHudUpdate);
    this.gameScene.events.on('hud:toast', this.onHudToast);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      if (this.onHudUpdate) this.gameScene.events.off('hud:update', this.onHudUpdate);
      if (this.onHudToast) this.gameScene.events.off('hud:toast', this.onHudToast);
    });
  }

  private renderHud(snap: HudSnapshot): void {
    // Vitality segments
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
      this.buddyBarFill.setDisplaySize(120 * snap.buddyActiveRatio, 8);
      this.buddyBarFill.setFillStyle(0x4ade80);
      this.buddyLabel.setText(`${snap.buddyName.split(' ')[0].toUpperCase()} ACTIVE!`);
    } else {
      this.buddyBarFill.setDisplaySize(120 * (snap.buddyCharge / 100), 8);
      this.buddyBarFill.setFillStyle(snap.buddyCharge >= 100 ? 0xfacc15 : 0x38bdf8);
      this.buddyLabel.setText(
        snap.buddyCharge >= 100 ? `SUMMON ${snap.buddyName.split(' ')[0].toUpperCase()} [C]` : `MATE ${Math.floor(snap.buddyCharge)}%`,
      );
    }

    this.scoreText.setText(`SCORE ${String(snap.score).padStart(6, '0')}`);
    this.coinText.setText(`$${snap.dollarydoos} DOLLARYDOOS`);

    // Boss HP Bar
    this.bossContainer.setVisible(snap.bossActive);
    if (snap.bossActive) {
      this.bossNameText.setText(`BOSS: ${snap.bossName.toUpperCase()} (${snap.bossHp}/${snap.bossMaxHp})`);
      this.bossBarFill.setDisplaySize(308 * (snap.bossHp / Math.max(1, snap.bossMaxHp)), 8);
    }

    // Pause Overlay sync
    if (snap.paused && !this.pauseOverlay) {
      this.openPauseMenu();
    } else if (!snap.paused && this.pauseOverlay) {
      this.pauseOverlay.destroy();
      this.pauseOverlay = undefined;
    }
  }

  private showToast(text: string, color: string, durationMs: number): void {
    if (this.toastTimer) this.toastTimer.remove(false);
    this.toastBg.setVisible(true);
    this.toastText.setVisible(true).setText(text).setColor(color);
    this.toastTimer = this.time.delayedCall(durationMs, () => {
      this.toastBg.setVisible(false);
      this.toastText.setVisible(false);
    });
  }

  private openPauseMenu(): void {
    const overlay = this.add.container(320, 180).setDepth(80);
    const dim = this.add.rectangle(0, 0, 640, 360, 0x020617, 0.72).setInteractive();
    const box = this.add.rectangle(0, 0, 290, 210, 0x0f172a, 0.96).setStrokeStyle(3, 0xfacc15);
    const title = this.add
      .text(0, -78, 'SMOKO BREAK (PAUSED)', {
        fontFamily: FONT,
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#facc15',
      })
      .setOrigin(0.5);

    const items: Phaser.GameObjects.GameObject[] = [dim, box, title];

    const buttons: Array<{ y: number; label: string; fill: number; cb: () => void }> = [
      { y: -32, label: 'RESUME ADVENTURE [P]', fill: 0x15803d, cb: () => this.gameScene.togglePause() },
      { y: 12, label: 'RESTART STAGE', fill: 0x1d4ed8, cb: () => this.gameScene.restartLevel() },
      { y: 56, label: 'BACK TO AUSTRALIA MAP', fill: 0x991b1b, cb: () => this.gameScene.exitToMap() },
    ];

    for (const b of buttons) {
      const rect = this.add
        .rectangle(0, b.y, 224, 32, b.fill)
        .setStrokeStyle(2, 0xfacc15)
        .setInteractive({ useHandCursor: true });
      const lbl = this.add
        .text(0, b.y, b.label, {
          fontFamily: FONT,
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#ffffff',
        })
        .setOrigin(0.5);
      rect.on('pointerdown', b.cb);
      items.push(rect, lbl);
    }

    overlay.add(items);
    this.pauseOverlay = overlay;
  }
}
