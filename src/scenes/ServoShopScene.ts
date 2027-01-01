import Phaser from 'phaser';
import { soundEngine } from '../audio/SoundEngine';
import { canPurchaseUpgrade, SERVO_CATALOG } from '../state/GameRules';
import { saveManager } from '../state/SaveManager';
import type { UpgradeId } from '../types/game';

const FONT = '"Courier New", Courier, monospace';

export class ServoShopScene extends Phaser.Scene {
  private returnLevelId?: string;
  private walletText!: Phaser.GameObjects.Text;
  private banterText!: Phaser.GameObjects.Text;
  private cardsContainer!: Phaser.GameObjects.Container;

  constructor() {
    super('ServoShopScene');
  }

  init(data?: { returnLevelId?: string }): void {
    this.returnLevelId = data?.returnLevelId;
  }

  create(): void {
    soundEngine.playMusic('suburbs');

    // Warm Servo / Milk Bar neon interior
    this.add.rectangle(320, 180, 640, 360, 0x172554);
    this.add.rectangle(320, 26, 640, 52, 0x0f172a).setStrokeStyle(3, 0xfacc15);

    this.add.text(18, 8, "BIG DAVE'S SERVO & MILK BAR", {
      fontFamily: FONT,
      fontSize: '17px',
      fontStyle: 'bold',
      color: '#facc15',
    });

    this.walletText = this.add.text(18, 30, '', {
      fontFamily: FONT,
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#4ade80',
    });

    // Back button
    const backBtn = this.add
      .rectangle(560, 26, 130, 30, 0x15803d)
      .setStrokeStyle(2, 0xfacc15)
      .setInteractive({ useHandCursor: true });
    this.add
      .text(560, 26, 'BACK TO MAP [ESC]', {
        fontFamily: FONT,
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5);
    backBtn.on('pointerdown', () => this.goBack());

    this.input.keyboard?.on('keydown-ESC', () => this.goBack());

    // Counter banter banner
    this.add.rectangle(320, 74, 608, 32, 0x1e293b).setStrokeStyle(2, 0x38bdf8);
    this.banterText = this.add
      .text(
        320,
        74,
        '"G\'day legend! Spend your Dollarydoos on proper Aussie gear before the next leg!"',
        {
          fontFamily: FONT,
          fontSize: '10px',
          fontStyle: 'bold',
          color: '#fef08a',
        },
      )
      .setOrigin(0.5);

    this.cardsContainer = this.add.container(0, 0);
    this.renderShopItems();
  }

  private renderShopItems(): void {
    const save = saveManager.getData();
    this.walletText.setText(
      `DOLLARYDOOS: $${save.dollarydoos}   |   LIVES: ${save.lives}   |   OWNED GEAR: ${save.upgrades.length}/5`,
    );

    this.cardsContainer.removeAll(true);

    SERVO_CATALOG.forEach((item, index) => {
      const col = index % 2;
      const row = Math.floor(index / 2);
      const x = 166 + col * 308;
      const y = 138 + row * 82;

      const check = canPurchaseUpgrade(save, item.id);
      const owned = !item.repeatable && save.upgrades.includes(item.id);

      const card = this.add
        .rectangle(x, y, 294, 72, owned ? 0x14532d : 0x0f172a, 0.94)
        .setStrokeStyle(2, owned ? 0x4ade80 : check.allowed ? 0xfacc15 : 0x475569);

      const icon = this.add.sprite(x - 118, y, item.iconKey).setScale(1.4);

      const title = this.add.text(x - 90, y - 28, item.name, {
        fontFamily: FONT,
        fontSize: '11px',
        fontStyle: 'bold',
        color: owned ? '#86efac' : '#facc15',
      });

      const desc = this.add.text(x - 90, y - 12, item.description, {
        fontFamily: FONT,
        fontSize: '9px',
        color: '#e2e8f0',
        wordWrap: { width: 170 },
      });

      const btnX = x + 106;
      const btnColor = owned ? 0x166534 : check.allowed ? 0x15803d : 0x334155;
      const btn = this.add
        .rectangle(btnX, y + 6, 68, 30, btnColor)
        .setStrokeStyle(2, owned ? 0x4ade80 : check.allowed ? 0xfacc15 : 0x64748b)
        .setInteractive({ useHandCursor: check.allowed });

      const btnLabel = this.add
        .text(btnX, y + 6, owned ? 'OWNED' : `$${item.cost}`, {
          fontFamily: FONT,
          fontSize: '11px',
          fontStyle: 'bold',
          color: owned ? '#bbf7d0' : check.allowed ? '#ffffff' : '#94a3b8',
        })
        .setOrigin(0.5);

      btn.on('pointerdown', () => this.tryBuy(item.id, item.aussieQuip));

      this.cardsContainer.add([card, icon, title, desc, btn, btnLabel]);
    });
  }

  private tryBuy(upgradeId: UpgradeId, quip: string): void {
    const result = saveManager.buyUpgrade(upgradeId);
    if (result.ok) {
      soundEngine.playSfx('shop-buy');
      this.banterText.setText(`"Ripper purchase! ${quip}"`);
      this.renderShopItems();
    } else {
      soundEngine.playSfx('hurt');
      this.banterText.setText(`"Sorry mate — ${result.reason ?? 'no can do!'}"`);
    }
  }

  private goBack(): void {
    soundEngine.playSfx('coin');
    this.scene.start('RoadTripMapScene', { selectLevelId: this.returnLevelId });
  }
}
