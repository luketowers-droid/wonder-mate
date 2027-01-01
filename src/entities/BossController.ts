import Phaser from 'phaser';
import { soundEngine } from '../audio/SoundEngine';
import type { LevelDefinition } from '../levels/schema';

interface BossProjectile {
  sprite: Phaser.Physics.Arcade.Sprite;
  ageMs: number;
}

/**
 * Multi-phase HD 16-bit Wonder Boy in Monster Land Boss Arena Controller.
 */
export class BossController {
  triggered = false;
  defeated = false;
  hp: number;
  readonly maxHp: number;
  sprite?: Phaser.Physics.Arcade.Sprite;

  private dir = -1;
  private actionTimer = 1200;
  private hitFlashTimer = 0;
  private projectiles: BossProjectile[] = [];
  private arenaLeftWall?: Phaser.GameObjects.Rectangle;

  constructor(
    private scene: Phaser.Scene,
    private level: LevelDefinition,
    staticPlatforms: Phaser.Physics.Arcade.StaticGroup,
  ) {
    this.hp = level.boss.maxHp;
    this.maxHp = level.boss.maxHp;

    const b = level.boss;
    const spr = scene.physics.add.sprite(b.x, b.y, `boss-${b.archetype}-0`);
    spr.play(`anim-boss-${b.archetype}`);
    spr.setDepth(9);
    const body = spr.body as Phaser.Physics.Arcade.Body;
    const flyingBoss = b.archetype === 'swoopzilla' || b.archetype === 'bunyip';
    body.setAllowGravity(!flyingBoss);
    body.setCollideWorldBounds(true);
    body.setSize(spr.width * 0.72, spr.height * 0.78);

    if (!flyingBoss) {
      scene.physics.add.collider(spr, staticPlatforms);
    }

    this.sprite = spr;
  }

  update(
    dtMs: number,
    elapsedSec: number,
    player: Phaser.Physics.Arcade.Sprite,
    callbacks: {
      onArenaLocked: (introText: string) => void;
      onPlayerHit: () => void;
      onStompHit: () => void;
      onBossDamaged: () => void;
      onBossDefeated: (bx: number, by: number) => void;
    },
  ): void {
    const bossDef = this.level.boss;
    if (!this.sprite || this.defeated) return;

    if (!this.triggered && player.x >= bossDef.arenaStartX + 72) {
      this.triggered = true;
      this.scene.cameras.main.setBounds(
        bossDef.arenaStartX,
        0,
        this.level.worldWidth - bossDef.arenaStartX,
        this.level.worldHeight,
      );
      this.scene.cameras.main.shake(260, 0.008);

      this.arenaLeftWall = this.scene.add.rectangle(
        bossDef.arenaStartX + 8,
        this.level.worldHeight / 2,
        16,
        this.level.worldHeight,
        0x000000,
        0,
      );
      this.scene.physics.add.existing(this.arenaLeftWall, true);
      this.scene.physics.add.collider(player, this.arenaLeftWall);

      soundEngine.playMusic('boss');
      if (bossDef.archetype === 'mega-tram') {
        soundEngine.playSfx('tram-bell');
      } else {
        soundEngine.playSfx('kookaburra');
      }

      callbacks.onArenaLocked(`${bossDef.name.toUpperCase()}: "${bossDef.introQuip}"`);
    }

    if (!this.triggered) return;

    // Update projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const proj = this.projectiles[i];
      proj.ageMs += dtMs;
      proj.sprite.angle += 9;
      if (this.scene.physics.overlap(player, proj.sprite)) {
        proj.sprite.destroy();
        this.projectiles.splice(i, 1);
        callbacks.onPlayerHit();
        continue;
      }
      if (proj.ageMs > 3600) {
        proj.sprite.destroy();
        this.projectiles.splice(i, 1);
      }
    }

    const phase2 = this.hp <= Math.ceil(this.maxHp * 0.5);

