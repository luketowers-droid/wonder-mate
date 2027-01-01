import Phaser from 'phaser';
import { soundEngine } from '../audio/SoundEngine';
import { ARCADE_FONT } from '../entities/ArcadeUi';
import { BossController } from '../entities/BossController';
import { EnemyManager } from '../entities/EnemyManager';
import { InputManager } from '../input/InputManager';
import { HD_VIEW_HEIGHT, HD_VIEW_WIDTH, toHdLevel } from '../levels/hdTransform';
import type { LevelDefinition } from '../levels/schema';
import {
  applySnackVitality,
  BUDDY_PROFILES,
  calculateVitalityDrain,
  getBoomerangStats,
  MAX_VITALITY,
  SNACK_CONFIG,
} from '../state/GameRules';
import { saveManager } from '../state/SaveManager';
import type {
  BuddyId,
  EggRewardType,
  HeroId,
  HudSnapshot,
  LevelClearPayload,
  SnackType,
} from '../types/game';

interface MovingPlatformRef {
  sprite: Phaser.GameObjects.TileSprite;
  body: Phaser.Physics.Arcade.Body;
  originX: number;
  originY: number;
  axis: 'x' | 'y';
  range: number;
  speed: number;
  phase: number;
  lastX: number;
  lastY: number;
}

interface BoomerangEntity {
  sprite: Phaser.Physics.Arcade.Sprite;
  startX: number;
  dir: number;
  maxDistance: number;
  speed: number;
  damage: number;
  returning: boolean;
  ageMs: number;
}

interface EggEntity {
  sprite: Phaser.Physics.Arcade.Sprite;
  reward: EggRewardType;
  hits: number;
  opened: boolean;
}

interface ShopDoorEntity {
  x: number;
  y: number;
  label: string;
  prompt: Phaser.GameObjects.Text;
}

interface SecretBlockEntity {
  x: number;
  y: number;
  reward: 'coin-fountain' | 'pavlova' | 'dollarydoo-stash';
  sprite: Phaser.GameObjects.Sprite;
  revealed: boolean;
}

export class GameScene extends Phaser.Scene {
  private level!: LevelDefinition;
  private isCustom = false;
  private heroId: HeroId = 'jacko';

  private inputManager!: InputManager;
  private player!: Phaser.Physics.Arcade.Sprite;
  private surfboardOverlay?: Phaser.GameObjects.Sprite;
  private facing = 1;
  private wasOnGround = false;

  // Parallax backdrop
  private hdBackdrop!: Phaser.GameObjects.Image;

  // Groups & Modular Controllers
  private staticPlatforms!: Phaser.Physics.Arcade.StaticGroup;
  private springPlatforms!: Phaser.Physics.Arcade.StaticGroup;
  private movingPlatforms: MovingPlatformRef[] = [];
  private waterHazards!: Phaser.Physics.Arcade.StaticGroup;
  private spikeHazards!: Phaser.Physics.Arcade.StaticGroup;
  private pickupsGroup!: Phaser.Physics.Arcade.Group;
  private rollingBoulders!: Phaser.Physics.Arcade.Group;

  private enemyManager!: EnemyManager;
  private bossController!: BossController;

  private eggs: EggEntity[] = [];
  private boomerangs: BoomerangEntity[] = [];
  private checkpoints: Array<{
    sprite: Phaser.GameObjects.Sprite;
    x: number;
    y: number;
    label: string;
    activated: boolean;
  }> = [];
  private shopDoors: ShopDoorEntity[] = [];
  private secretBlocks: SecretBlockEntity[] = [];
  private signposts: Array<{ x: number; text: string; shown: boolean }> = [];
  private spawners: Array<{ x: number; y: number; intervalMs: number; speed: number; timer: number }> =
    [];

  // Player state
  private vitality = MAX_VITALITY;
  private lives = 3;
  private score = 0;
  private dollarydoosCollected = 0;
  private elapsedSec = 0;
  private tookDamage = false;
  private hasSurfboard = false;
  private hasArmour = false;
  private hasSteelBoomerang = false;
  private hasDoublePluggers = false;
  private hasEskyPouch = false;

  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private airJumpsUsed = 0;
  private throwCooldownTimer = 0;
  private hurtInvulnTimer = 0;
  private invincibleTimer = 0;
  private rottenCurseTimer = 0;
  private rottenCloud?: Phaser.GameObjects.Sprite;
  private lowVitalityChirpTimer = 0;
  private shopCooldownTimer = 0;

  private respawnX = 144;
  private respawnY = 540;

  // Regional Cameo Buddy
  private buddyId!: BuddyId;
  private buddyCharge = 40;
  private buddyActiveTimer = 0;
  private buddyDurationMs = 12000;
  private buddySprite?: Phaser.GameObjects.Image;
  private buddyBalloon?: Phaser.GameObjects.Sprite;
  private buddyActionTimer = 0;
  private buddyBuoys: Array<{ sprite: Phaser.Physics.Arcade.Sprite; ageMs: number }> = [];

  // Weather
  private weatherTimer = 0;
  private weatherPhase: 'clear' | 'rain' | 'wind' = 'clear';
  private windForceX = 0;
  private weatherParticles: Phaser.GameObjects.Rectangle[] = [];
  private waterTiles: Phaser.GameObjects.TileSprite[] = [];
  private waterFrameTimer = 0;
  private waterFrame = 0;

  // Flags
  private isPaused = false;
  private isTransitioning = false;

  constructor() {
    super('GameScene');
  }

  init(data: { level: LevelDefinition; isCustom?: boolean }): void {
    this.level = toHdLevel(data.level);
    this.isCustom = Boolean(data.isCustom);

    this.syncUpgradesFromSave(true);

    this.vitality = MAX_VITALITY;
    this.score = 0;
    this.dollarydoosCollected = 0;
    this.elapsedSec = 0;
    this.tookDamage = false;
    this.wasOnGround = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.airJumpsUsed = 0;
    this.throwCooldownTimer = 0;
    this.hurtInvulnTimer = 0;
    this.invincibleTimer = 0;
    this.rottenCurseTimer = 0;
    this.rottenCloud = undefined;
    this.lowVitalityChirpTimer = 0;
    this.shopCooldownTimer = 0;

    this.respawnX = this.level.spawn.x;
    this.respawnY = this.level.spawn.y;

    this.buddyId = this.level.buddy.id;
    this.buddyCharge = 45;
    this.buddyActiveTimer = 0;
    this.buddyDurationMs = BUDDY_PROFILES[this.buddyId].durationMs;
    this.buddySprite = undefined;
    this.buddyBalloon = undefined;
    this.buddyActionTimer = 0;
    this.buddyBuoys = [];

    this.movingPlatforms = [];
    this.eggs = [];
    this.boomerangs = [];
    this.checkpoints = [];
    this.shopDoors = [];
    this.secretBlocks = [];
    this.signposts = [];
    this.spawners = [];
    this.weatherParticles = [];
    this.waterTiles = [];

    this.weatherTimer = 0;
    this.weatherPhase = this.level.weather === 'tropical-rain' ? 'rain' : 'clear';
    this.windForceX = 0;
    this.waterFrameTimer = 0;
    this.waterFrame = 0;

    this.isPaused = false;
    this.isTransitioning = false;
  }

  private syncUpgradesFromSave(initial = false): void {
    const save = saveManager.getData();
    this.heroId = save.hero;
    this.lives = save.lives;
    this.hasDoublePluggers = save.upgrades.includes('double-pluggers');
    if (save.upgrades.includes('steel-boomerang')) this.hasSteelBoomerang = true;
    if (initial || save.upgrades.includes('akubra-armour')) {
      this.hasArmour = save.upgrades.includes('akubra-armour');
    }
    this.hasEskyPouch = save.upgrades.includes('esky-pouch');
    if (save.upgrades.includes('golden-malibu')) {
      this.hasSurfboard = true;
    } else if (initial) {
      this.hasSurfboard = false;
    }
  }

