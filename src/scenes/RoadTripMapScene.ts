import Phaser from 'phaser';
import { soundEngine } from '../audio/SoundEngine';
import {
  ARCADE_FONT,
  createArcadeButton,
  createArcadePanel,
  createPortraitFrame,
} from '../entities/ArcadeUi';
import { isDomModalOrControlFocused } from '../input/InputManager';
import { CAMPAIGN_LEVELS } from '../levels/registry';
import type { LevelDefinition } from '../levels/schema';
import { BUDDY_PROFILES, HERO_PROFILES } from '../state/GameRules';
import { saveManager } from '../state/SaveManager';

export class RoadTripMapScene extends Phaser.Scene {
  private levels: LevelDefinition[] = [];
  private selectedIndex = 0;
  private freeRoamAllUnlocked = false;
  private infoContainer!: Phaser.GameObjects.Container;
  private pinRing!: Phaser.GameObjects.Arc;
  private customLevelListener?: (evt: Event) => void;

  constructor() {
    super('RoadTripMapScene');
  }

  init(data?: { selectLevelId?: string; freeRoam?: boolean }): void {
    if (data?.freeRoam !== undefined) {
      this.freeRoamAllUnlocked = data.freeRoam;
    }
    const customLevels = saveManager.loadCustomLevels();
    this.levels = [...CAMPAIGN_LEVELS, ...customLevels];

    if (data?.selectLevelId) {
      const idx = this.levels.findIndex((l) => l.id === data.selectLevelId);
      if (idx >= 0) {
        this.selectedIndex = idx;
        return;
      }
    }

    const save = saveManager.getData();
    const lastUnlocked = [...this.levels]
      .reverse()
      .find((l) => save.unlockedLevelIds.includes(l.id));
    this.selectedIndex = lastUnlocked ? Math.max(0, this.levels.indexOf(lastUnlocked)) : 0;
  }

