import Phaser from 'phaser';
import { soundEngine } from '../audio/SoundEngine';
import { isDomModalOrControlFocused } from '../input/InputManager';
import { CAMPAIGN_LEVELS } from '../levels/registry';
import type { LevelDefinition } from '../levels/schema';
import { BUDDY_PROFILES, HERO_PROFILES } from '../state/GameRules';
import { saveManager } from '../state/SaveManager';

const FONT = '"Courier New", Courier, monospace';

export class RoadTripMapScene extends Phaser.Scene {
  private levels: LevelDefinition[] = [];
  private selectedIndex = 0;
  private freeRoamAllUnlocked = false;
  private infoContainer!: Phaser.GameObjects.Container;
  private pinSprites: Phaser.GameObjects.Arc[] = [];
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

    // Default to the furthest unlocked campaign level
    const save = saveManager.getData();
    const lastUnlocked = [...this.levels]
      .reverse()
      .find((l) => save.unlockedLevelIds.includes(l.id));
    this.selectedIndex = lastUnlocked
      ? Math.max(0, this.levels.indexOf(lastUnlocked))
      : 0;
  }

  create(): void {
    soundEngine.playMusic('title');
    const save = saveManager.getData();

    // Ocean background
    this.add.rectangle(320, 180, 640, 360, 0x0c4a6e);

    // Subtle pixel sea wave accents
    const seaGfx = this.add.graphics();
    seaGfx.lineStyle(2, 0x0284c7, 0.55);
    for (let y = 52; y < 340; y += 36) {
      for (let x = 24; x < 620; x += 88) {
        seaGfx.lineBetween(x, y, x + 22, y);
        seaGfx.lineBetween(x + 26, y + 4, x + 40, y + 4);
      }
    }

    // Header Bar
    this.add.rectangle(320, 22, 640, 44, 0x0f172a, 0.94).setStrokeStyle(2, 0xfacc15);
    this.add.text(14, 10, 'AUSTRALIA ROAD-TRIP MAP', {
      fontFamily: FONT,
      fontSize: '15px',
      fontStyle: 'bold',
      color: '#facc15',
    });

    const hero = HERO_PROFILES[save.hero];
    this.add.text(
      14,
      27,
      `HERO: ${hero.name.toUpperCase()}  |  LIVES: ${save.lives}  |  DOLLARYDOOS: $${save.dollarydoos}`,
      {
        fontFamily: FONT,
        fontSize: '10px',
        color: '#86efac',
      },
    );

    // Top-right action buttons
    this.createMiniBtn(418, 22, 92, 26, 'SERVO SHOP', 0x15803d, 0xfacc15, () => {
      soundEngine.playSfx('coin');
      this.scene.start('ServoShopScene', { returnLevelId: this.levels[this.selectedIndex]?.id });
    });

    this.createMiniBtn(516, 22, 90, 26, '+ CUSTOM LVL', 0x4c1d95, 0xc084fc, () => {
      window.dispatchEvent(new CustomEvent('wonder-mate:open-custom-loader'));
    });

    this.createMiniBtn(598, 22, 64, 26, 'TITLE', 0x1e293b, 0x94a3b8, () => {
      this.scene.start('TitleScene');
    });

    // Draw Stylized Pixel Silhouette of Australia + Tasmania (left-center map area)
    this.drawAustraliaContinent();

    // Draw Dotted Road-Trip Route between campaign pins
    const routeGfx = this.add.graphics();
    routeGfx.lineStyle(2, 0xfef08a, 0.75);
    for (let i = 0; i < CAMPAIGN_LEVELS.length - 1; i++) {
      const a = this.toMapCoords(CAMPAIGN_LEVELS[i]);
      const b = this.toMapCoords(CAMPAIGN_LEVELS[i + 1]);
      const steps = 10;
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

    // Selection pulsing ring
    this.pinRing = this.add.circle(0, 0, 11, 0xfacc15, 0.2).setStrokeStyle(2, 0xfacc15);
    this.tweens.add({
      targets: this.pinRing,
      scale: 1.35,
      alpha: 0.45,
      duration: 650,
      yoyo: true,
      repeat: -1,
    });

    // Place Interactive Level Pins
    this.pinSprites = [];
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
        .circle(pos.x, pos.y, 7, fill)
        .setStrokeStyle(2, 0x0f172a)
        .setInteractive({ useHandCursor: true });

      this.add
        .text(pos.x, pos.y - 13, `${lvl.order}. ${lvl.name.split(' ')[0]}`, {
          fontFamily: FONT,
          fontSize: '9px',
          fontStyle: 'bold',
          color: unlocked || isCustom ? '#ffffff' : '#94a3b8',
          stroke: '#0f172a',
          strokeThickness: 3,
        })
        .setOrigin(0.5);

      pin.on('pointerdown', () => {
        soundEngine.playSfx('coin');
        this.selectLevel(idx);
      });

      this.pinSprites.push(pin);
    });

    // Free-Roam All-Access Road-Trip Pass Toggle (bottom-left of map)
    const passLabel = this.freeRoamAllUnlocked
      ? 'ALL-ACCESS PASS: ON (ALL 6 OPEN)'
      : 'UNLOCK ALL 6 STATES (FREE ROAM)';
    this.createMiniBtn(
      174,
      334,
      268,
      24,
      passLabel,
      this.freeRoamAllUnlocked ? 0x15803d : 0x1e293b,
      0x38bdf8,
      () => {
        soundEngine.playSfx('surfboard');
        this.scene.restart({
          selectLevelId: this.levels[this.selectedIndex]?.id,
          freeRoam: !this.freeRoamAllUnlocked,
        });
      },
    );

    // Right-hand Postcard Info Panel
    this.infoContainer = this.add.container(492, 196);
    this.selectLevel(this.selectedIndex);

    // Keyboard navigation (ignored while a modal dialog or toolbar button holds focus)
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

    // Refresh map if user adds/deletes a custom level via the HTML modal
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

  private toMapCoords(lvl: LevelDefinition): { x: number; y: number } {
    // Project schema mapPin (160..480, 80..300) into the left-hand Australia canvas (30..335, 65..310)
    const x = Phaser.Math.Clamp(((lvl.mapPin.x - 140) / 360) * 290 + 34, 34, 330);
    const y = Phaser.Math.Clamp(((lvl.mapPin.y - 70) / 240) * 225 + 68, 68, 305);
    return { x, y };
  }

  private drawAustraliaContinent(): void {
    const gfx = this.add.graphics();
    // Stylized mainland polygon shifted into x: 30..335, y: 65..285
    const mainland = [
      new Phaser.Geom.Point(108, 118), // Kimberley
      new Phaser.Geom.Point(154, 92), // Top End / Darwin
      new Phaser.Geom.Point(186, 112), // Gulf
      new Phaser.Geom.Point(228, 76), // Cape York (FNQ)
      new Phaser.Geom.Point(278, 128), // QLD coast
      new Phaser.Geom.Point(298, 174), // Brisbane
      new Phaser.Geom.Point(286, 224), // Sydney
      new Phaser.Geom.Point(248, 254), // Melbourne
      new Phaser.Geom.Point(202, 238), // Adelaide
      new Phaser.Geom.Point(145, 226), // Nullarbor
      new Phaser.Geom.Point(72, 240), // SW WA
      new Phaser.Geom.Point(56, 198), // Perth
      new Phaser.Geom.Point(68, 152), // Pilbara
    ];

    // Drop shadow
    gfx.fillStyle(0x082f49, 0.7);
    gfx.fillPoints(
      mainland.map((p) => new Phaser.Geom.Point(p.x + 5, p.y + 6)),
      true,
    );

    // Ochre Outback fill
    gfx.fillStyle(0xd97706, 1);
    gfx.lineStyle(3, 0xfef08a, 1);
    gfx.fillPoints(mainland, true);
    gfx.strokePoints(mainland, true);

    // Coastal green belt accent on east coast
    gfx.fillStyle(0x16a34a, 0.55);
    gfx.fillEllipse(265, 185, 42, 110);

    // Red Centre highlight around Uluru
    gfx.fillStyle(0xb91c1c, 0.5);
    gfx.fillCircle(170, 174, 34);

    // Tasmania island
    const tassie = [
      new Phaser.Geom.Point(238, 272),
      new Phaser.Geom.Point(266, 274),
      new Phaser.Geom.Point(254, 300),
      new Phaser.Geom.Point(240, 294),
    ];
    gfx.fillStyle(0x15803d, 1);
    gfx.lineStyle(2, 0xfef08a, 1);
    gfx.fillPoints(tassie, true);
    gfx.strokePoints(tassie, true);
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

    const panel = this.add.rectangle(0, 0, 276, 286, 0x0f172a, 0.94).setStrokeStyle(3, 0xfacc15);

    const tagText = isCustom
      ? 'CUSTOM LEVEL'
      : completed
        ? `STAGE ${lvl.order}  ★ CLEARED`
        : unlocked
          ? `STAGE ${lvl.order}  •  OPEN`
          : `STAGE ${lvl.order}  •  LOCKED`;

    const tag = this.add
      .text(0, -126, tagText, {
        fontFamily: FONT,
        fontSize: '10px',
        fontStyle: 'bold',
        color: isCustom ? '#c084fc' : completed ? '#4ade80' : unlocked ? '#facc15' : '#94a3b8',
      })
      .setOrigin(0.5);

    const title = this.add
      .text(0, -104, lvl.name.toUpperCase(), {
        fontFamily: FONT,
        fontSize: '17px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5);

    const sub = this.add
      .text(0, -84, `${lvl.subtitle} (${lvl.region})`, {
        fontFamily: FONT,
        fontSize: '9px',
        color: '#7dd3fc',
        wordWrap: { width: 256 },
        align: 'center',
      })
      .setOrigin(0.5);

    const postcard = this.add
      .text(0, -42, lvl.postcardText, {
        fontFamily: FONT,
        fontSize: '10px',
        color: '#e2e8f0',
        wordWrap: { width: 252 },
        align: 'center',
      })
      .setOrigin(0.5);

    // Regional Buddy Preview Box
    const buddyBox = this.add.rectangle(0, 18, 250, 56, 0x1e293b, 0.95).setStrokeStyle(1, 0x38bdf8);
    const buddySprite = this.add.sprite(-96, 18, `${buddy.spriteKey}-0`).setScale(1.3);
    buddySprite.play(`anim-${buddy.spriteKey}`);

    const buddyHeader = this.add.text(-68, -4, `MATE: ${lvl.buddy.name}`, {
      fontFamily: FONT,
      fontSize: '10px',
      fontStyle: 'bold',
      color: buddy.accentColor,
    });
    const buddyAbility = this.add.text(-68, 10, buddy.abilityLabel, {
      fontFamily: FONT,
      fontSize: '9px',
      color: '#f8fafc',
    });
    const buddyQuip = this.add.text(-68, 24, `"${lvl.buddy.quip}"`, {
      fontFamily: FONT,
      fontSize: '8px',
      color: '#cbd5e1',
      wordWrap: { width: 185 },
    });

    // Boss & Best Score Info
    const bossLine = this.add
      .text(0, 62, `BOSS: ${lvl.boss.name} — ${lvl.boss.title}`, {
        fontFamily: FONT,
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#fca5a5',
        wordWrap: { width: 254 },
        align: 'center',
      })
      .setOrigin(0.5);

    const scoreLine = this.add
      .text(
        0,
        82,
        bestScore ? `BEST SCORE: ${bestScore}  •  BEST TIME: ${save.bestTimes[lvl.id] ?? '--'}s` : 'NOT YET CLEARED',
        {
          fontFamily: FONT,
          fontSize: '9px',
          color: '#fde047',
        },
      )
      .setOrigin(0.5);

    // Play Button
    const playFill = unlocked ? 0x15803d : 0x334155;
    const playBorder = unlocked ? 0xfacc15 : 0x64748b;
    const playRect = this.add
      .rectangle(0, 114, 220, 34, playFill)
      .setStrokeStyle(2, playBorder)
      .setInteractive({ useHandCursor: unlocked });
    const playLabel = this.add
      .text(0, 114, unlocked ? 'HIT THE ROAD! [ENTER]' : 'CLEAR PREVIOUS STAGE', {
        fontFamily: FONT,
        fontSize: '12px',
        fontStyle: 'bold',
        color: unlocked ? '#ffffff' : '#94a3b8',
      })
      .setOrigin(0.5);

    if (unlocked) {
      playRect.on('pointerover', () => playRect.setScale(1.03));
      playRect.on('pointerout', () => playRect.setScale(1));
      playRect.on('pointerdown', () => this.launchSelectedLevel());
    }

    this.infoContainer.add([
      panel,
      tag,
      title,
      sub,
      postcard,
      buddyBox,
      buddySprite,
      buddyHeader,
      buddyAbility,
      buddyQuip,
      bossLine,
      scoreLine,
      playRect,
      playLabel,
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

  private createMiniBtn(
    x: number,
    y: number,
    w: number,
    h: number,
    label: string,
    fill: number,
    border: number,
    onClick: () => void,
  ): void {
    const rect = this.add
      .rectangle(x, y, w, h, fill)
      .setStrokeStyle(2, border)
      .setInteractive({ useHandCursor: true });
    this.add
      .text(x, y, label, {
        fontFamily: FONT,
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5);
    rect.on('pointerdown', onClick);
  }
}