  create(): void {
    this.physics.world.setBounds(0, 0, this.level.worldWidth, this.level.worldHeight + 160);
    this.physics.world.gravity.y = this.level.gravity;

    soundEngine.playMusic(this.level.musicTrack);

    // 1. Full-Bleed 1280x720 HD Painted Sega Arcade Parallax Backdrop (pans smoothly with 0 seams!)
    const bgKey =
      this.level.biome === 'custom' || !this.textures.exists(`bg-${this.level.biome}`)
        ? 'bg-sydney'
        : `bg-${this.level.biome}`;

    this.hdBackdrop = this.add
      .image(HD_VIEW_WIDTH / 2 + 160, HD_VIEW_HEIGHT / 2, bgKey)
      .setDisplaySize(1600, 900)
      .setScrollFactor(0)
      .setDepth(-30);

    // 2. Physics Groups
    this.staticPlatforms = this.physics.add.staticGroup();
    this.springPlatforms = this.physics.add.staticGroup();
    this.waterHazards = this.physics.add.staticGroup();
    this.spikeHazards = this.physics.add.staticGroup();
    this.pickupsGroup = this.physics.add.group({ allowGravity: false });
    this.rollingBoulders = this.physics.add.group();

    this.buildLevelGeometry();
    this.buildPickupsPropsAndDoors();

    // Modular Enemy Manager & Boss Controller
    this.enemyManager = new EnemyManager(this, this.staticPlatforms);
    this.enemyManager.spawnFromLevel(this.level);

    this.bossController = new BossController(this, this.level, this.staticPlatforms);
    this.buildWeatherOverlay();

    // 3. Create Hero Player (Jacko or Matilda HD!)
    const startTex = this.heroId === 'matilda' ? 'hero-matilda' : 'hero-jacko-0';
    this.player = this.physics.add.sprite(this.respawnX, this.respawnY, startTex);
    this.player.setDepth(10);
    this.player.setCollideWorldBounds(true);
    const pBody = this.player.body as Phaser.Physics.Arcade.Body;
    pBody.setSize(38, 72);
    pBody.setOffset((this.player.width - 38) / 2, this.player.height - 74);

    // Dynamic Surfboard Sprite rendered beneath Matilda's boots when surfing!
    this.surfboardOverlay = this.add
      .sprite(this.player.x, this.player.y + 42, 'item-surfboard')
      .setScale(1.35)
      .setDepth(9)
      .setVisible(false);

    // 4. Colliders & Overlaps
    this.physics.add.collider(this.player, this.staticPlatforms, (_player, platformObj) => {
      const plat = platformObj as Phaser.GameObjects.GameObject;
      if (plat.getData('crumble') && pBody.touching.down) {
        this.triggerCrumble(plat as Phaser.GameObjects.TileSprite);
      }
    });

    this.physics.add.collider(this.player, this.springPlatforms, () => {
      if (pBody.touching.down) {
        this.player.setVelocityY(-940);
        this.airJumpsUsed = 0;
        soundEngine.playSfx('spring');
        this.spawnPixelBurst(this.player.x, this.player.y + 34, 0x4ade80, 12);
      }
    });

    for (const mp of this.movingPlatforms) {
      this.physics.add.collider(this.player, mp.sprite);
    }

    this.physics.add.overlap(this.player, this.waterHazards, () => this.handleWaterHazard());
    this.physics.add.overlap(this.player, this.spikeHazards, () => this.damagePlayer(true));

    this.physics.add.collider(this.rollingBoulders, this.staticPlatforms);
    this.physics.add.overlap(this.player, this.rollingBoulders, (_p, boulder) => {
      const b = boulder as Phaser.Physics.Arcade.Sprite;
      if (this.invincibleTimer > 0 || (this.buddyActiveTimer > 0 && this.buddyId === 'crikey-steve')) {
        this.spawnPixelBurst(b.x, b.y, 0xd97706, 14);
        b.destroy();
        this.score += 120;
      } else {
        b.destroy();
        this.damagePlayer(false);
      }
    });

    this.physics.add.overlap(this.player, this.pickupsGroup, (_p, item) => {
      this.collectPickup(item as Phaser.Physics.Arcade.Sprite);
    });
    this.physics.add.overlap(this.player, this.enemyManager.bouncyCoins, (_p, item) => {
      this.collectPickup(item as Phaser.Physics.Arcade.Sprite);
    });

    // Camera with crisp HD framing
    this.cameras.main.setBounds(0, 0, this.level.worldWidth, this.level.worldHeight);
    this.cameras.main.startFollow(this.player, true, 0.14, 0.12);
    this.cameras.main.setDeadzone(160, 90);

    // Input & HD HUD Overlay
    this.inputManager = new InputManager(this);

    // Ensure Escape always toggles pause reliably on single press (unless a DOM modal dialog is open)
    this.input.keyboard?.on('keydown-ESC', () => {
      if (typeof document !== 'undefined' && document.querySelector('dialog[open]')) return;
      this.togglePause();
    });

    if (this.scene.isActive('HudScene')) {
      this.scene.stop('HudScene');
    }
    this.scene.launch('HudScene', { gameScene: this });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      if (this.scene.isActive('HudScene')) {
        this.scene.stop('HudScene');
      }
    });

    this.showToast(`${this.level.name.toUpperCase()} — ${this.level.subtitle}`, '#facc15', 3200);
    this.emitHudSnapshot();
  }

  private buildLevelGeometry(): void {
    const baseTileKey = `tile-${this.level.biome}`;

    for (const p of this.level.platforms) {
      if (p.kind === 'spring') {
        const spr = this.springPlatforms.create(
          p.x + p.width / 2,
          p.y + p.height / 2,
          'prop-spring',
        ) as Phaser.Physics.Arcade.Sprite;
        spr.setDisplaySize(Math.max(72, p.width), Math.max(36, p.height));
        spr.refreshBody();
        continue;
      }

      if (p.kind === 'moving') {
        const tile = this.add.tileSprite(
          p.x + p.width / 2,
          p.y + p.height / 2,
          p.width,
          p.height,
          'tile-moving',
        );
        this.physics.add.existing(tile, false);
        const body = tile.body as Phaser.Physics.Arcade.Body;
        body.setAllowGravity(false);
        body.setImmovable(true);
        body.setSize(p.width, p.height);

        if (p.label) {
          this.add
            .text(p.x + p.width / 2, p.y - 18, p.label.toUpperCase(), {
              fontFamily: ARCADE_FONT,
              fontSize: '9px',
              color: '#fef08a',
              stroke: '#0b132b',
              strokeThickness: 4,
            })
            .setOrigin(0.5);
        }

        this.movingPlatforms.push({
          sprite: tile,
          body,
          originX: tile.x,
          originY: tile.y,
          axis: p.moveAxis ?? 'x',
          range: p.moveRange ?? 140,
          speed: p.moveSpeed ?? 110,
          phase: 0,
          lastX: tile.x,
          lastY: tile.y,
        });
        continue;
      }

      const key = p.kind === 'crumble' ? 'tile-crumble' : baseTileKey;
      const tile = this.add.tileSprite(
        p.x + p.width / 2,
        p.y + p.height / 2,
        p.width,
        p.height,
        key,
      );
      tile.setDepth(2);
      this.physics.add.existing(tile, true);
      const staticBody = tile.body as Phaser.Physics.Arcade.StaticBody;
      staticBody.setSize(p.width, p.height);
      staticBody.updateFromGameObject();
      if (p.kind === 'crumble') {
        tile.setData('crumble', true);
        tile.setData('crumbling', false);
      }
      this.staticPlatforms.add(tile);
    }

    for (const h of this.level.hazards) {
      if (h.kind === 'rolling-spawner') {
        this.spawners.push({
          x: h.x,
          y: h.y,
          intervalMs: h.intervalMs ?? 3200,
          speed: h.speed ?? 240,
          timer: 1100,
        });
        continue;
      }

      if (h.kind === 'water') {
        const water = this.add.tileSprite(
          h.x + h.width / 2,
          h.y + h.height / 2,
          h.width,
          h.height,
          'tile-water-0',
        );
        water.setDepth(5);
        this.waterTiles.push(water);
        this.physics.add.existing(water, true);
        const body = water.body as Phaser.Physics.Arcade.StaticBody;
        body.setSize(h.width, h.height);
        body.updateFromGameObject();
        this.waterHazards.add(water);
      } else {
        const spikes = this.add.tileSprite(
          h.x + h.width / 2,
          h.y + h.height / 2,
          h.width,
          h.height,
          'prop-spikes',
        );
        spikes.setDepth(4);
        this.physics.add.existing(spikes, true);
        const body = spikes.body as Phaser.Physics.Arcade.StaticBody;
        body.setSize(h.width, h.height);
        body.updateFromGameObject();
        this.spikeHazards.add(spikes);
      }
    }
  }

  private buildPickupsPropsAndDoors(): void {
    // 1. Foreground Aussie Decorative Props
    for (const d of this.level.decor ?? []) {
      const key = `decor-${d.kind}`;
      if (this.textures.exists(key)) {
        this.add.image(d.x, d.y, key).setDepth(1);
      }
    }

    // 2. Iconic Wonder Boy in Monster Land In-Level Shop / Milk Bar Doors!
    for (const door of this.level.shopDoors ?? []) {
      const spr = this.add
        .sprite(door.x, door.y, 'prop-shop-door')
        .setDepth(3)
        .setInteractive({ useHandCursor: true });

      this.add
        .text(door.x, door.y - 68, door.label.toUpperCase(), {
          fontFamily: ARCADE_FONT,
          fontSize: '9px',
          color: '#facc15',
          backgroundColor: '#0b132bd9',
          padding: { x: 6, y: 3 },
        })
        .setOrigin(0.5)
        .setDepth(4);

      const prompt = this.add
        .text(door.x, door.y - 90, 'PRESS [↑] OR CLICK TO ENTER', {
          fontFamily: ARCADE_FONT,
          fontSize: '8px',
          color: '#4ade80',
          stroke: '#020617',
          strokeThickness: 4,
        })
        .setOrigin(0.5)
        .setDepth(15)
        .setVisible(false);

      spr.on('pointerdown', () => {
        if (Math.abs(this.player.x - door.x) < 150) {
          this.enterInLevelShop(door.label);
        }
      });

      this.shopDoors.push({ x: door.x, y: door.y, label: door.label, prompt });
    }

    // 3. Hidden Secret Monster Land Coin Blocks!
    for (const blk of this.level.secretBlocks ?? []) {
      const spr = this.add.sprite(blk.x, blk.y, 'prop-secret-sparkle').setDepth(4).setAlpha(0.65);
      this.tweens.add({
        targets: spr,
        alpha: 0.2,
        scale: 1.25,
        duration: 700,
        yoyo: true,
        repeat: -1,
      });
      this.secretBlocks.push({
        x: blk.x,
        y: blk.y,
        reward: blk.reward,
        sprite: spr,
        revealed: false,
      });
    }

    // 4. Pickups (Snacks & Spinning Gold Dollarydoos)
    for (const item of this.level.pickups) {
      if (item.kind === 'dollarydoo') {
        const coin = this.pickupsGroup.create(
          item.x,
          item.y,
          'coin-dollarydoo-0',
        ) as Phaser.Physics.Arcade.Sprite;
        coin.play('anim-coin');
        coin.setDepth(6);
        coin.setData('kind', 'dollarydoo');
        coin.setData('value', item.value ?? 5);
      } else {
        const snackType: SnackType = item.snackType ?? 'meat-pie';
        const cfg = SNACK_CONFIG[snackType];
        const snack = this.pickupsGroup.create(
          item.x,
          item.y,
          cfg.spriteKey,
        ) as Phaser.Physics.Arcade.Sprite;
        snack.setDepth(6);
        snack.setData('kind', 'snack');
        snack.setData('snackType', snackType);
        this.tweens.add({
          targets: snack,
          y: item.y - 8,
          duration: 850 + Math.random() * 250,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      }
    }

    // 5. Giant Emu / Mystery Eggs
    for (const eggDef of this.level.eggs) {
      const tex =
        eggDef.reward === 'buddy'
          ? 'egg-golden'
          : eggDef.reward === 'invincible'
            ? 'egg-vegemite'
            : eggDef.reward === 'rotten'
              ? 'egg-rotten'
              : 'egg-spotted';

      const eggSprite = this.physics.add.sprite(eggDef.x, eggDef.y, tex);
      (eggSprite.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);
      (eggSprite.body as Phaser.Physics.Arcade.Body).setImmovable(true);
      eggSprite.setDepth(6);
      this.eggs.push({ sprite: eggSprite, reward: eggDef.reward, hits: 0, opened: false });
    }

    // 6. Checkpoints
    for (const cp of this.level.checkpoints) {
      const spr = this.add.sprite(cp.x, cp.y, 'prop-checkpoint-off').setDepth(4);
      this.add
        .text(cp.x, cp.y - 46, cp.label, {
          fontFamily: ARCADE_FONT,
          fontSize: '8px',
          color: '#fef08a',
          stroke: '#0b132b',
          strokeThickness: 4,
        })
        .setOrigin(0.5)
        .setDepth(4);
      this.checkpoints.push({ sprite: spr, x: cp.x, y: cp.y, label: cp.label, activated: false });
    }

    // 7. Aussie Road Signposts
    for (const sign of this.level.signposts) {
      this.add.sprite(sign.x, sign.y, 'prop-signpost').setDepth(3);
      this.signposts.push({ x: sign.x, text: sign.text, shown: false });
    }

    // 8. Finale Showcase: Digger the Kelpie & Golden Meat Pie!
    if (this.level.isFinale) {
      const diggerX = this.level.worldWidth - 104;
      const digger = this.add.sprite(diggerX, 588, 'digger-kelpie-0').setDepth(6);
      digger.play('anim-digger');
      const pie = this.add.sprite(diggerX - 58, 594, 'golden-meat-pie').setDepth(6);
      this.tweens.add({ targets: pie, y: 580, duration: 750, yoyo: true, repeat: -1 });
    }
  }

  private buildWeatherOverlay(): void {
    if (this.level.weather === 'none') return;
    const count = 42;
    const color =
      this.level.weather === 'outback-heat'
        ? 0xfde047
        : this.level.weather === 'alpine-wind'
          ? 0xf1f5f9
          : 0xbae6fd;

    for (let i = 0; i < count; i++) {
      const w = this.level.weather === 'alpine-wind' ? 5 : 3;
      const h = this.level.weather === 'outback-heat' ? 5 : 16;
      const p = this.add
        .rectangle(Math.random() * HD_VIEW_WIDTH, Math.random() * HD_VIEW_HEIGHT, w, h, color, 0.55)
        .setScrollFactor(0)
        .setDepth(20);
      p.setVisible(this.level.weather !== 'four-seasons');
      this.weatherParticles.push(p);
    }
  }

  update(_time: number, delta: number): void {
    if (this.isTransitioning) return;

    const input = this.inputManager.poll();
    if (input.pauseJustPressed) {
      this.togglePause();
      return;
    }

    if (this.isPaused) return;

    const dtMs = Math.min(delta, 40);
    const dtSec = dtMs / 1000;
    this.elapsedSec += dtSec;
    this.shopCooldownTimer = Math.max(0, this.shopCooldownTimer - dtMs);

    // Smooth cinematic HD backdrop parallax pan across the whole level (zero repeat seams!)
    const maxScroll = Math.max(1, this.level.worldWidth - HD_VIEW_WIDTH);
    const progress = Phaser.Math.Clamp(this.cameras.main.scrollX / maxScroll, 0, 1);
    this.hdBackdrop.x = Phaser.Math.Linear(HD_VIEW_WIDTH / 2 + 160, HD_VIEW_WIDTH / 2 - 160, progress);

    // Animate shimmering water waves
    this.waterFrameTimer += dtMs;
    if (this.waterFrameTimer >= 260) {
      this.waterFrameTimer = 0;
      this.waterFrame = 1 - this.waterFrame;
      for (const wt of this.waterTiles) {
        wt.setTexture(`tile-water-${this.waterFrame}`);
      }
    }

    this.updateMovingPlatforms(dtSec);
    this.updateWeather(dtMs, dtSec);
    this.updatePlayerMovement(input, dtMs);
    this.updateShopDoorsAndSecretBlocks(input);
    this.updateVitalityAndTimers(dtMs, dtSec);
    this.updateBoomerangs(dtMs);
    this.updateEggs();
    this.updateCheckpointsAndSignposts();
    this.updateBuddy(dtMs);

    const frozenByTrev = this.buddyActiveTimer > 0 && this.buddyId === 'bushie-trev';
    const invincOrSteve =
      this.invincibleTimer > 0 || (this.buddyActiveTimer > 0 && this.buddyId === 'crikey-steve');

    this.enemyManager.update(
      dtMs,
      this.elapsedSec,
      this.player,
      frozenByTrev,
      invincOrSteve,
      (ex, ey) => {
        this.spawnPixelBurst(ex, ey, 0xfacc15, 14);
        this.score += 180;
        this.buddyCharge = Math.min(100, this.buddyCharge + 14);
      },
      () => this.damagePlayer(false),
      () => this.player.setVelocityY(-510),
    );

    this.updateSpawners(dtMs);

    this.bossController.update(dtMs, this.elapsedSec, this.player, {
      onArenaLocked: (introText) => this.showToast(introText, '#f87171', 3600),
      onPlayerHit: () => this.damagePlayer(false),
      onStompHit: () => this.player.setVelocityY(-570),
      onBossDamaged: () => {
        this.score += 150;
        this.buddyCharge = Math.min(100, this.buddyCharge + 10);
      },
      onBossDefeated: (bx, by) => this.handleBossDefeat(bx, by),
    });

    this.emitHudSnapshot();
  }

  private updateMovingPlatforms(dtSec: number): void {
    const pBody = this.player.body as Phaser.Physics.Arcade.Body;
    for (const mp of this.movingPlatforms) {
      mp.phase += (mp.speed / Math.max(40, mp.range)) * dtSec;
      const offset = Math.sin(mp.phase) * mp.range;
      const targetX = mp.axis === 'x' ? mp.originX + offset : mp.originX;
      const targetY = mp.axis === 'y' ? mp.originY + offset : mp.originY;
      const dx = targetX - mp.lastX;
      const dy = targetY - mp.lastY;

      mp.sprite.setPosition(targetX, targetY);
      mp.body.updateFromGameObject();

      const standingOn =
        pBody.touching.down &&
        Math.abs(pBody.bottom - mp.body.top) <= 16 &&
        this.player.x >= mp.body.left - 18 &&
        this.player.x <= mp.body.right + 18;
      if (standingOn) {
        this.player.x += dx;
        this.player.y += dy;
      }

      mp.lastX = targetX;
      mp.lastY = targetY;
    }
  }

  private updateWeather(dtMs: number, dtSec: number): void {
    if (this.level.weather === 'none') return;

    if (this.level.weather === 'four-seasons') {
      this.weatherTimer += dtMs;
      if (this.weatherTimer >= 8500) {
        this.weatherTimer = 0;
        if (this.weatherPhase === 'clear') {
          this.weatherPhase = 'rain';
          this.windForceX = -38;
          this.showToast('MELBOURNE WEATHER: SUDDEN SHOWER!', '#38bdf8', 2200);
        } else if (this.weatherPhase === 'rain') {
          this.weatherPhase = 'wind';
          this.windForceX = -96;
          this.showToast('MELBOURNE WEATHER: ROARING SOUTHERLY!', '#94a3b8', 2200);
        } else {
          this.weatherPhase = 'clear';
          this.windForceX = 0;
          this.showToast('MELBOURNE WEATHER: SUNNY AGAIN!', '#facc15', 1800);
        }
      }
    } else if (this.level.weather === 'alpine-wind') {
      this.windForceX = -56;
    }

    const active = this.level.weather !== 'four-seasons' || this.weatherPhase !== 'clear';
    for (const p of this.weatherParticles) {
      p.setVisible(active);
      if (!active) continue;
      if (this.level.weather === 'outback-heat') {
        p.y -= 52 * dtSec;
        p.x += Math.sin(this.elapsedSec * 2 + p.y * 0.03) * 24 * dtSec;
        if (p.y < -12) {
          p.y = HD_VIEW_HEIGHT + 12;
          p.x = Math.random() * HD_VIEW_WIDTH;
        }
      } else {
        p.y += (this.level.weather === 'alpine-wind' ? 185 : 420) * dtSec;
        p.x += (this.windForceX * 2.1 - 65) * dtSec;
        if (p.y > HD_VIEW_HEIGHT + 12) {
          p.y = -12;
          p.x = Math.random() * (HD_VIEW_WIDTH + 80);
        }
        if (p.x < -12) p.x = HD_VIEW_WIDTH + 12;
      }
    }
  }

  private updatePlayerMovement(input: ReturnType<InputManager['poll']>, dtMs: number): void {
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    const onGround = body.blocked.down || body.touching.down;

    // Landing dust puff juice!
    if (onGround && !this.wasOnGround) {
      this.spawnPixelBurst(this.player.x, this.player.y + 38, 0xfef08a, 5);
    }
    this.wasOnGround = onGround;

    if (onGround) {
      this.coyoteTimer = 115;
      this.airJumpsUsed = 0;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dtMs);
    }

    if (input.jumpJustPressed) {
      this.jumpBufferTimer = 130;
    } else {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dtMs);
    }

    const espressoActive = this.buddyActiveTimer > 0 && this.buddyId === 'macca';
    let moveSpeed = this.hasDoublePluggers ? 365 : 325;
    if (this.hasSurfboard) moveSpeed += 85;
    if (espressoActive) moveSpeed += 90;
    if (this.invincibleTimer > 0) moveSpeed += 65;

    const effectiveWind = espressoActive ? 0 : this.windForceX;

    if (input.left) {
      body.setVelocityX(-moveSpeed + effectiveWind);
      this.facing = -1;
      this.player.setFlipX(true);
    } else if (input.right) {
      body.setVelocityX(moveSpeed + effectiveWind);
      this.facing = 1;
      this.player.setFlipX(false);
    } else {
      body.setVelocityX(effectiveWind * 0.45);
    }

    const bazzaActive = this.buddyActiveTimer > 0 && this.buddyId === 'bazza';

    // Don't jump if player pressed Up right in front of a Shop Door
    const nearShopDoor = this.shopDoors.some((d) => Math.abs(this.player.x - d.x) < 54);
    if (this.jumpBufferTimer > 0 && !(nearShopDoor && input.upJustPressed)) {
      if (this.coyoteTimer > 0) {
        const jumpVel = this.hasSurfboard ? -715 : -670;
        body.setVelocityY(jumpVel);
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        soundEngine.playSfx('jump');
        this.spawnPixelBurst(this.player.x, this.player.y + 38, 0xe2e8f0, 5);
      } else if (bazzaActive) {
        body.setVelocityY(-610);
        this.jumpBufferTimer = 0;
        soundEngine.playSfx('keepy-uppy');
        this.triggerKeepyUppyBark();
      } else if (this.hasDoublePluggers && this.airJumpsUsed < 1) {
        body.setVelocityY(-625);
        this.airJumpsUsed++;
        this.jumpBufferTimer = 0;
        soundEngine.playSfx('double-jump');
        this.spawnPixelBurst(this.player.x, this.player.y + 30, 0xfacc15, 9);
      }
    }

    if (!input.jumpHeld && body.velocity.y < -260) {
      body.setVelocityY(body.velocity.y * 0.85);
    }

    this.throwCooldownTimer = Math.max(0, this.throwCooldownTimer - dtMs);
    if (input.throwJustPressed && this.throwCooldownTimer <= 0) {
      this.throwBoomerang();
    }

    if (input.buddyJustPressed && this.buddyCharge >= 100 && this.buddyActiveTimer <= 0) {
      this.buddyCharge = 0;
      this.activateBuddy();
    }

    if (this.player.y > this.level.worldHeight + 48) {
      if (this.buddyActiveTimer > 0 && this.buddyId === 'wedge') {
        this.player.setPosition(this.player.x, 340);
        body.setVelocityY(-580);
        soundEngine.playSfx('buddy');
        this.showToast('WEDGE SWOOP RESCUE!', '#c084fc', 1600);
      } else {
        this.loseLife('Fell off the track, mate!');
      }
    }

    // Smooth HD Character Animations & Expressive Arcade Squash/Stride
    const moving = Math.abs(body.velocity.x) > 40;
    if (this.heroId === 'jacko') {
      this.surfboardOverlay?.setVisible(false);
      this.player.setAngle(0);
      if (this.hasSurfboard) {
        this.player.stop();
        this.player.setTexture('hero-jacko-surf');
      } else if (!onGround) {
        this.player.stop();
        this.player.setTexture('hero-jacko-jump');
      } else if (this.throwCooldownTimer > 140) {
        this.player.stop();
        this.player.setTexture('hero-jacko-throw');
      } else if (moving) {
        if (this.player.anims.currentAnim?.key !== 'anim-hero-jacko-run') {
          this.player.play('anim-hero-jacko-run', true);
        }
      } else {
        this.player.stop();
        this.player.setTexture('hero-jacko-0');
      }
    } else {
      // Matilda HD sprite: crisp stride bob, lean, jump stretch, and dynamic surfboard beneath boots!
      if (moving && onGround) {
        const bob = Math.abs(Math.sin(this.elapsedSec * 14));
        this.player.setScale(1 + bob * 0.04, 1 - bob * 0.05);
        this.player.setAngle(this.facing * (this.hasSurfboard ? 6 : 4));
      } else if (!onGround) {
        this.player.setScale(0.96, 1.06);
        this.player.setAngle(this.facing * (body.velocity.y < 0 ? -5 : 5));
      } else {
        this.player.setScale(1, 1);
        this.player.setAngle(0);
      }

      if (this.surfboardOverlay) {
        this.surfboardOverlay.setVisible(this.hasSurfboard);
        if (this.hasSurfboard) {
          this.surfboardOverlay.setPosition(this.player.x, this.player.y + 42);
          this.surfboardOverlay.setFlipX(this.facing < 0);
        }
      }
    }
  }

  private updateShopDoorsAndSecretBlocks(input: ReturnType<InputManager['poll']>): void {
    // 1. In-Level Shop Doors (Monster Land signature!)
    for (const door of this.shopDoors) {
      const near = Math.abs(this.player.x - door.x) < 56 && Math.abs(this.player.y - door.y) < 90;
      door.prompt.setVisible(near);
      if (near && input.upJustPressed && this.shopCooldownTimer <= 0) {
        this.enterInLevelShop(door.label);
        return;
      }
    }

    // 2. Hidden Secret Coin Blocks (jump into from below!)
    const pBody = this.player.body as Phaser.Physics.Arcade.Body;
    for (const blk of this.secretBlocks) {
      if (blk.revealed) continue;
      const hitFromBelow =
        pBody.velocity.y < -40 &&
        Math.abs(this.player.x - blk.x) < 42 &&
        Math.abs(pBody.top - blk.y) < 34;

      if (hitFromBelow) {
        blk.revealed = true;
        blk.sprite.setTexture('prop-secret-hit').setAlpha(1).setScale(1);
        this.tweens.killTweensOf(blk.sprite);
        this.tweens.add({
          targets: blk.sprite,
          y: blk.y - 16,
          duration: 110,
          yoyo: true,
        });
        soundEngine.playSfx('secret-block');
        this.spawnPixelBurst(blk.x, blk.y - 12, 0xfacc15, 16);

        if (blk.reward === 'pavlova') {
          const pav = this.pickupsGroup.create(
            blk.x,
            blk.y - 44,
            'snack-pavlova',
          ) as Phaser.Physics.Arcade.Sprite;
          pav.setDepth(7);
          pav.setData('kind', 'snack');
          pav.setData('snackType', 'pavlova');
          this.showToast('SECRET BLOCK! GOLDEN PAVLOVA REVEALED!', '#facc15', 2200);
        } else if (blk.reward === 'dollarydoo-stash') {
          this.enemyManager.spawnBouncyCoins(blk.x, blk.y - 24, 5, 10);
          this.showToast('SECRET STASH! DOLLARYDOO BONANZA!', '#4ade80', 2200);
        } else {
          this.enemyManager.spawnBouncyCoins(blk.x, blk.y - 24, 6, 5);
          this.showToast('SECRET MONSTER LAND COIN CLOUD!', '#facc15', 2200);
        }
      }
    }
  }

  private enterInLevelShop(shopName: string): void {
    this.shopCooldownTimer = 900;
    soundEngine.playSfx('door-enter');

    // Bank any collected Dollarydoos into wallet so player can spend them right now!
    if (this.dollarydoosCollected > 0) {
      saveManager.addDollarydoos(this.dollarydoosCollected);
      this.dollarydoosCollected = 0;
    }

    this.scene.pause('GameScene');
    if (this.scene.isActive('HudScene')) {
      this.scene.setVisible(false, 'HudScene');
    }

    this.scene.launch('ServoShopScene', {
      inLevel: true,
      shopName,
      onExitInLevel: () => {
        this.syncUpgradesFromSave(false);
        this.vitality = Math.min(MAX_VITALITY, this.vitality + 30);
        if (this.scene.isActive('HudScene')) {
          this.scene.setVisible(true, 'HudScene');
        }
        this.scene.resume('GameScene');
        this.showToast('FRESH GEAR EQUIPPED! BACK ON THE TRACK!', '#4ade80', 2200);
      },
    });
  }

  private updateVitalityAndTimers(dtMs: number, dtSec: number): void {
    if (!this.bossController.defeated) {
      const drain = calculateVitalityDrain(
        this.level.vitalityDrainRate,
        this.hasEskyPouch,
        this.rottenCurseTimer > 0,
        dtSec,
      );
      this.vitality = Math.max(0, this.vitality - drain);

      if (this.vitality > 0 && this.vitality < 24) {
        this.lowVitalityChirpTimer -= dtMs;
        if (this.lowVitalityChirpTimer <= 0) {
          this.lowVitalityChirpTimer = 950;
          soundEngine.playSfx('low-vitality');
        }
      }

      if (this.vitality <= 0) {
        this.loseLife('Ran out of Aussie tucker!');
        return;
      }
    }

    if (this.hurtInvulnTimer > 0) {
      this.hurtInvulnTimer = Math.max(0, this.hurtInvulnTimer - dtMs);
      this.player.setAlpha(Math.floor(this.hurtInvulnTimer / 80) % 2 === 0 ? 1 : 0.35);
    } else {
      this.player.setAlpha(1);
    }

    if (this.invincibleTimer > 0) {
      this.invincibleTimer = Math.max(0, this.invincibleTimer - dtMs);
      const colors = [0xfacc15, 0x4ade80, 0x38bdf8, 0xf97316];
      this.player.setTint(colors[Math.floor(this.elapsedSec * 14) % colors.length]);
      if (this.invincibleTimer <= 0) this.player.clearTint();
    }

    if (this.rottenCurseTimer > 0) {
      this.rottenCurseTimer = Math.max(0, this.rottenCurseTimer - dtMs);
      if (this.rottenCloud) {
        this.rottenCloud.setPosition(
          this.player.x - this.facing * 44,
          this.player.y - 48 + Math.sin(this.elapsedSec * 7) * 8,
        );
      }
      if (this.rottenCurseTimer <= 0 && this.rottenCloud) {
        this.rottenCloud.destroy();
        this.rottenCloud = undefined;
      }
    }
  }

  private throwBoomerang(): void {
    const espressoActive = this.buddyActiveTimer > 0 && this.buddyId === 'macca';
    const base = getBoomerangStats(this.hasSteelBoomerang, espressoActive);
    if (this.boomerangs.length >= base.maxActive) return;

    this.throwCooldownTimer = base.cooldownMs;
    const key = this.hasSteelBoomerang ? 'boomerang-steel-0' : 'boomerang-0';
    const anim = this.hasSteelBoomerang ? 'anim-boomerang-steel' : 'anim-boomerang';

    const spr = this.physics.add.sprite(this.player.x + this.facing * 26, this.player.y - 6, key);
    spr.play(anim);
    spr.setDepth(11);
    const bBody = spr.body as Phaser.Physics.Arcade.Body;
    bBody.setAllowGravity(false);
    const hdSpeed = Math.round(base.speed * 1.75);
    bBody.setVelocityX(this.facing * hdSpeed);

    this.boomerangs.push({
      sprite: spr,
      startX: spr.x,
      dir: this.facing,
      maxDistance: base.maxDistance * 1.85,
      speed: hdSpeed,
      damage: base.damage,
      returning: false,
      ageMs: 0,
    });

    soundEngine.playSfx('boomerang');
  }

  private updateBoomerangs(dtMs: number): void {
    for (let i = this.boomerangs.length - 1; i >= 0; i--) {
      const b = this.boomerangs[i];
      b.ageMs += dtMs;

      // Subtle arcade sparkle trail
      if (Math.random() < 0.45) {
        const dot = this.add
          .rectangle(b.sprite.x, b.sprite.y, 5, 5, this.hasSteelBoomerang ? 0x22d3ee : 0xfacc15, 0.7)
          .setDepth(10);
        this.tweens.add({ targets: dot, alpha: 0, scale: 0.2, duration: 160, onComplete: () => dot.destroy() });
      }

      if (!b.returning && Math.abs(b.sprite.x - b.startX) >= b.maxDistance) {
        b.returning = true;
      }

      if (b.returning) {
        const angle = Phaser.Math.Angle.Between(
          b.sprite.x,
          b.sprite.y,
          this.player.x,
          this.player.y - 6,
        );
        b.sprite.setVelocity(Math.cos(angle) * b.speed * 1.18, Math.sin(angle) * b.speed * 1.18);

        const dist = Phaser.Math.Distance.Between(b.sprite.x, b.sprite.y, this.player.x, this.player.y);
        if (dist < 42 || b.ageMs > 2300) {
          b.sprite.destroy();
          this.boomerangs.splice(i, 1);
          continue;
        }
      } else if (b.ageMs > 2200) {
        b.sprite.destroy();
        this.boomerangs.splice(i, 1);
        continue;
      }

      // Snag Dollarydoos (both static and bouncy!) in flight
      this.physics.overlap(b.sprite, this.pickupsGroup, (_boom, item) => {
        const pickup = item as Phaser.Physics.Arcade.Sprite;
        if (pickup.getData('kind') === 'dollarydoo') this.collectPickup(pickup);
      });
      this.physics.overlap(b.sprite, this.enemyManager.bouncyCoins, (_boom, item) => {
        this.collectPickup(item as Phaser.Physics.Arcade.Sprite);
      });

      // Crack Giant Eggs
      for (const egg of this.eggs) {
        if (!egg.opened && this.physics.overlap(b.sprite, egg.sprite)) {
          this.hitEgg(egg);
          b.returning = true;
        }
      }

      // Hit Enemies
      for (let eIdx = this.enemyManager.enemies.length - 1; eIdx >= 0; eIdx--) {
        if (this.physics.overlap(b.sprite, this.enemyManager.enemies[eIdx].sprite)) {
          this.enemyManager.damageEnemy(eIdx, b.damage, (ex, ey) => {
            this.spawnPixelBurst(ex, ey, 0xfacc15, 14);
            this.score += 180;
            this.buddyCharge = Math.min(100, this.buddyCharge + 14);
          });
          if (!this.hasSteelBoomerang) b.returning = true;
          break;
        }
      }

      // Hit Boss
      if (
        this.bossController.triggered &&
        !this.bossController.defeated &&
        this.bossController.sprite &&
        this.physics.overlap(b.sprite, this.bossController.sprite)
      ) {
        this.bossController.damage(
          b.damage,
          () => {
            this.score += 150;
            this.buddyCharge = Math.min(100, this.buddyCharge + 10);
          },
          (bx, by) => this.handleBossDefeat(bx, by),
        );
        b.returning = true;
      }
    }
  }

  private updateEggs(): void {
    const pBody = this.player.body as Phaser.Physics.Arcade.Body;
    for (const egg of this.eggs) {
      if (egg.opened) continue;
      if (this.physics.overlap(this.player, egg.sprite)) {
        if (pBody.velocity.y > 70) {
          this.player.setVelocityY(-490);
          this.hitEgg(egg);
        } else if (egg.sprite.getData('touchCooldown') !== true) {
          egg.sprite.setData('touchCooldown', true);
          this.hitEgg(egg);
          this.time.delayedCall(340, () => {
            if (egg.sprite.active) egg.sprite.setData('touchCooldown', false);
          });
        }
      }
    }
  }

  private hitEgg(egg: EggEntity): void {
    if (egg.opened) return;
    egg.hits++;
    soundEngine.playSfx('egg-crack');
    this.tweens.add({ targets: egg.sprite, y: egg.sprite.y - 16, duration: 90, yoyo: true });

    if (egg.hits < 2) {
      if (egg.reward === 'surfboard' || egg.reward === 'boomerang') {
        egg.sprite.setTexture('egg-cracked');
      }
      return;
    }

    egg.opened = true;
    const ex = egg.sprite.x;
    const ey = egg.sprite.y;
    this.spawnPixelBurst(ex, ey, 0xfef08a, 18);
    egg.sprite.destroy();

    switch (egg.reward) {
      case 'surfboard': {
        const board = this.pickupsGroup.create(ex, ey - 18, 'item-surfboard') as Phaser.Physics.Arcade.Sprite;
        board.setDepth(7);
        board.setData('kind', 'surfboard');
        this.tweens.add({ targets: board, y: ey - 36, duration: 380, yoyo: true, repeat: -1 });
        break;
      }
      case 'boomerang': {
        this.hasSteelBoomerang = true;
        this.score += 350;
        soundEngine.playSfx('surfboard');
        this.showToast('STEEL BOOMERANG POWER-UP! (2x BOSS DMG)', '#38bdf8', 2400);
        break;
      }
      case 'buddy': {
        this.buddyCharge = 100;
        this.activateBuddy();
        break;
      }
      case 'invincible': {
        this.invincibleTimer = 9500;
        soundEngine.playSfx('buddy');
        this.showToast('VEGEMITE SUPER-JUICE! FAIR DINKUM INVINCIBILITY!', '#facc15', 2600);
        break;
      }
      case 'rotten': {
        this.rottenCurseTimer = 7000;
        soundEngine.playSfx('hurt');
        if (this.rottenCloud) this.rottenCloud.destroy();
        this.rottenCloud = this.add
          .sprite(this.player.x - 44, this.player.y - 48, 'prop-rotten-cloud')
          .setDepth(12);
        this.showToast('YUCK! BIN-JUICE EGG! EAT TUCKER OR SUMMON YOUR MATE!', '#c084fc', 2600);
        break;
      }
    }
  }

  private activateBuddy(): void {
    const profile = BUDDY_PROFILES[this.buddyId];
    this.buddyActiveTimer = profile.durationMs;
    this.buddyActionTimer = 350;
    this.rottenCurseTimer = 0;
    if (this.rottenCloud) {
      this.rottenCloud.destroy();
      this.rottenCloud = undefined;
    }

    saveManager.unlockBuddy(this.buddyId);
    soundEngine.playSfx('buddy');

    if (this.buddySprite) this.buddySprite.destroy();
    this.buddySprite = this.add
      .image(this.player.x - 52, this.player.y - 26, profile.spriteKey)
      .setDepth(11);

    if (this.buddyBalloon) {
      this.buddyBalloon.destroy();
      this.buddyBalloon = undefined;
    }
    if (this.buddyId === 'bazza') {
      this.buddyBalloon = this.add
        .sprite(this.player.x, this.player.y - 68, 'item-balloon')
        .setDepth(12);
    }

    if (this.buddyId === 'bushie-trev') {
      this.vitality = Math.min(MAX_VITALITY, this.vitality + 45);
      for (const offset of [130, 230]) {
        const snack = this.pickupsGroup.create(
          Math.min(this.level.worldWidth - 110, this.player.x + offset),
          this.player.y - 28,
          'snack-meat-pie',
        ) as Phaser.Physics.Arcade.Sprite;
        snack.setDepth(7);
        snack.setData('kind', 'snack');
        snack.setData('snackType', 'meat-pie');
      }
    }

    this.showToast(
      `${this.level.buddy.name.toUpperCase()}: "${this.level.buddy.quip}"`,
      profile.accentColor,
      3200,
    );
  }

  private triggerKeepyUppyBark(): void {
    const ring = this.add
      .circle(this.player.x, this.player.y, 24, 0x38bdf8, 0.25)
      .setStrokeStyle(4, 0xfacc15)
      .setDepth(12);
    this.tweens.add({
      targets: ring,
      scale: 4.8,
      alpha: 0,
      duration: 340,
      onComplete: () => ring.destroy(),
    });

    for (let i = this.enemyManager.enemies.length - 1; i >= 0; i--) {
      const dist = Phaser.Math.Distance.Between(
        this.player.x,
        this.player.y,
        this.enemyManager.enemies[i].sprite.x,
        this.enemyManager.enemies[i].sprite.y,
      );
      if (dist <= 185) {
        this.enemyManager.damageEnemy(i, 2, (ex, ey) => {
          this.spawnPixelBurst(ex, ey, 0x38bdf8, 12);
          this.score += 180;
        });
      }
    }
  }

  private updateBuddy(dtMs: number): void {
    for (let i = this.buddyBuoys.length - 1; i >= 0; i--) {
      const proj = this.buddyBuoys[i];
      proj.ageMs += dtMs;
      proj.sprite.angle += 10;

      let consumed = proj.ageMs > 1800;
      for (let eIdx = this.enemyManager.enemies.length - 1; eIdx >= 0; eIdx--) {
        if (this.physics.overlap(proj.sprite, this.enemyManager.enemies[eIdx].sprite)) {
          this.enemyManager.damageEnemy(eIdx, 2, (ex, ey) => {
            this.spawnPixelBurst(ex, ey, 0xfacc15, 12);
            this.score += 180;
          });
          consumed = true;
          break;
        }
      }
      if (
        !consumed &&
        this.bossController.triggered &&
        !this.bossController.defeated &&
        this.bossController.sprite &&
        this.physics.overlap(proj.sprite, this.bossController.sprite)
      ) {
        this.bossController.damage(
          1,
          () => {
            this.score += 150;
          },
          (bx, by) => this.handleBossDefeat(bx, by),
        );
        consumed = true;
      }

      if (consumed) {
        proj.sprite.destroy();
        this.buddyBuoys.splice(i, 1);
      }
    }

    if (this.buddyActiveTimer <= 0 || !this.buddySprite) return;

    this.buddyActiveTimer = Math.max(0, this.buddyActiveTimer - dtMs);

    const leadOffset = this.buddyId === 'crikey-steve' ? this.facing * 68 : -this.facing * 56;
    const targetX = this.player.x + leadOffset;
    const targetY = this.player.y - 26 + Math.sin(this.elapsedSec * 6.5) * 12;
    this.buddySprite.x = Phaser.Math.Linear(this.buddySprite.x, targetX, 0.16);
    this.buddySprite.y = Phaser.Math.Linear(this.buddySprite.y, targetY, 0.16);
    this.buddySprite.setFlipX(this.facing < 0);

    if (this.buddyBalloon) {
      this.buddyBalloon.setPosition(
        this.player.x,
        this.player.y - 68 + Math.sin(this.elapsedSec * 5) * 8,
      );
    }

    if (this.buddyId === 'crikey-steve') {
      for (let i = this.enemyManager.enemies.length - 1; i >= 0; i--) {
        const dist = Phaser.Math.Distance.Between(
          this.buddySprite.x,
          this.buddySprite.y,
          this.enemyManager.enemies[i].sprite.x,
          this.enemyManager.enemies[i].sprite.y,
        );
        if (dist <= 120) {
          this.enemyManager.damageEnemy(i, 3, (ex, ey) => {
            this.spawnPixelBurst(ex, ey, 0xa3e635, 16);
            this.score += 220;
          });
          this.spawnFloatingText(this.buddySprite.x, this.buddySprite.y - 36, 'CRIKEY!', '#a3e635');
        }
      }
    }

    this.buddyActionTimer -= dtMs;
    if (this.buddyActionTimer <= 0) {
      if (this.buddyId === 'hopo') {
        this.buddyActionTimer = 1050;
        const buoy = this.physics.add.sprite(this.buddySprite.x, this.buddySprite.y, 'item-buoy');
        (buoy.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);
        buoy.setVelocityX(this.facing * 510);
        this.buddyBuoys.push({ sprite: buoy, ageMs: 0 });
        soundEngine.playSfx('boomerang');
      } else if (this.buddyId === 'wedge') {
        this.buddyActionTimer = 1150;
        const feather = this.physics.add.sprite(
          this.buddySprite.x,
          this.buddySprite.y,
          'boomerang-steel-0',
        );
        (feather.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);
        feather.setVelocity(this.facing * 480, 140);
        this.buddyBuoys.push({ sprite: feather, ageMs: 0 });
      }
    }

    if (this.buddyActiveTimer <= 0) {
      this.buddySprite.destroy();
      this.buddySprite = undefined;
      if (this.buddyBalloon) {
        this.buddyBalloon.destroy();
        this.buddyBalloon = undefined;
      }
    }
  }

  private collectPickup(item: Phaser.Physics.Arcade.Sprite): void {
    const kind = item.getData('kind') as string;
    const ix = item.x;
    const iy = item.y;
    item.destroy();

    if (kind === 'dollarydoo') {
      const baseVal = (item.getData('value') as number) || 5;
      const mult = this.buddyActiveTimer > 0 && this.buddyId === 'crikey-steve' ? 2 : 1;
      const gained = baseVal * mult;
      this.dollarydoosCollected += gained;
      this.score += gained * 20;
      this.buddyCharge = Math.min(100, this.buddyCharge + 8);
      soundEngine.playSfx('coin');
      this.spawnFloatingText(ix, iy - 18, `+$${gained}`, '#facc15');
    } else if (kind === 'surfboard') {
      this.hasSurfboard = true;
      this.score += 300;
      soundEngine.playSfx('surfboard');
      this.showToast('SURFBOARD EQUIPPED! CARVE ON, MATE!', '#facc15', 2200);
    } else if (kind === 'snack') {
      const snackType = (item.getData('snackType') as SnackType) || 'meat-pie';
      const cfg = SNACK_CONFIG[snackType];
      this.vitality = applySnackVitality(this.vitality, snackType);
      this.score += cfg.score;
      this.buddyCharge = Math.min(100, this.buddyCharge + 10);
      soundEngine.playSfx('snack');
      this.spawnFloatingText(ix, iy - 18, `${cfg.label.toUpperCase()}!`, '#4ade80');
    }
  }

  private updateCheckpointsAndSignposts(): void {
    for (const cp of this.checkpoints) {
      if (!cp.activated && Math.abs(this.player.x - cp.x) < 68) {
        cp.activated = true;
        cp.sprite.setTexture('prop-checkpoint-on');
        this.respawnX = cp.x;
        this.respawnY = cp.y - 30;
        this.vitality = Math.min(MAX_VITALITY, this.vitality + 40);
        soundEngine.playSfx('checkpoint');
        this.spawnPixelBurst(cp.x, cp.y - 20, 0x4ade80, 16);
        this.showToast(`CHECKPOINT: ${cp.label}!`, '#4ade80', 2200);
      }
    }

    for (const sign of this.signposts) {
      if (!sign.shown && Math.abs(this.player.x - sign.x) < 78) {
        sign.shown = true;
        this.showToast(sign.text, '#fef08a', 3200);
      }
    }
  }

  private updateSpawners(dtMs: number): void {
    const frozenByTrev = this.buddyActiveTimer > 0 && this.buddyId === 'bushie-trev';
    for (const sp of this.spawners) {
      if (Math.abs(this.player.x - sp.x) > 1050) continue;
      sp.timer -= dtMs;
      if (sp.timer <= 0 && !frozenByTrev) {
        sp.timer = sp.intervalMs;
        const boulder = this.rollingBoulders.create(
          sp.x,
          sp.y,
          'item-boulder',
        ) as Phaser.Physics.Arcade.Sprite;
        boulder.setDepth(8);
        boulder.setVelocityX(-sp.speed);
        boulder.setBounce(0.35);
        this.time.delayedCall(4800, () => {
          if (boulder.active) boulder.destroy();
        });
      }
    }

    for (const obj of this.rollingBoulders.getChildren()) {
      (obj as Phaser.Physics.Arcade.Sprite).angle -= 8;
    }
  }

  private handleBossDefeat(bx: number, by: number): void {
    this.isTransitioning = true;
    soundEngine.playSfx('boss-defeat');
    soundEngine.playMusic('victory');
    this.cameras.main.shake(380, 0.01);

    this.spawnPixelBurst(bx, by, 0xfacc15, 36);
    this.spawnPixelBurst(bx, by, 0x4ade80, 26);
    this.enemyManager.spawnBouncyCoins(bx, by, 8, 5);

    this.score += 2000;
    this.dollarydoosCollected += this.level.isFinale ? 80 : 35;

    this.showToast(
      `${this.level.boss.name.toUpperCase()}: "${this.level.boss.defeatQuip}"`,
      '#4ade80',
      2800,
    );

    this.time.delayedCall(2400, () => {
      const payload: LevelClearPayload = {
        levelId: this.level.id,
        levelName: this.level.name,
        region: this.level.region,
        isFinale: this.level.isFinale,
        isCustom: this.isCustom,
        hero: this.heroId,
        buddyId: this.buddyId,
        baseScore: this.score,
        vitalityRemaining: Math.round(this.vitality),
        dollarydoosCollected: this.dollarydoosCollected,
        elapsedSec: Math.round(this.elapsedSec * 10) / 10,
        noDamage: !this.tookDamage,
      };
      this.scene.start('LevelClearScene', payload);
    });
  }

  private handleWaterHazard(): void {
    if (this.buddyActiveTimer > 0 && (this.buddyId === 'hopo' || this.buddyId === 'wedge')) {
      this.player.setVelocityY(-760);
      soundEngine.playSfx('spring');
      this.showToast(
        this.buddyId === 'hopo' ? 'HOPO RESCUE BUOY BOUNCE!' : 'WEDGE SKY RESCUE!',
        '#38bdf8',
        1600,
      );
      return;
    }
    this.loseLife('Splashed into the drink!');
  }

  private damagePlayer(instantHazard: boolean): void {
    if (this.hurtInvulnTimer > 0 || this.invincibleTimer > 0 || this.isTransitioning) return;
    if (this.buddyActiveTimer > 0 && this.buddyId === 'crikey-steve') return;

    this.tookDamage = true;
    this.cameras.main.shake(150, 0.006);

    if (!instantHazard && this.hasSurfboard) {
      this.hasSurfboard = false;
      this.hurtInvulnTimer = 1400;
      this.player.setVelocityY(-440);
      soundEngine.playSfx('hurt');
      this.spawnPixelBurst(this.player.x, this.player.y + 20, 0xfacc15, 16);
      this.showToast('SURFBOARD TOOK THE HIT!', '#facc15', 1600);
      return;
    }

    if (!instantHazard && this.hasArmour) {
      this.hasArmour = false;
      this.hurtInvulnTimer = 1400;
      this.player.setVelocityY(-440);
      soundEngine.playSfx('hurt');
      this.spawnPixelBurst(this.player.x, this.player.y, 0x38bdf8, 16);
      this.showToast('AKUBRA ARMOUR SAVED YOU!', '#38bdf8', 1600);
      return;
    }

    this.vitality = Math.max(0, this.vitality - (instantHazard ? 45 : 32));
    this.hurtInvulnTimer = 1400;
    this.player.setVelocityY(-450);
    soundEngine.playSfx('hurt');

    if (this.vitality <= 0) {
      this.loseLife('Knocked out! Grab more Aussie tucker!');
    }
  }

  private loseLife(reason: string): void {
    if (this.isTransitioning) return;
    soundEngine.playSfx('hurt');
    this.lives--;
    this.tookDamage = true;

    if (this.lives <= 0) {
      this.isTransitioning = true;
      saveManager.setLives(3);
      this.showToast(`GAME OVER — ${reason}`, '#f87171', 2200);
      this.time.delayedCall(1900, () => {
        this.scene.start('RoadTripMapScene', { selectLevelId: this.level.id });
      });
      return;
    }

    saveManager.setLives(this.lives);
    this.vitality = MAX_VITALITY;
    this.rottenCurseTimer = 0;
    if (this.rottenCloud) {
      this.rottenCloud.destroy();
      this.rottenCloud = undefined;
    }
    this.hurtInvulnTimer = 1800;

    const rx = this.bossController.triggered ? this.level.boss.arenaStartX + 96 : this.respawnX;
    const ry = this.bossController.triggered ? 510 : this.respawnY;
    this.player.setPosition(rx, ry);
    this.player.setVelocity(0, 0);
    this.showToast(`${reason} (${this.lives} LIVES LEFT)`, '#fca5a5', 2200);
  }

  private triggerCrumble(tile: Phaser.GameObjects.TileSprite): void {
    if (tile.getData('crumbling')) return;
    tile.setData('crumbling', true);
    const body = tile.body as Phaser.Physics.Arcade.StaticBody;

    this.tweens.add({
      targets: tile,
      x: tile.x + 4,
      duration: 50,
      yoyo: true,
      repeat: 5,
      onComplete: () => {
        if (!tile.active) return;
        body.enable = false;
        tile.setAlpha(0.2);
        this.time.delayedCall(3000, () => {
          if (!tile.active) return;
          body.enable = true;
          tile.setAlpha(1);
          tile.setData('crumbling', false);
        });
      },
    });
  }

  private spawnPixelBurst(x: number, y: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const p = this.add.rectangle(x, y, 7, 7, color).setDepth(14);
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const dist = 28 + Math.random() * 58;
      this.tweens.add({
        targets: p,
        x: x + Math.cos(ang) * dist,
        y: y + Math.sin(ang) * dist,
        alpha: 0,
        duration: 340 + Math.random() * 200,
        onComplete: () => p.destroy(),
      });
    }
  }

  private spawnFloatingText(x: number, y: number, msg: string, color: string): void {
    const txt = this.add
      .text(x, y, msg, {
        fontFamily: ARCADE_FONT,
        fontSize: '12px',
        color,
        stroke: '#020617',
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setDepth(16);

    this.tweens.add({
      targets: txt,
      y: y - 48,
      alpha: 0,
      duration: 820,
      onComplete: () => txt.destroy(),
    });
  }

  private showToast(text: string, color = '#facc15', durationMs = 2600): void {
    this.events.emit('hud:toast', { text, color, durationMs });
  }

  togglePause(): void {
    if (this.isTransitioning) return;
    this.isPaused = !this.isPaused;
    if (this.isPaused) {
      this.physics.world.pause();
    } else {
      this.physics.world.resume();
    }
    this.emitHudSnapshot();
  }

  restartLevel(): void {
    this.isPaused = false;
    this.physics.world.resume();
    this.scene.restart({ level: this.level, isCustom: this.isCustom });
  }

  exitToMap(): void {
    this.isPaused = false;
    this.physics.world.resume();
    this.scene.start('RoadTripMapScene', { selectLevelId: this.level.id });
  }

  private getWeatherLabel(): string {
    if (this.level.weather === 'four-seasons') {
      return this.weatherPhase === 'rain'
        ? 'SHOWER'
        : this.weatherPhase === 'wind'
          ? 'GALE WIND'
          : 'SUNNY';
    }
    if (this.level.weather === 'tropical-rain') return 'TROPICAL';
    if (this.level.weather === 'outback-heat') return '42C HEAT';
    if (this.level.weather === 'alpine-wind') return 'ALPINE';
    return '';
  }

  private emitHudSnapshot(): void {
    const snapshot: HudSnapshot = {
      hero: this.heroId,
      levelName: this.level.name,
      region: this.level.region,
      vitality: this.vitality,
      maxVitality: MAX_VITALITY,
      lives: this.lives,
      score: this.score,
      dollarydoos: this.dollarydoosCollected,
      hasSurfboard: this.hasSurfboard,
      hasArmour: this.hasArmour,
      hasSteelBoomerang: this.hasSteelBoomerang,
      buddyId: this.buddyId,
      buddyName: this.level.buddy.name,
      buddyCharge: this.buddyCharge,
      buddyActiveRatio:
        this.buddyDurationMs > 0 ? this.buddyActiveTimer / this.buddyDurationMs : 0,
      invincibleRatio: this.invincibleTimer / 9500,
      rottenCurseActive: this.rottenCurseTimer > 0,
      weatherLabel: this.getWeatherLabel(),
      bossActive: this.bossController.triggered && !this.bossController.defeated,
      bossArchetype: this.level.boss.archetype,
      bossName: this.level.boss.name,
      bossHp: this.bossController.hp,
      bossMaxHp: this.bossController.maxHp,
      paused: this.isPaused,
    };
    this.events.emit('hud:update', snapshot);
  }
}