  create(): void {
    soundEngine.playMusic('title');
    const save = saveManager.getData();
    const hero = HERO_PROFILES[save.hero];

    // Full-bleed 1280x720 HD Illustrated Sega Overworld Map of Australia & Tasmania!
    this.add.image(640, 360, 'bg-worldmap').setDisplaySize(1280, 720);

    // Top Bevelled Arcade Header Bar
    this.add.rectangle(640, 38, 1280, 76, 0x0b132b, 0.92).setStrokeStyle(3, 0xfacc15);
    createPortraitFrame(this, 44, 38, 56, `portrait-hero-${save.hero}`, 0xfacc15);

    this.add.text(84, 14, 'AUSTRALIA ROAD-TRIP MAP', {
      fontFamily: ARCADE_FONT,
      fontSize: '18px',
      color: '#facc15',
      stroke: '#020617',
      strokeThickness: 5,
    });

    this.add.text(
      84,
      44,
      `HERO: ${hero.name.toUpperCase()}  |  LIVES: x${save.lives}  |  DOLLARYDOOS: $${save.dollarydoos}`,
      {
        fontFamily: ARCADE_FONT,
        fontSize: '11px',
        color: '#86efac',
      },
    );

    // Header Action Buttons
    createArcadeButton(
      this,
      834,
      38,
      196,
      44,
      "BIG DAVE'S SERVO",
      () => {
        soundEngine.playSfx('coin');
        this.scene.start('ServoShopScene', { returnLevelId: this.levels[this.selectedIndex]?.id });
      },
      { fill: 0x15803d, border: 0xfacc15, fontSize: '10px' },
    );

    createArcadeButton(
      this,
      1038,
      38,
      180,
      44,
      '+ CUSTOM LVL',
      () => {
        window.dispatchEvent(new CustomEvent('wonder-mate:open-custom-loader'));
      },
      { fill: 0x4c1d95, hoverFill: 0x6d28d9, border: 0xc084fc, fontSize: '10px' },
    );

    createArcadeButton(
      this,
      1200,
      38,
      116,
      44,
      'TITLE',
      () => {
        this.scene.start('TitleScene');
      },
      { fill: 0x1e293b, hoverFill: 0x334155, border: 0x94a3b8, fontSize: '10px' },
    );

    // Dotted Golden Road-Trip Adventure Route connecting all 6 Australian States!
    const routeGfx = this.add.graphics();
    routeGfx.lineStyle(4, 0xfef08a, 0.85);
    for (let i = 0; i < CAMPAIGN_LEVELS.length - 1; i++) {
      const a = this.toMapCoords(CAMPAIGN_LEVELS[i]);
      const b = this.toMapCoords(CAMPAIGN_LEVELS[i + 1]);
      const steps = 12;
      for (let s = 0; s < steps; s += 2) {
        const t1 = s / steps;
        const t2 = Math.min(1, (s + 1) / steps);
        routeGfx.lineBetween(
          Phaser.Math.Linear(a.x, b.x, t1),
          Phaser.Math.Linear(a.y, b.y, t1),
          Phaser.Math.Linear(a.x, b.x, t2),
          Phaser.Math.Linear(a.y, b.y, t2),
        );
      }
    }

    // Pulsing Golden Ring on Active Destination
    this.pinRing = this.add.circle(0, 0, 22, 0xfacc15, 0.22).setStrokeStyle(4, 0xfacc15);
    this.tweens.add({
      targets: this.pinRing,
      scale: 1.35,
      alpha: 0.45,
      duration: 600,
      yoyo: true,
      repeat: -1,
    });

    // Interactive Map Pins
    this.levels.forEach((lvl, idx) => {
      const pos = this.toMapCoords(lvl);
      const isCustom = !CAMPAIGN_LEVELS.some((c) => c.id === lvl.id);
      const unlocked = this.isLevelUnlocked(lvl);
      const completed = save.completedLevelIds.includes(lvl.id);

      const fill = isCustom
        ? 0xa855f7
        : completed
          ? 0x22c55e
          : unlocked
            ? 0xfacc15
            : 0x475569;

      const pin = this.add
        .circle(pos.x, pos.y, 13, fill)
        .setStrokeStyle(3, 0x0b132b)
        .setInteractive({ useHandCursor: true });

      this.add
        .text(pos.x, pos.y, String(lvl.order), {
          fontFamily: ARCADE_FONT,
          fontSize: '10px',
          color: '#0b132b',
        })
        .setOrigin(0.5);

      const shortLabel = this.getShortPinLabel(lvl);
      const labelBg = this.add
        .rectangle(
          pos.x,
          pos.y - 25,
          Math.max(70, shortLabel.length * 9 + 16),
          20,
          0x0b132b,
          0.88,
        )
        .setStrokeStyle(1, unlocked || isCustom ? 0xfacc15 : 0x475569);
      void labelBg;

      this.add
        .text(pos.x, pos.y - 25, shortLabel, {
          fontFamily: ARCADE_FONT,
          fontSize: '8px',
          color: unlocked || isCustom ? '#ffffff' : '#94a3b8',
        })
        .setOrigin(0.5);

      pin.on('pointerdown', () => {
        soundEngine.playSfx('coin');
        this.selectLevel(idx);
      });
    });

    // Free-Roam All-Access Road-Trip Pass Toggle (bottom-left over compass sea)
    const passLabel = this.freeRoamAllUnlocked
      ? 'ALL-ACCESS PASS: ON (ALL 6 OPEN)'
      : 'UNLOCK ALL 6 STATES (FREE ROAM)';
    createArcadeButton(
      this,
      340,
      676,
      430,
      42,
      passLabel,
      () => {
        soundEngine.playSfx('surfboard');
        this.scene.restart({
          selectLevelId: this.levels[this.selectedIndex]?.id,
          freeRoam: !this.freeRoamAllUnlocked,
        });
      },
      {
        fill: this.freeRoamAllUnlocked ? 0x15803d : 0x0f172a,
        hoverFill: this.freeRoamAllUnlocked ? 0x16a34a : 0x1e293b,
        border: 0x38bdf8,
        fontSize: '10px',
      },
    );

    // Right-Hand HD Regional Postcard Panel (sits cleanly over the open Pacific Ocean!)
    this.infoContainer = this.add.container(1062, 404);
    this.selectLevel(this.selectedIndex);

    // Keyboard Navigation
    this.input.keyboard?.on('keydown-LEFT', () => {
      if (isDomModalOrControlFocused()) return;
      this.stepSelection(-1);
    });
    this.input.keyboard?.on('keydown-UP', () => {
      if (isDomModalOrControlFocused()) return;
      this.stepSelection(-1);
    });
    this.input.keyboard?.on('keydown-RIGHT', () => {
      if (isDomModalOrControlFocused()) return;
      this.stepSelection(1);
    });
    this.input.keyboard?.on('keydown-DOWN', () => {
      if (isDomModalOrControlFocused()) return;
      this.stepSelection(1);
    });
    this.input.keyboard?.on('keydown-ENTER', () => {
      if (isDomModalOrControlFocused()) return;
      this.launchSelectedLevel();
    });
    this.input.keyboard?.on('keydown-SPACE', () => {
      if (isDomModalOrControlFocused()) return;
      this.launchSelectedLevel();
    });

    this.customLevelListener = (evt: Event) => {
      const detail = (evt as CustomEvent<{ levelId?: string; playNow?: boolean }>).detail;
      if (detail?.playNow && detail.levelId) {
        const custom = saveManager.loadCustomLevels().find((l) => l.id === detail.levelId);
        if (custom) {
          this.scene.start('GameScene', { level: custom, isCustom: true });
          return;
        }
      }
      this.scene.restart({
        selectLevelId: detail?.levelId ?? this.levels[this.selectedIndex]?.id,
        freeRoam: this.freeRoamAllUnlocked,
      });
    };
    window.addEventListener('wonder-mate:custom-levels-updated', this.customLevelListener);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      if (this.customLevelListener) {
        window.removeEventListener('wonder-mate:custom-levels-updated', this.customLevelListener);
      }
    });
  }

  private getShortPinLabel(lvl: LevelDefinition): string {
    if (lvl.id === 'level-04-fnq' || lvl.name.toLowerCase().includes('far north')) return 'FNQ REEF';
    if (lvl.name.toLowerCase().includes('uluru')) return 'ULURU';
    if (lvl.name.toLowerCase().includes('tasmania')) return 'TASMANIA';
    if (lvl.name.toLowerCase().includes('perth')) return 'PERTH';
    return lvl.name.split(' ')[0].toUpperCase();
  }

  private toMapCoords(lvl: LevelDefinition): { x: number; y: number } {
    // Keep pins accurately positioned on the 1280x720 bg-worldmap Australia continent, clear of the right-hand Postcard panel (x >= 864)
    return {
      x: Phaser.Math.Clamp(lvl.mapPin.x, 120, 810),
      y: Phaser.Math.Clamp(lvl.mapPin.y, 115, 658),
    };
  }

  private isLevelUnlocked(lvl: LevelDefinition): boolean {
    if (this.freeRoamAllUnlocked) return true;
    const isCustom = !CAMPAIGN_LEVELS.some((c) => c.id === lvl.id);
    if (isCustom) return true;
    return saveManager.getData().unlockedLevelIds.includes(lvl.id);
  }

  private stepSelection(delta: number): void {
    if (this.levels.length === 0) return;
    soundEngine.playSfx('coin');
    const next = (this.selectedIndex + delta + this.levels.length) % this.levels.length;
    this.selectLevel(next);
  }

  private selectLevel(index: number): void {
    this.selectedIndex = Phaser.Math.Clamp(index, 0, this.levels.length - 1);
    const lvl = this.levels[this.selectedIndex];
    if (!lvl) return;

    const pos = this.toMapCoords(lvl);
    this.pinRing.setPosition(pos.x, pos.y);

    this.infoContainer.removeAll(true);

    const save = saveManager.getData();
    const unlocked = this.isLevelUnlocked(lvl);
    const completed = save.completedLevelIds.includes(lvl.id);
    const isCustom = !CAMPAIGN_LEVELS.some((c) => c.id === lvl.id);
    const buddy = BUDDY_PROFILES[lvl.buddy.id];
    const bestScore = save.bestScores[lvl.id];

    const panel = createArcadePanel(this, 0, 0, 396, 566, {
      fill: 0x0b132b,
      alpha: 0.94,
      border: 0xfacc15,
      accent: 0x92400e,
    });

    const tagText = isCustom
      ? 'CUSTOM LEVEL'
      : completed
        ? `STAGE ${lvl.order}  ★ CLEARED`
        : unlocked
          ? `STAGE ${lvl.order}  •  OPEN`
          : `STAGE ${lvl.order}  •  LOCKED`;

    const tag = this.add
      .text(0, -252, tagText, {
        fontFamily: ARCADE_FONT,
        fontSize: '10px',
        color: isCustom ? '#c084fc' : completed ? '#4ade80' : unlocked ? '#facc15' : '#94a3b8',
      })
      .setOrigin(0.5);

    const title = this.add
      .text(0, -218, lvl.name.toUpperCase(), {
        fontFamily: ARCADE_FONT,
        fontSize: '20px',
        color: '#ffffff',
        stroke: '#020617',
        strokeThickness: 5,
      })
      .setOrigin(0.5);

    const sub = this.add
      .text(0, -184, `${lvl.subtitle}\n(${lvl.region})`, {
        fontFamily: ARCADE_FONT,
        fontSize: '9px',
        color: '#7dd3fc',
        align: 'center',
        lineSpacing: 5,
        wordWrap: { width: 356 },
      })
      .setOrigin(0.5);

    const postcard = this.add
      .text(0, -116, lvl.postcardText, {
        fontFamily: '"Courier New", monospace',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#e2e8f0',
        wordWrap: { width: 354 },
        align: 'center',
        lineSpacing: 4,
      })
      .setOrigin(0.5);

    // Regional Cameo Buddy HD Portrait Box
    const buddyBox = this.add.rectangle(0, -14, 358, 108, 0x1e293b, 0.94).setStrokeStyle(2, 0x38bdf8);
    const buddyPortrait = createPortraitFrame(
      this,
      -126,
      -14,
      82,
      `portrait-${buddy.spriteKey}`,
      0x38bdf8,
    );
    const buddyHeader = this.add.text(-72, -52, `MATE: ${lvl.buddy.name}`, {
      fontFamily: ARCADE_FONT,
      fontSize: '9px',
      color: buddy.accentColor,
      wordWrap: { width: 244 },
    });
    const buddyAbility = this.add.text(-72, -26, buddy.abilityLabel, {
      fontFamily: '"Courier New", monospace',
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#ffffff',
      wordWrap: { width: 244 },
    });
    const buddyQuip = this.add.text(-72, 2, `"${lvl.buddy.quip}"`, {
      fontFamily: '"Courier New", monospace',
      fontSize: '12px',
      color: '#cbd5e1',
      wordWrap: { width: 244 },
    });

    // Boss HD Portrait Box
    const bossBox = this.add.rectangle(0, 106, 358, 96, 0x26121b, 0.94).setStrokeStyle(2, 0xef4444);
    const bossPortrait = createPortraitFrame(
      this,
      -126,
      106,
      76,
      `portrait-boss-${lvl.boss.archetype}`,
      0xef4444,
    );
    const bossHeader = this.add.text(-72, 74, `BOSS: ${lvl.boss.name.toUpperCase()}`, {
      fontFamily: ARCADE_FONT,
      fontSize: '10px',
      color: '#fca5a5',
      wordWrap: { width: 244 },
    });
    const bossTitle = this.add.text(-72, 102, lvl.boss.title, {
      fontFamily: '"Courier New", monospace',
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#fef08a',
      wordWrap: { width: 244 },
    });

    const scoreLine = this.add
      .text(
        0,
        180,
        bestScore
          ? `BEST: ${bestScore} PTS  •  ${save.bestTimes[lvl.id] ?? '--'}s`
          : 'NOT YET CLEARED',
        {
          fontFamily: ARCADE_FONT,
          fontSize: '10px',
          color: '#fde047',
        },
      )
      .setOrigin(0.5);

    const playBtn = createArcadeButton(
      this,
      0,
      234,
      336,
      54,
      unlocked ? 'HIT THE ROAD! [ENTER]' : 'CLEAR PREVIOUS STAGE',
      () => this.launchSelectedLevel(),
      {
        fill: 0x15803d,
        hoverFill: 0x16a34a,
        border: 0xfacc15,
        fontSize: '12px',
        disabled: !unlocked,
      },
    );

    this.infoContainer.add([
      panel,
      tag,
      title,
      sub,
      postcard,
      buddyBox,
      buddyPortrait,
      buddyHeader,
      buddyAbility,
      buddyQuip,
      bossBox,
      bossPortrait,
      bossHeader,
      bossTitle,
      scoreLine,
      playBtn,
    ]);
  }

  private launchSelectedLevel(): void {
    const lvl = this.levels[this.selectedIndex];
    if (!lvl || !this.isLevelUnlocked(lvl)) {
      soundEngine.playSfx('hurt');
      return;
    }
    const isCustom = !CAMPAIGN_LEVELS.some((c) => c.id === lvl.id);
    soundEngine.unlock();
    soundEngine.playSfx('surfboard');
    this.scene.start('GameScene', { level: lvl, isCustom });
  }
}
