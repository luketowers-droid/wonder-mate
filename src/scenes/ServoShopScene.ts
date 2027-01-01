import Phaser from 'phaser';
import { soundEngine } from '../audio/SoundEngine';
import { ARCADE_FONT, createArcadeButton, createArcadePanel } from '../entities/ArcadeUi';
import { canPurchaseUpgrade, SERVO_CATALOG } from '../state/GameRules';
import { saveManager } from '../state/SaveManager';
import type { UpgradeId } from '../types/game';

interface ServoSceneData {
  returnLevelId?: string;
  inLevel?: boolean;
  shopName?: string;
  onExitInLevel?: () => void;
}

export class ServoShopScene extends Phaser.Scene {
  private sceneData: ServoSceneData = {};
  private walletText!: Phaser.GameObjects.Text;
  private banterText!: Phaser.GameObjects.Text;
  private cardsContainer!: Phaser.GameObjects.Container;

  constructor() {
    super('ServoShopScene');
  }

  init(data?: ServoSceneData): void {
    this.sceneData = data ?? {};
  }

  create(): void {
    if (!this.sceneData.inLevel) {
      soundEngine.playMusic('suburbs');
    }

    // Full-bleed 1280x720 HD 16-bit Cozy Aussie Servo & Milk Bar Interior (Big Dave behind counter on left!)
    this.add.image(640, 360, 'bg-servo-interior').setDisplaySize(1280, 720);

    // Top Header Plaque
    this.add.rectangle(640, 42, 1280, 84, 0x0b132b, 0.92).setStrokeStyle(3, 0xfacc15);

    const shopHeading = (this.sceneData.shopName ?? "BIG DAVE'S SERVO & MILK BAR").toUpperCase();
    this.add.text(28, 14, shopHeading, {
      fontFamily: ARCADE_FONT,
      fontSize: '20px',
      color: '#facc15',
      stroke: '#020617',
      strokeThickness: 5,
    });

    this.walletText = this.add.text(28, 48, '', {
      fontFamily: ARCADE_FONT,
      fontSize: '12px',
      color: '#4ade80',
    });

    createArcadeButton(
      this,
      1112,
      42,
      276,
      46,
      this.sceneData.inLevel ? 'BACK TO LEVEL [ESC]' : 'BACK TO MAP [ESC]',
      () => this.goBack(),
      { fill: 0x15803d, hoverFill: 0x16a34a, border: 0xfacc15, fontSize: '11px' },
    );

    this.input.keyboard?.on('keydown-ESC', () => this.goBack());

    // Big Dave's Speech Bubble positioned cleanly over the bottom-left wooden counter!
    createArcadePanel(this, 270, 622, 496, 126, {
      fill: 0x0b132b,
      alpha: 0.94,
      border: 0x38bdf8,
      accent: 0x1e3a8a,
    });

    this.add.text(44, 574, 'BIG DAVE SAYS:', {
      fontFamily: ARCADE_FONT,
      fontSize: '10px',
      color: '#38bdf8',
    });

    this.banterText = this.add.text(
      44,
      598,
      '"G\'day legend! Spend your Dollarydoos on proper Aussie gear before heading out!"',
      {
        fontFamily: '"Courier New", monospace',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#fef08a',
        wordWrap: { width: 452 },
        lineSpacing: 4,
      },
    );

    this.cardsContainer = this.add.container(0, 0);
    this.renderShopItems();
  }

  private renderShopItems(): void {
    const save = saveManager.getData();
    this.walletText.setText(
      `DOLLARYDOOS: $${save.dollarydoos}   |   LIVES: x${save.lives}   |   GEAR: ${save.upgrades.length}/5`,
    );

    this.cardsContainer.removeAll(true);

    // Arrange 6 gear plaques neatly on the darker right-hand wall (x: 560..1240) so Big Dave shines on the left!
    SERVO_CATALOG.forEach((item, index) => {
      const x = 900;
      const y = 148 + index * 94;

      const check = canPurchaseUpgrade(save, item.id);
      const owned = !item.repeatable && save.upgrades.includes(item.id);

      const card = createArcadePanel(this, x, y, 688, 82, {
        fill: owned ? 0x14532d : 0x0b132b,
        alpha: 0.94,
        border: owned ? 0x4ade80 : check.allowed ? 0xfacc15 : 0x475569,
        accent: owned ? 0x166534 : 0x78350f,
      });

      const iconBg = this.add
        .rectangle(x - 294, y, 58, 58, 0x1e293b)
        .setStrokeStyle(2, owned ? 0x4ade80 : 0xfacc15);
      const icon = this.add.sprite(x - 294, y, item.iconKey);
      const scale = Math.min(46 / icon.width, 46 / icon.height);
      icon.setScale(scale);

      const title = this.add.text(x - 250, y - 28, item.name.toUpperCase(), {
        fontFamily: ARCADE_FONT,
        fontSize: '12px',
        color: owned ? '#86efac' : '#facc15',
      });

      const desc = this.add.text(x - 250, y - 4, item.description, {
        fontFamily: '"Courier New", monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#e2e8f0',
        wordWrap: { width: 420 },
      });

      const buyBtn = createArcadeButton(
        this,
        x + 266,
        y,
        122,
        48,
        owned ? 'OWNED' : `$${item.cost}`,
        () => this.tryBuy(item.id, item.aussieQuip),
        {
          fill: owned ? 0x166534 : 0x15803d,
          hoverFill: 0x16a34a,
          border: owned ? 0x4ade80 : 0xfacc15,
          fontSize: '12px',
          disabled: owned || !check.allowed,
        },
      );

      this.cardsContainer.add([card, iconBg, icon, title, desc, buyBtn]);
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
    soundEngine.playSfx('door-enter');
    if (this.sceneData.inLevel) {
      this.sceneData.onExitInLevel?.();
      this.scene.stop();
      return;
    }
    this.scene.start('RoadTripMapScene', { selectLevelId: this.sceneData.returnLevelId });
  }
}