    if (this.hitFlashTimer > 0) {
      this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dtMs);
      if (this.hitFlashTimer <= 0) {
        if (phase2) {
          this.sprite.setTint(0xffb4b4);
        } else {
          this.sprite.clearTint();
        }
      }
    }

    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    const minArenaX = bossDef.arenaStartX + 105;
    const maxArenaX = this.level.worldWidth - 115;
    const speedMult = phase2 ? 1.32 : 1;

    if (this.sprite.x <= minArenaX) this.dir = 1;
    if (this.sprite.x >= maxArenaX) this.dir = -1;

    body.setVelocityX(this.dir * bossDef.speed * speedMult);
    this.sprite.setFlipX(this.dir > 0);

    if (bossDef.archetype === 'swoopzilla' || bossDef.archetype === 'bunyip') {
      const hoverY = bossDef.archetype === 'bunyip' ? 400 : 350;
      this.sprite.y = hoverY + Math.sin(elapsedSec * (phase2 ? 3.8 : 2.5)) * 115;
    }

    this.actionTimer -= dtMs;
    if (this.actionTimer <= 0) {
      this.actionTimer = phase2 ? 1350 : 2000;

      if (
        (bossDef.archetype === 'big-bruce' || bossDef.archetype === 'bazza-claw') &&
        (body.blocked.down || body.touching.down)
      ) {
        body.setVelocityY(-680);
        this.scene.cameras.main.shake(160, 0.005);
      }

      if (bossDef.archetype === 'mega-tram') {
        soundEngine.playSfx('tram-bell');
        this.dir = player.x < this.sprite.x ? -1 : 1;
        body.setVelocityX(this.dir * bossDef.speed * 1.65);
      }

      // Telegraph flash ring before firing projectiles
      const ring = this.scene.add
        .circle(this.sprite.x, this.sprite.y, 20, 0xfacc15, 0.25)
        .setStrokeStyle(3, 0xef4444)
        .setDepth(11);
      this.scene.tweens.add({
        targets: ring,
        scale: 2.6,
        alpha: 0,
        duration: 280,
        onComplete: () => ring.destroy(),
      });

      const shots =
        bossDef.archetype === 'bunyip' && phase2
          ? [-0.26, 0, 0.26]
          : phase2
            ? [-0.14, 0.14]
            : [0];
      const baseAngle = Phaser.Math.Angle.Between(this.sprite.x, this.sprite.y, player.x, player.y);

      for (const spread of shots) {
        const ang = baseAngle + spread;
        const projKey =
          bossDef.archetype === 'bazza-claw'
            ? 'item-boulder'
            : bossDef.archetype === 'bunyip'
              ? 'egg-rotten'
              : 'prop-rotten-cloud';
        const pSpr = this.scene.physics.add.sprite(this.sprite.x, this.sprite.y, projKey);
        pSpr.setScale(0.85);
        pSpr.setDepth(10);
        (pSpr.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);
        pSpr.setVelocity(Math.cos(ang) * 320, Math.sin(ang) * 320);
        this.projectiles.push({ sprite: pSpr, ageMs: 0 });
      }
    }

    if (this.scene.physics.overlap(player, this.sprite)) {
      const pBody = player.body as Phaser.Physics.Arcade.Body;
      const isStomp = pBody.velocity.y > 70 && pBody.bottom <= this.sprite.y + 8;
      if (isStomp) {
        callbacks.onStompHit();
        this.damage(1, callbacks.onBossDamaged, callbacks.onBossDefeated);
      } else {
        callbacks.onPlayerHit();
      }
    }
  }

  damage(
    amount: number,
    onBossDamaged: () => void,
    onBossDefeated: (bx: number, by: number) => void,
  ): void {
    if (!this.sprite || this.defeated || this.hitFlashTimer > 0) return;

    this.hp = Math.max(0, this.hp - amount);
    this.hitFlashTimer = 210;
    this.sprite.setTintFill(0xffffff);
    soundEngine.playSfx('boss-hit');
    this.scene.cameras.main.shake(120, 0.004);
    onBossDamaged();

    if (this.hp <= 0) {
      this.defeated = true;
      for (const p of this.projectiles) p.sprite.destroy();
      this.projectiles = [];
      const bx = this.sprite.x;
      const by = this.sprite.y;
      this.sprite.destroy();
      this.sprite = undefined;
      onBossDefeated(bx, by);
    }
  }
}
