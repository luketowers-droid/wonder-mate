import Phaser from 'phaser';
import { soundEngine } from '../audio/SoundEngine';
import { InputManager } from '../input/InputManager';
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
  EnemyType,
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

interface EnemyEntity {
  sprite: Phaser.Physics.Arcade.Sprite;
  type: EnemyType;
  homeX: number;
  homeY: number;
  patrolWidth: number;
  speed: number;
  dir: number;
  flying: boolean;
  hopTimer: number;
  hp: number;
}

interface BossProjectile {
  sprite: Phaser.Physics.Arcade.Sprite;
  ageMs: number;
}

export class GameScene extends Phaser.Scene {
  private level!: LevelDefinition;
  private isCustom = false;
  private heroId: HeroId = 'jacko';

  private inputManager!: InputManager;
  private player!: Phaser.Physics.Arcade.Sprite;
  private facing = 1;

  // Parallax layers
  private farBg!: Phaser.GameObjects.TileSprite;
  private midBg!: Phaser.GameObjects.TileSprite;

  // Physics groups
  private staticPlatforms!: Phaser.Physics.Arcade.StaticGroup;
  private springPlatforms!: Phaser.Physics.Arcade.StaticGroup;
  private movingPlatforms: MovingPlatformRef[] = [];
  private waterHazards!: Phaser.Physics.Arcade.StaticGroup;
  private spikeHazards!: Phaser.Physics.Arcade.StaticGroup;
  private pickupsGroup!: Phaser.Physics.Arcade.Group;
  private eggs: EggEntity[] = [];
  private enemies: EnemyEntity[] = [];
  private boomerangs: BoomerangEntity[] = [];
  private bossProjectiles: BossProjectile[] = [];
  private rollingBoulders!: Phaser.Physics.Arcade.Group;
  private checkpoints: Array<{
    sprite: Phaser.GameObjects.Sprite;
    x: number;
    y: number;
    label: string;
    activated: boolean;
  }> = [];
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

  private respawnX = 72;
  private respawnY = 270;

  // Regional Cameo Buddy state
  private buddyId!: BuddyId;
  private buddyCharge = 35; // Start partially charged so players discover buddies quickly
  private buddyActiveTimer = 0;
  private buddyDurationMs = 12000;
  private buddySprite?: Phaser.GameObjects.Sprite;
  private buddyBalloon?: Phaser.GameObjects.Sprite;
  private buddyActionTimer = 0;
  private buddyBuoys: Array<{ sprite: Phaser.Physics.Arcade.Sprite; ageMs: number }> = [];

  // Weather state
  private weatherTimer = 0;
  private weatherPhase: 'clear' | 'rain' | 'wind' = 'clear';
  private windForceX = 0;
  private weatherParticles: Phaser.GameObjects.Rectangle[] = [];

  // Boss state
  private bossTriggered = false;
  private bossDefeated = false;
  private bossSprite?: Phaser.Physics.Arcade.Sprite;
  private bossHp = 10;
  private bossMaxHp = 10;
  private bossActionTimer = 0;
  private bossHitFlashTimer = 0;
  private bossDir = -1;
  private arenaLeftWall?: Phaser.GameObjects.Rectangle;

  // Pause & End flags
  private isPaused = false;
  private isTransitioning = false;

  constructor() {
    super('GameScene');
  }

  init(data: { level: LevelDefinition; isCustom?: boolean }): void {
    this.level = data.level;
    this.isCustom = Boolean(data.isCustom);

    const save = saveManager.getData();
    this.heroId = save.hero;
    this.lives = save.lives;
    this.hasDoublePluggers = save.upgrades.includes('double-pluggers');
    this.hasSteelBoomerang = save.upgrades.includes('steel-boomerang');
    this.hasArmour = save.upgrades.includes('akubra-armour');
    this.hasEskyPouch = save.upgrades.includes('esky-pouch');
    this.hasSurfboard = save.upgrades.includes('golden-malibu');

    this.vitality = MAX_VITALITY;
    this.score = 0;
    this.dollarydoosCollected = 0;
    this.elapsedSec = 0;
    this.tookDamage = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.airJumpsUsed = 0;
    this.throwCooldownTimer = 0;
    this.hurtInvulnTimer = 0;
    this.invincibleTimer = 0;
    this.rottenCurseTimer = 0;
    this.rottenCloud = undefined;
    this.lowVitalityChirpTimer = 0;

    this.respawnX = this.level.spawn.x;
    this.respawnY = this.level.spawn.y;

    this.buddyId = this.level.buddy.id;
    this.buddyCharge = 40;
    this.buddyActiveTimer = 0;
    this.buddyDurationMs = BUDDY_PROFILES[this.buddyId].durationMs;
    this.buddySprite = undefined;
    this.buddyBalloon = undefined;
    this.buddyActionTimer = 0;
    this.buddyBuoys = [];

    this.movingPlatforms = [];
    this.eggs = [];
    this.enemies = [];
    this.boomerangs = [];
    this.bossProjectiles = [];
    this.checkpoints = [];
    this.signposts = [];
    this.spawners = [];
    this.weatherParticles = [];

    this.weatherTimer = 0;
    this.weatherPhase = this.level.weather === 'tropical-rain' ? 'rain' : 'clear';
    this.windForceX = 0;

    this.bossTriggered = false;
    this.bossDefeated = false;
    this.bossSprite = undefined;
    this.bossHp = this.level.boss.maxHp;
    this.bossMaxHp = this.level.boss.maxHp;
    this.bossActionTimer = 0;
    this.bossHitFlashTimer = 0;
    this.bossDir = -1;
    this.arenaLeftWall = undefined;

    this.isPaused = false;
    this.isTransitioning = false;
  }

  create(): void {
    this.physics.world.setBounds(0, 0, this.level.worldWidth, this.level.worldHeight + 80);
    this.physics.world.gravity.y = this.level.gravity;

    soundEngine.playMusic(this.level.musicTrack);

    // 1. 4-Layer Regional Parallax Backdrop
    this.add
      .image(320, 180, `bg-sky-${this.level.biome}`)
      .setScrollFactor(0)
      .setDepth(-30);

    this.farBg = this.add
      .tileSprite(320, 210, 640, 240, `bg-far-${this.level.biome}`)
      .setScrollFactor(0)
      .setDepth(-20);

    this.midBg = this.add
      .tileSprite(320, 290, 640, 120, `bg-mid-${this.level.biome}`)
      .setScrollFactor(0)
      .setDepth(-10);

    // 2. Build Platforms, Hazards, Pickups, Eggs, Checkpoints, Signposts, Enemies
    this.staticPlatforms = this.physics.add.staticGroup();
    this.springPlatforms = this.physics.add.staticGroup();
    this.waterHazards = this.physics.add.staticGroup();
    this.spikeHazards = this.physics.add.staticGroup();
    this.pickupsGroup = this.physics.add.group({ allowGravity: false });
    this.rollingBoulders = this.physics.add.group();

    this.buildLevelGeometry();
    this.buildPickupsAndProps();
    this.buildEnemies();
    this.buildBoss();
    this.buildWeatherOverlay();

    // 3. Create Hero Player
    this.player = this.physics.add.sprite(
      this.respawnX,
      this.respawnY,
      `hero-${this.heroId}-idle`,
    );
    this.player.setDepth(10);
    this.player.setCollideWorldBounds(true);
    const pBody = this.player.body as Phaser.Physics.Arcade.Body;
    pBody.setSize(16, 26);
    pBody.setOffset(6, 5);

    // 4. Colliders
    this.physics.add.collider(this.player, this.staticPlatforms, (_player, platformObj) => {
      const plat = platformObj as Phaser.GameObjects.GameObject;
      if (plat.getData('crumble') && pBody.touching.down) {
        this.triggerCrumble(plat as Phaser.GameObjects.TileSprite);
      }
    });

    this.physics.add.collider(this.player, this.springPlatforms, () => {
      if (pBody.touching.down) {
        this.player.setVelocityY(-555);
        this.airJumpsUsed = 0;
        soundEngine.playSfx('spring');
        this.spawnPixelBurst(this.player.x, this.player.y + 14, 0x4ade80, 8);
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
      if (this.invincibleTimer > 0 || this.buddyActiveTimer > 0 && this.buddyId === 'crikey-steve') {
        this.spawnPixelBurst(b.x, b.y, 0xd97706, 10);
        b.destroy();
        this.score += 100;
      } else {
        b.destroy();
        this.damagePlayer(false);
      }
    });

    this.physics.add.overlap(this.player, this.pickupsGroup, (_p, item) => {
      this.collectPickup(item as Phaser.Physics.Arcade.Sprite);
    });

    // Camera setup
    this.cameras.main.setBounds(0, 0, this.level.worldWidth, this.level.worldHeight);
    this.cameras.main.startFollow(this.player, true, 0.14, 0.12);
    this.cameras.main.setDeadzone(90, 50);

    // Input & HUD Scene
    this.inputManager = new InputManager(this);

    if (this.scene.isActive('HudScene')) {
      this.scene.stop('HudScene');
    }
    this.scene.launch('HudScene', { gameScene: this });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      if (this.scene.isActive('HudScene')) {
        this.scene.stop('HudScene');
      }
    });

    // Welcome toast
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
        spr.setDisplaySize(p.width, p.height);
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
            .text(p.x + p.width / 2, p.y - 10, p.label.toUpperCase(), {
              fontFamily: '"Courier New", monospace',
              fontSize: '8px',
              fontStyle: 'bold',
              color: '#fef08a',
              stroke: '#0f172a',
              strokeThickness: 2,
            })
            .setOrigin(0.5);
        }

        this.movingPlatforms.push({
          sprite: tile,
          body,
          originX: tile.x,
          originY: tile.y,
          axis: p.moveAxis ?? 'x',
          range: p.moveRange ?? 70,
          speed: p.moveSpeed ?? 65,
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
          speed: h.speed ?? 145,
          timer: 1000,
        });
        continue;
      }

      if (h.kind === 'water') {
        const water = this.add.tileSprite(
          h.x + h.width / 2,
          h.y + h.height / 2,
          h.width,
          h.height,
          'tile-water',
        );
        water.setDepth(5);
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
        this.physics.add.existing(spikes, true);
        const body = spikes.body as Phaser.Physics.Arcade.StaticBody;
        body.setSize(h.width, h.height);
        body.updateFromGameObject();
        this.spikeHazards.add(spikes);
      }
    }
  }

  private buildPickupsAndProps(): void {
    // Pickups (Snacks & Dollarydoos)
    for (const item of this.level.pickups) {
      if (item.kind === 'dollarydoo') {
        const coin = this.pickupsGroup.create(
          item.x,
          item.y,
          'coin-dollarydoo-0',
        ) as Phaser.Physics.Arcade.Sprite;
        coin.play('anim-coin');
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
        snack.setData('kind', 'snack');
        snack.setData('snackType', snackType);
        this.tweens.add({
          targets: snack,
          y: item.y - 5,
          duration: 850 + Math.random() * 250,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      }
    }

    // Giant Emu / Mystery Eggs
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
      this.eggs.push({
        sprite: eggSprite,
        reward: eggDef.reward,
        hits: 0,
        opened: false,
      });
    }

    // Checkpoints
    for (const cp of this.level.checkpoints) {
      const spr = this.add.sprite(cp.x, cp.y, 'prop-checkpoint-off').setDepth(4);
      this.add
        .text(cp.x, cp.y - 26, cp.label, {
          fontFamily: '"Courier New", monospace',
          fontSize: '8px',
          fontStyle: 'bold',
          color: '#fef08a',
          stroke: '#0f172a',
          strokeThickness: 2,
        })
        .setOrigin(0.5)
        .setDepth(4);
      this.checkpoints.push({
        sprite: spr,
        x: cp.x,
        y: cp.y,
        label: cp.label,
        activated: false,
      });
    }

    // Aussie Signposts
    for (const sign of this.level.signposts) {
      this.add.sprite(sign.x, sign.y, 'prop-signpost').setDepth(3);
      this.signposts.push({ x: sign.x, text: sign.text, shown: false });
    }

    // Finale Story Visual: Digger the Kelpie & Golden Meat Pie waiting at Tasmania Finale!
    if (this.level.isFinale) {
      const diggerX = this.level.worldWidth - 52;
      const digger = this.add.sprite(diggerX, 294, 'digger-kelpie-0').setDepth(6);
      digger.play('anim-digger');
      const pie = this.add.sprite(diggerX - 24, 298, 'golden-meat-pie').setDepth(6);
      this.tweens.add({
        targets: pie,
        y: 290,
        duration: 750,
        yoyo: true,
        repeat: -1,
      });
    }
  }

  private buildEnemies(): void {
    const flyingTypes = new Set<EnemyType>([
      'magpie',
      'bluebottle',
      'possum',
      'seagull',
      'box-stinger',
      'drop-bear',
    ]);

    for (const def of this.level.enemies) {
      const flying = flyingTypes.has(def.type);
      const spr = this.physics.add.sprite(def.x, def.y, `enemy-${def.type}-0`);
      spr.play(`anim-enemy-${def.type}`);
      spr.setDepth(8);
      const body = spr.body as Phaser.Physics.Arcade.Body;
      body.setAllowGravity(!flying);
      body.setCollideWorldBounds(false);

      if (!flying) {
        this.physics.add.collider(spr, this.staticPlatforms);
      }

      this.enemies.push({
        sprite: spr,
        type: def.type,
        homeX: def.x,
        homeY: def.y,
        patrolWidth: def.patrolWidth,
        speed: def.speed,
        dir: -1,
        flying,
        hopTimer: 800 + Math.random() * 1200,
        hp: def.type === 'saltie' || def.type === 'cassowary' || def.type === 'boxing-roo' ? 2 : 1,
      });
    }
  }

  private buildBoss(): void {
    const b = this.level.boss;
    const spr = this.physics.add.sprite(b.x, b.y, `boss-${b.archetype}-0`);
    spr.play(`anim-boss-${b.archetype}`);
    spr.setDepth(9);
    const body = spr.body as Phaser.Physics.Arcade.Body;
    const flyingBoss = b.archetype === 'swoopzilla' || b.archetype === 'bunyip';
    body.setAllowGravity(!flyingBoss);
    body.setCollideWorldBounds(true);

    if (!flyingBoss) {
      this.physics.add.collider(spr, this.staticPlatforms);
    }

    this.bossSprite = spr;
  }

  private buildWeatherOverlay(): void {
    if (this.level.weather === 'none') return;
    const count = 26;
    const color =
      this.level.weather === 'outback-heat'
        ? 0xfde047
        : this.level.weather === 'alpine-wind'
          ? 0xf1f5f9
          : 0xbae6fd;

    for (let i = 0; i < count; i++) {
      const w = this.level.weather === 'alpine-wind' ? 3 : 2;
      const h = this.level.weather === 'outback-heat' ? 3 : 8;
      const p = this.add
        .rectangle(Math.random() * 640, Math.random() * 360, w, h, color, 0.55)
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

    // Parallax scroll synced to camera
    const camX = this.cameras.main.scrollX;
    this.farBg.tilePositionX = camX * 0.22;
    this.midBg.tilePositionX = camX * 0.5;

    this.updateMovingPlatforms(dtSec);
    this.updateWeather(dtMs, dtSec);
    this.updatePlayerMovement(input, dtMs, dtSec);
    this.updateVitalityAndTimers(dtMs, dtSec);
    this.updateBoomerangs(dtMs);
    this.updateEggs();
    this.updateCheckpointsAndSignposts();
    this.updateBuddy(dtMs);
    this.updateEnemies(dtMs);
    this.updateSpawners(dtMs);
    this.updateBoss(dtMs);

    this.emitHudSnapshot();
  }

  private updateMovingPlatforms(dtSec: number): void {
    const pBody = this.player.body as Phaser.Physics.Arcade.Body;
    for (const mp of this.movingPlatforms) {
      mp.phase += (mp.speed / Math.max(20, mp.range)) * dtSec;
      const offset = Math.sin(mp.phase) * mp.range;
      const targetX = mp.axis === 'x' ? mp.originX + offset : mp.originX;
      const targetY = mp.axis === 'y' ? mp.originY + offset : mp.originY;
      const dx = targetX - mp.lastX;
      const dy = targetY - mp.lastY;

      mp.sprite.setPosition(targetX, targetY);
      mp.body.updateFromGameObject();

      // Carry player smoothly if standing atop this moving platform
      const standingOn =
        pBody.touching.down &&
        Math.abs(pBody.bottom - mp.body.top) <= 10 &&
        this.player.x >= mp.body.left - 10 &&
        this.player.x <= mp.body.right + 10;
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
          this.windForceX = -22;
          this.showToast('MELBOURNE WEATHER: SUDDEN SHOWER!', '#38bdf8', 2000);
        } else if (this.weatherPhase === 'rain') {
          this.weatherPhase = 'wind';
          this.windForceX = -58;
          this.showToast('MELBOURNE WEATHER: ROARING SOUTHERLY!', '#94a3b8', 2000);
        } else {
          this.weatherPhase = 'clear';
          this.windForceX = 0;
          this.showToast('MELBOURNE WEATHER: SUNNY AGAIN!', '#facc15', 1800);
        }
      }
    } else if (this.level.weather === 'alpine-wind') {
      this.windForceX = -32;
    }

    const active =
      this.level.weather !== 'four-seasons' || this.weatherPhase !== 'clear';

    for (const p of this.weatherParticles) {
      p.setVisible(active);
      if (!active) continue;
      if (this.level.weather === 'outback-heat') {
        p.y -= 28 * dtSec;
        p.x += Math.sin(this.elapsedSec * 2 + p.y * 0.05) * 14 * dtSec;
        if (p.y < -8) {
          p.y = 368;
          p.x = Math.random() * 640;
        }
      } else {
        p.y += (this.level.weather === 'alpine-wind' ? 95 : 230) * dtSec;
        p.x += (this.windForceX * 2.2 - 35) * dtSec;
        if (p.y > 368) {
          p.y = -8;
          p.x = Math.random() * 680;
        }
        if (p.x < -8) p.x = 648;
      }
    }
  }

  private updatePlayerMovement(
    input: ReturnType<InputManager['poll']>,
    dtMs: number,
    _dtSec: number,
  ): void {
    const body = this.player.body as Phaser.Physics.Arcade.Body;
    const onGround = body.blocked.down || body.touching.down;

    if (onGround) {
      this.coyoteTimer = 110;
      this.airJumpsUsed = 0;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dtMs);
    }

    if (input.jumpJustPressed) {
      this.jumpBufferTimer = 125;
    } else {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dtMs);
    }

    // Horizontal speed with upgrades, surfboard, espresso turbo & invincibility
    const espressoActive = this.buddyActiveTimer > 0 && this.buddyId === 'macca';
    let moveSpeed = this.hasDoublePluggers ? 205 : 182;
    if (this.hasSurfboard) moveSpeed += 48;
    if (espressoActive) moveSpeed += 54;
    if (this.invincibleTimer > 0) moveSpeed += 38;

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

    // Jump + Double-Pluggers Double Jump + Bazza Keepy-Uppy Balloon Bounce!
    const bazzaActive = this.buddyActiveTimer > 0 && this.buddyId === 'bazza';

    if (this.jumpBufferTimer > 0) {
      if (this.coyoteTimer > 0) {
        const jumpVel = this.hasSurfboard ? -415 : -390;
        body.setVelocityY(jumpVel);
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        soundEngine.playSfx('jump');
      } else if (bazzaActive) {
        // Keepy-Uppy balloon floaty bounce + playful bark ring!
        body.setVelocityY(-355);
        this.jumpBufferTimer = 0;
        soundEngine.playSfx('keepy-uppy');
        this.triggerKeepyUppyBark();
      } else if (this.hasDoublePluggers && this.airJumpsUsed < 1) {
        body.setVelocityY(-365);
        this.airJumpsUsed++;
        this.jumpBufferTimer = 0;
        soundEngine.playSfx('double-jump');
        this.spawnPixelBurst(this.player.x, this.player.y + 12, 0xfacc15, 6);
      }
    }

    // Variable jump height cut when releasing Jump early
    if (!input.jumpHeld && body.velocity.y < -150) {
      body.setVelocityY(body.velocity.y * 0.85);
    }

    // Boomerang throw
    this.throwCooldownTimer = Math.max(0, this.throwCooldownTimer - dtMs);
    if (input.throwJustPressed && this.throwCooldownTimer <= 0) {
      this.throwBoomerang();
    }

    // Manual Buddy Summon when charged to 100%
    if (input.buddyJustPressed) {
      if (this.buddyCharge >= 100 && this.buddyActiveTimer <= 0) {
        this.buddyCharge = 0;
        this.activateBuddy();
      }
    }

    // Rescue from falling off bottom of world
    if (this.player.y > this.level.worldHeight + 24) {
      if (this.buddyActiveTimer > 0 && this.buddyId === 'wedge') {
        this.player.setPosition(this.player.x, 180);
        body.setVelocityY(-340);
        soundEngine.playSfx('buddy');
        this.showToast('WEDGE SWOOP RESCUE!', '#c084fc', 1600);
      } else {
        this.loseLife('Fell off the track, mate!');
      }
    }

    // Player Animation Selection
    if (this.hurtInvulnTimer > 1100) {
      this.player.setTexture(`hero-${this.heroId}-hurt`);
    } else if (this.hasSurfboard) {
      this.player.setTexture(`hero-${this.heroId}-surf`);
    } else if (!onGround) {
      this.player.setTexture(`hero-${this.heroId}-jump`);
    } else if (this.throwCooldownTimer > 140) {
      this.player.setTexture(`hero-${this.heroId}-throw`);
    } else if (Math.abs(body.velocity.x) > 25) {
      if (this.player.anims.currentAnim?.key !== `anim-hero-${this.heroId}-run`) {
        this.player.play(`anim-hero-${this.heroId}-run`, true);
      }
    } else {
      this.player.stop();
      this.player.setTexture(`hero-${this.heroId}-idle`);
    }
  }

  private updateVitalityAndTimers(dtMs: number, dtSec: number): void {
    // Classic Wonder Boy draining Tucker bar
    if (!this.bossDefeated) {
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

    // Hurt flashing
    if (this.hurtInvulnTimer > 0) {
      this.hurtInvulnTimer = Math.max(0, this.hurtInvulnTimer - dtMs);
      this.player.setAlpha(Math.floor(this.hurtInvulnTimer / 80) % 2 === 0 ? 1 : 0.35);
    } else {
      this.player.setAlpha(1);
    }

    // Vegemite Invincibility glow
    if (this.invincibleTimer > 0) {
      this.invincibleTimer = Math.max(0, this.invincibleTimer - dtMs);
      const colors = [0xfacc15, 0x4ade80, 0x38bdf8, 0xf97316];
      const tint = colors[Math.floor(this.elapsedSec * 14) % colors.length];
      this.player.setTint(tint);
      if (this.invincibleTimer <= 0) {
        this.player.clearTint();
      }
    }

    // Rotten Bin-Juice Curse Cloud
    if (this.rottenCurseTimer > 0) {
      this.rottenCurseTimer = Math.max(0, this.rottenCurseTimer - dtMs);
      if (this.rottenCloud) {
        this.rottenCloud.setPosition(
          this.player.x - this.facing * 24,
          this.player.y - 26 + Math.sin(this.elapsedSec * 7) * 4,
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
    const stats = getBoomerangStats(this.hasSteelBoomerang, espressoActive);
    if (this.boomerangs.length >= stats.maxActive) return;

    this.throwCooldownTimer = stats.cooldownMs;
    const key = this.hasSteelBoomerang ? 'boomerang-steel-0' : 'boomerang-0';
    const anim = this.hasSteelBoomerang ? 'anim-boomerang-steel' : 'anim-boomerang';

    const spr = this.physics.add.sprite(this.player.x + this.facing * 14, this.player.y - 2, key);
    spr.play(anim);
    spr.setDepth(11);
    const bBody = spr.body as Phaser.Physics.Arcade.Body;
    bBody.setAllowGravity(false);
    bBody.setVelocityX(this.facing * stats.speed);

    this.boomerangs.push({
      sprite: spr,
      startX: spr.x,
      dir: this.facing,
      maxDistance: stats.maxDistance,
      speed: stats.speed,
      damage: stats.damage,
      returning: false,
      ageMs: 0,
    });

    soundEngine.playSfx('boomerang');
  }

  private updateBoomerangs(dtMs: number): void {
    for (let i = this.boomerangs.length - 1; i >= 0; i--) {
      const b = this.boomerangs[i];
      b.ageMs += dtMs;

      if (!b.returning && Math.abs(b.sprite.x - b.startX) >= b.maxDistance) {
        b.returning = true;
      }

      if (b.returning) {
        const angle = Phaser.Math.Angle.Between(
          b.sprite.x,
          b.sprite.y,
          this.player.x,
          this.player.y - 4,
        );
        b.sprite.setVelocity(Math.cos(angle) * b.speed * 1.15, Math.sin(angle) * b.speed * 1.15);

        const dist = Phaser.Math.Distance.Between(
          b.sprite.x,
          b.sprite.y,
          this.player.x,
          this.player.y,
        );
        if (dist < 22 || b.ageMs > 2300) {
          b.sprite.destroy();
          this.boomerangs.splice(i, 1);
          continue;
        }
      } else if (b.ageMs > 2200) {
        b.sprite.destroy();
        this.boomerangs.splice(i, 1);
        continue;
      }

      // Boomerang grabs Dollarydoos in flight!
      this.physics.overlap(b.sprite, this.pickupsGroup, (_boom, item) => {
        const pickup = item as Phaser.Physics.Arcade.Sprite;
        if (pickup.getData('kind') === 'dollarydoo') {
          this.collectPickup(pickup);
        }
      });

      // Boomerang hits Giant Eggs
      for (const egg of this.eggs) {
        if (!egg.opened && this.physics.overlap(b.sprite, egg.sprite)) {
          this.hitEgg(egg);
          b.returning = true;
        }
      }

      // Boomerang hits Enemies
      for (let eIdx = this.enemies.length - 1; eIdx >= 0; eIdx--) {
        const enemy = this.enemies[eIdx];
        if (this.physics.overlap(b.sprite, enemy.sprite)) {
          this.damageEnemy(eIdx, b.damage);
          if (!this.hasSteelBoomerang) {
            b.returning = true;
          }
          break;
        }
      }

      // Boomerang hits Boss
      if (
        this.bossTriggered &&
        !this.bossDefeated &&
        this.bossSprite &&
        this.physics.overlap(b.sprite, this.bossSprite)
      ) {
        this.damageBoss(b.damage);
        b.returning = true;
      }
    }
  }

  private updateEggs(): void {
    const pBody = this.player.body as Phaser.Physics.Arcade.Body;
    for (const egg of this.eggs) {
      if (egg.opened) continue;
      if (this.physics.overlap(this.player, egg.sprite)) {
        // Stomping or bumping cracks the egg!
        if (pBody.velocity.y > 40) {
          this.player.setVelocityY(-280);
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
    this.tweens.add({
      targets: egg.sprite,
      y: egg.sprite.y - 8,
      duration: 90,
      yoyo: true,
    });

    if (egg.hits < 2) {
      if (egg.reward === 'surfboard' || egg.reward === 'boomerang') {
        egg.sprite.setTexture('egg-cracked');
      }
      return;
    }

    egg.opened = true;
    const ex = egg.sprite.x;
    const ey = egg.sprite.y;
    this.spawnPixelBurst(ex, ey, 0xfef08a, 14);
    egg.sprite.destroy();

    switch (egg.reward) {
      case 'surfboard': {
        const board = this.pickupsGroup.create(ex, ey - 10, 'item-surfboard') as Phaser.Physics.Arcade.Sprite;
        board.setData('kind', 'surfboard');
        this.tweens.add({ targets: board, y: ey - 22, duration: 350, yoyo: true, repeat: -1 });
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
        this.rottenCloud = this.add.sprite(this.player.x - 24, this.player.y - 26, 'prop-rotten-cloud').setDepth(12);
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
      .sprite(this.player.x - 26, this.player.y - 16, `${profile.spriteKey}-0`)
      .setDepth(11);
    this.buddySprite.play(`anim-${profile.spriteKey}`);

    if (this.buddyBalloon) {
      this.buddyBalloon.destroy();
      this.buddyBalloon = undefined;
    }
    if (this.buddyId === 'bazza') {
      this.buddyBalloon = this.add.sprite(this.player.x, this.player.y - 34, 'item-balloon').setDepth(12);
    }

    // Immediate activation bonuses
    if (this.buddyId === 'bushie-trev') {
      this.vitality = Math.min(MAX_VITALITY, this.vitality + 45);
      // Drop 2 bonus Aussie snacks ahead!
      for (const offset of [70, 130]) {
        const snack = this.pickupsGroup.create(
          Math.min(this.level.worldWidth - 60, this.player.x + offset),
          this.player.y - 18,
          'snack-meat-pie',
        ) as Phaser.Physics.Arcade.Sprite;
        snack.setData('kind', 'snack');
        snack.setData('snackType', 'meat-pie');
      }
    }

    this.showToast(`${this.level.buddy.name.toUpperCase()}: "${this.level.buddy.quip}"`, profile.accentColor, 3000);
  }

  private triggerKeepyUppyBark(): void {
    const ring = this.add.circle(this.player.x, this.player.y, 12, 0x38bdf8, 0.25).setStrokeStyle(2, 0xfacc15);
    this.tweens.add({
      targets: ring,
      scale: 4.5,
      alpha: 0,
      duration: 320,
      onComplete: () => ring.destroy(),
    });

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const dist = Phaser.Math.Distance.Between(
        this.player.x,
        this.player.y,
        this.enemies[i].sprite.x,
        this.enemies[i].sprite.y,
      );
      if (dist <= 95) {
        this.damageEnemy(i, 2);
      }
    }
  }

  private updateBuddy(dtMs: number): void {
    // Update active buddy buoys (Hopo / Wedge projectiles)
    for (let i = this.buddyBuoys.length - 1; i >= 0; i--) {
      const proj = this.buddyBuoys[i];
      proj.ageMs += dtMs;
      proj.sprite.angle += 10;

      let consumed = proj.ageMs > 1800;
      for (let eIdx = this.enemies.length - 1; eIdx >= 0; eIdx--) {
        if (this.physics.overlap(proj.sprite, this.enemies[eIdx].sprite)) {
          this.damageEnemy(eIdx, 2);
          consumed = true;
          break;
        }
      }
      if (
        !consumed &&
        this.bossTriggered &&
        !this.bossDefeated &&
        this.bossSprite &&
        this.physics.overlap(proj.sprite, this.bossSprite)
      ) {
        this.damageBoss(1);
        consumed = true;
      }

      if (consumed) {
        proj.sprite.destroy();
        this.buddyBuoys.splice(i, 1);
      }
    }

    if (this.buddyActiveTimer <= 0 || !this.buddySprite) return;

    this.buddyActiveTimer = Math.max(0, this.buddyActiveTimer - dtMs);

    const leadOffset = this.buddyId === 'crikey-steve' ? this.facing * 32 : -this.facing * 26;
    const targetX = this.player.x + leadOffset;
    const targetY = this.player.y - 16 + Math.sin(this.elapsedSec * 6) * 6;
    this.buddySprite.x = Phaser.Math.Linear(this.buddySprite.x, targetX, 0.16);
    this.buddySprite.y = Phaser.Math.Linear(this.buddySprite.y, targetY, 0.16);
    this.buddySprite.setFlipX(this.facing < 0);

    if (this.buddyBalloon) {
      this.buddyBalloon.setPosition(
        this.player.x,
        this.player.y - 34 + Math.sin(this.elapsedSec * 5) * 4,
      );
    }

    // Crikey Steve automatically wrestles enemies in front!
    if (this.buddyId === 'crikey-steve') {
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const dist = Phaser.Math.Distance.Between(
          this.buddySprite.x,
          this.buddySprite.y,
          this.enemies[i].sprite.x,
          this.enemies[i].sprite.y,
        );
        if (dist <= 62) {
          this.damageEnemy(i, 3);
          this.spawnFloatingText(this.buddySprite.x, this.buddySprite.y - 18, 'CRIKEY!', '#a3e635');
        }
      }
    }

    // Periodic Buddy Attacks (Hopo buoys, Wedge dive-bombs)
    this.buddyActionTimer -= dtMs;
    if (this.buddyActionTimer <= 0) {
      if (this.buddyId === 'hopo') {
        this.buddyActionTimer = 1050;
        const buoy = this.physics.add.sprite(this.buddySprite.x, this.buddySprite.y, 'item-buoy');
        (buoy.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);
        buoy.setVelocityX(this.facing * 280);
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
        feather.setVelocity(this.facing * 260, 75);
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
      this.spawnFloatingText(ix, iy - 10, `+$${gained}`, '#facc15');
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
      this.spawnFloatingText(ix, iy - 10, `${cfg.label}!`, '#4ade80');
    }
  }

  private updateCheckpointsAndSignposts(): void {
    for (const cp of this.checkpoints) {
      if (!cp.activated && Math.abs(this.player.x - cp.x) < 34) {
        cp.activated = true;
        cp.sprite.setTexture('prop-checkpoint-on');
        this.respawnX = cp.x;
        this.respawnY = cp.y - 12;
        this.vitality = Math.min(MAX_VITALITY, this.vitality + 40);
        soundEngine.playSfx('checkpoint');
        this.spawnPixelBurst(cp.x, cp.y - 10, 0x4ade80, 12);
        this.showToast(`CHECKPOINT: ${cp.label}!`, '#4ade80', 2200);
      }
    }

    for (const sign of this.signposts) {
      if (!sign.shown && Math.abs(this.player.x - sign.x) < 42) {
        sign.shown = true;
        this.showToast(sign.text, '#fef08a', 3000);
      }
    }
  }

  private updateEnemies(dtMs: number): void {
    const frozenByTrev = this.buddyActiveTimer > 0 && this.buddyId === 'bushie-trev';
    const pBody = this.player.body as Phaser.Physics.Arcade.Body;

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const enemy = this.enemies[i];
      const spr = enemy.sprite;
      const body = spr.body as Phaser.Physics.Arcade.Body;

      if (frozenByTrev) {
        body.setVelocity(0, 0);
        spr.setTint(0x7dd3fc);
      } else {
        spr.clearTint();
        const minX = enemy.homeX - enemy.patrolWidth / 2;
        const maxX = enemy.homeX + enemy.patrolWidth / 2;
        if (spr.x <= minX) enemy.dir = 1;
        if (spr.x >= maxX) enemy.dir = -1;

        body.setVelocityX(enemy.dir * enemy.speed);
        spr.setFlipX(enemy.dir < 0);

        if (enemy.flying) {
          let targetY = enemy.homeY + Math.sin(this.elapsedSec * 3.5 + i) * 16;
          // Magpies & Drop Bears swoop slightly when player nears!
          if (
            (enemy.type === 'magpie' || enemy.type === 'drop-bear') &&
            Math.abs(this.player.x - spr.x) < 110 &&
            this.player.y > spr.y
          ) {
            targetY = Math.min(285, enemy.homeY + 62);
          }
          spr.y = Phaser.Math.Linear(spr.y, targetY, 0.06);
        } else {
          // Cane Toads & Boxing Roos periodically hop!
          if (enemy.type === 'cane-toad' || enemy.type === 'boxing-roo') {
            enemy.hopTimer -= dtMs;
            if (enemy.hopTimer <= 0 && (body.blocked.down || body.touching.down)) {
              enemy.hopTimer = 1500 + Math.random() * 900;
              body.setVelocityY(-260);
            }
          }
        }
      }

      // Player vs Enemy contact
      if (this.physics.overlap(this.player, spr)) {
        const steveShield = this.buddyActiveTimer > 0 && this.buddyId === 'crikey-steve';
        const isStomp = pBody.velocity.y > 40 && pBody.bottom <= spr.y + 8;

        if (this.invincibleTimer > 0 || steveShield) {
          this.damageEnemy(i, 3);
        } else if (isStomp) {
          this.player.setVelocityY(-300);
          this.damageEnemy(i, 1);
        } else {
          this.damagePlayer(false);
        }
      }
    }
  }

  private damageEnemy(index: number, dmg: number): void {
    const enemy = this.enemies[index];
    if (!enemy) return;
    enemy.hp -= dmg;
    if (enemy.hp > 0) {
      soundEngine.playSfx('boss-hit');
      enemy.sprite.setTintFill(0xffffff);
      this.time.delayedCall(90, () => {
        if (enemy.sprite.active) enemy.sprite.clearTint();
      });
      return;
    }

    const ex = enemy.sprite.x;
    const ey = enemy.sprite.y;
    this.spawnPixelBurst(ex, ey, 0xfacc15, 10);
    enemy.sprite.destroy();
    this.enemies.splice(index, 1);

    this.score += 180;
    this.buddyCharge = Math.min(100, this.buddyCharge + 14);
    soundEngine.playSfx('egg-crack');

    // Drop a shiny Dollarydoo coin!
    const coin = this.pickupsGroup.create(ex, ey - 8, 'coin-dollarydoo-0') as Phaser.Physics.Arcade.Sprite;
    coin.play('anim-coin');
    coin.setData('kind', 'dollarydoo');
    coin.setData('value', 5);
  }

  private updateSpawners(dtMs: number): void {
    const frozenByTrev = this.buddyActiveTimer > 0 && this.buddyId === 'bushie-trev';
    for (const sp of this.spawners) {
      if (Math.abs(this.player.x - sp.x) > 560) continue;
      sp.timer -= dtMs;
      if (sp.timer <= 0 && !frozenByTrev) {
        sp.timer = sp.intervalMs;
        const boulder = this.rollingBoulders.create(
          sp.x,
          sp.y,
          'item-boulder',
        ) as Phaser.Physics.Arcade.Sprite;
        boulder.setVelocityX(-sp.speed);
        boulder.setBounce(0.35);
        this.time.delayedCall(4500, () => {
          if (boulder.active) boulder.destroy();
        });
      }
    }

    for (const obj of this.rollingBoulders.getChildren()) {
      const spr = obj as Phaser.Physics.Arcade.Sprite;
      spr.angle -= 8;
    }
  }

  private updateBoss(dtMs: number): void {
    const bossDef = this.level.boss;
    if (!this.bossSprite || this.bossDefeated) return;

    // Trigger Boss Arena lock when player crosses threshold
    if (!this.bossTriggered && this.player.x >= bossDef.arenaStartX + 36) {
      this.bossTriggered = true;
      this.cameras.main.setBounds(
        bossDef.arenaStartX,
        0,
        this.level.worldWidth - bossDef.arenaStartX,
        this.level.worldHeight,
      );

      // Seal arena left wall so player stays in the boss fight
      this.arenaLeftWall = this.add.rectangle(bossDef.arenaStartX + 4, 180, 10, 360, 0x000000, 0);
      this.physics.add.existing(this.arenaLeftWall, true);
      this.physics.add.collider(this.player, this.arenaLeftWall);

      soundEngine.playMusic('boss');
      if (bossDef.archetype === 'mega-tram') {
        soundEngine.playSfx('tram-bell');
      } else {
        soundEngine.playSfx('kookaburra');
      }
      this.showToast(`${bossDef.name.toUpperCase()}: "${bossDef.introQuip}"`, '#f87171', 3500);
    }

    if (!this.bossTriggered) return;

    // Update Boss Projectiles
    for (let i = this.bossProjectiles.length - 1; i >= 0; i--) {
      const proj = this.bossProjectiles[i];
      proj.ageMs += dtMs;
      proj.sprite.angle += 9;
      if (this.physics.overlap(this.player, proj.sprite)) {
        proj.sprite.destroy();
        this.bossProjectiles.splice(i, 1);
        this.damagePlayer(false);
        continue;
      }
      if (proj.ageMs > 3200) {
        proj.sprite.destroy();
        this.bossProjectiles.splice(i, 1);
      }
    }

    if (this.bossHitFlashTimer > 0) {
      this.bossHitFlashTimer = Math.max(0, this.bossHitFlashTimer - dtMs);
      if (this.bossHitFlashTimer <= 0) {
        this.bossSprite.clearTint();
      }
    }

    const body = this.bossSprite.body as Phaser.Physics.Arcade.Body;
    const minArenaX = bossDef.arenaStartX + 56;
    const maxArenaX = this.level.worldWidth - 64;
    const phase2 = this.bossHp <= Math.ceil(this.bossMaxHp * 0.5);
    const speedMult = phase2 ? 1.28 : 1;

    if (this.bossSprite.x <= minArenaX) this.bossDir = 1;
    if (this.bossSprite.x >= maxArenaX) this.bossDir = -1;

    body.setVelocityX(this.bossDir * bossDef.speed * speedMult);
    this.bossSprite.setFlipX(this.bossDir > 0);

    // Archetype-specific movement & attack telegraphs
    if (bossDef.archetype === 'swoopzilla' || bossDef.archetype === 'bunyip') {
      const hoverY = bossDef.archetype === 'bunyip' ? 210 : 185;
      this.bossSprite.y = hoverY + Math.sin(this.elapsedSec * (phase2 ? 3.8 : 2.5)) * 58;
    }

    this.bossActionTimer -= dtMs;
    if (this.bossActionTimer <= 0) {
      this.bossActionTimer = phase2 ? 1450 : 2100;

      if (
        (bossDef.archetype === 'big-bruce' || bossDef.archetype === 'bazza-claw') &&
        (body.blocked.down || body.touching.down)
      ) {
        body.setVelocityY(-410);
      }

      if (bossDef.archetype === 'mega-tram') {
        soundEngine.playSfx('tram-bell');
        this.bossDir = this.player.x < this.bossSprite.x ? -1 : 1;
        body.setVelocityX(this.bossDir * bossDef.speed * 1.55);
      }

      // Fire telegraphed projectile toward player
      const shots = bossDef.archetype === 'bunyip' && phase2 ? [-0.22, 0, 0.22] : [0];
      const baseAngle = Phaser.Math.Angle.Between(
        this.bossSprite.x,
        this.bossSprite.y,
        this.player.x,
        this.player.y,
      );
      for (const spread of shots) {
        const ang = baseAngle + spread;
        const projKey =
          bossDef.archetype === 'bazza-claw'
            ? 'item-boulder'
            : bossDef.archetype === 'bunyip'
              ? 'egg-rotten'
              : 'prop-rotten-cloud';
        const pSpr = this.physics.add.sprite(this.bossSprite.x, this.bossSprite.y, projKey);
        pSpr.setScale(0.8);
        pSpr.setDepth(10);
        (pSpr.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);
        pSpr.setVelocity(Math.cos(ang) * 185, Math.sin(ang) * 185);
        this.bossProjectiles.push({ sprite: pSpr, ageMs: 0 });
      }
    }

    // Contact with Boss
    if (this.physics.overlap(this.player, this.bossSprite)) {
      const pBody = this.player.body as Phaser.Physics.Arcade.Body;
      const isStomp = pBody.velocity.y > 40 && pBody.bottom <= this.bossSprite.y + 4;
      if (isStomp) {
        this.player.setVelocityY(-340);
        this.damageBoss(1);
      } else {
        this.damagePlayer(false);
      }
    }
  }

  private damageBoss(dmg: number): void {
    if (!this.bossSprite || this.bossDefeated || this.bossHitFlashTimer > 0) return;

    this.bossHp = Math.max(0, this.bossHp - dmg);
    this.bossHitFlashTimer = 220;
    this.bossSprite.setTintFill(0xffffff);
    soundEngine.playSfx('boss-hit');
    this.score += 150;
    this.buddyCharge = Math.min(100, this.buddyCharge + 10);

    if (this.bossHp <= 0) {
      this.handleBossDefeat();
    }
  }

  private handleBossDefeat(): void {
    this.bossDefeated = true;
    this.isTransitioning = true;
    soundEngine.playSfx('boss-defeat');
    soundEngine.playMusic('victory');

    // Clear boss projectiles
    for (const p of this.bossProjectiles) p.sprite.destroy();
    this.bossProjectiles = [];

    if (this.bossSprite) {
      const bx = this.bossSprite.x;
      const by = this.bossSprite.y;
      this.spawnPixelBurst(bx, by, 0xfacc15, 28);
      this.spawnPixelBurst(bx, by, 0x4ade80, 20);
      this.bossSprite.destroy();
      this.bossSprite = undefined;
    }

    this.score += 2000;
    this.dollarydoosCollected += this.level.isFinale ? 80 : 35;

    this.showToast(
      `${this.level.boss.name.toUpperCase()}: "${this.level.boss.defeatQuip}"`,
      '#4ade80',
      2800,
    );

    this.time.delayedCall(2200, () => {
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
      this.player.setVelocityY(-440);
      soundEngine.playSfx('spring');
      this.showToast(
        this.buddyId === 'hopo' ? 'HOPO RESCUE BUOY BOUNCE!' : 'WEDGE SKY RESCUE!',
        '#38bdf8',
        1500,
      );
      return;
    }
    this.loseLife('Splashed into the drink!');
  }

  private damagePlayer(instantHazard: boolean): void {
    if (this.hurtInvulnTimer > 0 || this.invincibleTimer > 0 || this.isTransitioning) return;
    if (this.buddyActiveTimer > 0 && this.buddyId === 'crikey-steve') return;

    this.tookDamage = true;

    // Surfboard absorbs 1 hit like classic Wonder Boy skateboard!
    if (!instantHazard && this.hasSurfboard) {
      this.hasSurfboard = false;
      this.hurtInvulnTimer = 1400;
      this.player.setVelocityY(-260);
      soundEngine.playSfx('hurt');
      this.spawnPixelBurst(this.player.x, this.player.y + 10, 0xfacc15, 12);
      this.showToast('SURFBOARD TOOK THE HIT!', '#facc15', 1600);
      return;
    }

    // Akubra Armour absorbs 1 hit!
    if (!instantHazard && this.hasArmour) {
      this.hasArmour = false;
      this.hurtInvulnTimer = 1400;
      this.player.setVelocityY(-260);
      soundEngine.playSfx('hurt');
      this.spawnPixelBurst(this.player.x, this.player.y, 0x38bdf8, 12);
      this.showToast('AKUBRA ARMOUR SAVED YOU!', '#38bdf8', 1600);
      return;
    }

    // Standard Wonder Boy Vitality hit
    this.vitality = Math.max(0, this.vitality - (instantHazard ? 45 : 32));
    this.hurtInvulnTimer = 1400;
    this.player.setVelocityY(-270);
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
      saveManager.setLives(3); // Reset lives to 3 on Game Over so retry feels fair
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

    // Respawn cleanly at last checkpoint or Boss Arena start if already in boss fight
    const rx = this.bossTriggered ? this.level.boss.arenaStartX + 48 : this.respawnX;
    const ry = this.bossTriggered ? 265 : this.respawnY;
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
      x: tile.x + 2,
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
      const p = this.add.rectangle(x, y, 4, 4, color).setDepth(14);
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const dist = 16 + Math.random() * 34;
      this.tweens.add({
        targets: p,
        x: x + Math.cos(ang) * dist,
        y: y + Math.sin(ang) * dist,
        alpha: 0,
        duration: 320 + Math.random() * 180,
        onComplete: () => p.destroy(),
      });
    }
  }

  private spawnFloatingText(x: number, y: number, msg: string, color: string): void {
    const txt = this.add
      .text(x, y, msg, {
        fontFamily: '"Courier New", monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color,
        stroke: '#0f172a',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(16);

    this.tweens.add({
      targets: txt,
      y: y - 24,
      alpha: 0,
      duration: 750,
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
    if (this.level.weather === 'outback-heat') return '42°C HEAT';
    if (this.level.weather === 'alpine-wind') return 'ALPINE';
    return '';
  }

  private emitHudSnapshot(): void {
    const snapshot: HudSnapshot = {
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
      bossActive: this.bossTriggered && !this.bossDefeated,
      bossName: this.level.boss.name,
      bossHp: this.bossHp,
      bossMaxHp: this.bossMaxHp,
      paused: this.isPaused,
    };
    this.events.emit('hud:update', snapshot);
  }
}
