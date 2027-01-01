import Phaser from 'phaser';
import { soundEngine } from '../audio/SoundEngine';
import type { EnemyType } from '../types/game';
import type { LevelDefinition } from '../levels/schema';

export interface EnemyEntity {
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

const FLYING_TYPES = new Set<EnemyType>([
  'magpie',
  'bluebottle',
  'possum',
  'seagull',
  'box-stinger',
  'drop-bear',
]);

/**
 * Manages regional Aussie enemies + iconic Wonder Boy in Monster Land
 * bouncy physics Dollarydoo coin fountains bursting from defeated foes & secret blocks!
 */
export class EnemyManager {
  readonly enemies: EnemyEntity[] = [];
  readonly bouncyCoins: Phaser.Physics.Arcade.Group;

  constructor(
    private scene: Phaser.Scene,
    private staticPlatforms: Phaser.Physics.Arcade.StaticGroup,
  ) {
    this.bouncyCoins = scene.physics.add.group();
    scene.physics.add.collider(this.bouncyCoins, staticPlatforms, (coinObj) => {
      const coin = coinObj as Phaser.Physics.Arcade.Sprite;
      const body = coin.body as Phaser.Physics.Arcade.Body;
      if (body && Math.abs(body.velocity.y) > 90) {
        soundEngine.playSfx('coin-bounce');
      }
    });
  }

  spawnFromLevel(level: LevelDefinition): void {
    for (const def of level.enemies) {
      const flying = FLYING_TYPES.has(def.type);
      const spr = this.scene.physics.add.sprite(def.x, def.y, `enemy-${def.type}-0`);
      spr.play(`anim-enemy-${def.type}`);
      spr.setDepth(8);
      const body = spr.body as Phaser.Physics.Arcade.Body;
      body.setAllowGravity(!flying);
      body.setCollideWorldBounds(false);
      body.setSize(spr.width * 0.72, spr.height * 0.76);

      if (!flying) {
        this.scene.physics.add.collider(spr, this.staticPlatforms);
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
        hopTimer: 900 + Math.random() * 1100,
        hp: def.type === 'saltie' || def.type === 'cassowary' || def.type === 'boxing-roo' ? 2 : 1,
      });
    }
  }

  /**
   * Iconic Monster Land dopamine: defeated enemies & secret blocks launch spinning gold coins
   * that arc through the air and bounce along the ground!
   */
  spawnBouncyCoins(x: number, y: number, count: number, valueEach = 5): void {
    for (let i = 0; i < count; i++) {
      const coin = this.bouncyCoins.create(x, y - 10, 'coin-dollarydoo-0') as Phaser.Physics.Arcade.Sprite;
      coin.play('anim-coin');
      coin.setDepth(9);
      coin.setData('kind', 'dollarydoo');
      coin.setData('value', valueEach);
      coin.setBounce(0.62);
      coin.setDragX(60);
      const spread = (i - (count - 1) / 2) * 95 + (Math.random() - 0.5) * 60;
      coin.setVelocity(spread, -340 - Math.random() * 160);

      // Blink & vanish after 9 seconds if uncollected (classic arcade rhythm)
      this.scene.time.delayedCall(7000, () => {
        if (!coin.active) return;
        this.scene.tweens.add({
          targets: coin,
          alpha: 0.25,
          duration: 140,
          yoyo: true,
          repeat: 6,
          onComplete: () => {
            if (coin.active) coin.destroy();
          },
        });
      });
    }
  }

  update(
    dtMs: number,
    elapsedSec: number,
    player: Phaser.Physics.Arcade.Sprite,
    frozenByTrev: boolean,
    invincibleOrSteve: boolean,
    onEnemyKilled: (x: number, y: number) => void,
    onPlayerHurt: () => void,
    onPlayerBounceStomp: () => void,
  ): void {
    const pBody = player.body as Phaser.Physics.Arcade.Body;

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
          let targetY = enemy.homeY + Math.sin(elapsedSec * 3.4 + i) * 28;
          if (
            (enemy.type === 'magpie' || enemy.type === 'drop-bear') &&
            Math.abs(player.x - spr.x) < 220 &&
            player.y > spr.y
          ) {
            targetY = Math.min(565, enemy.homeY + 120);
          }
          spr.y = Phaser.Math.Linear(spr.y, targetY, 0.06);
        } else if (enemy.type === 'cane-toad' || enemy.type === 'boxing-roo') {
          enemy.hopTimer -= dtMs;
          if (enemy.hopTimer <= 0 && (body.blocked.down || body.touching.down)) {
            enemy.hopTimer = 1450 + Math.random() * 900;
            body.setVelocityY(-430);
          }
        }
      }

      if (this.scene.physics.overlap(player, spr)) {
        const isStomp = pBody.velocity.y > 70 && pBody.bottom <= spr.y + 14;
        if (invincibleOrSteve) {
          this.damageEnemy(i, 3, onEnemyKilled);
        } else if (isStomp) {
          onPlayerBounceStomp();
          this.damageEnemy(i, 1, onEnemyKilled);
        } else {
          onPlayerHurt();
        }
      }
    }
  }

  damageEnemy(
    index: number,
    dmg: number,
    onEnemyKilled: (x: number, y: number) => void,
  ): void {
    const enemy = this.enemies[index];
    if (!enemy) return;
    enemy.hp -= dmg;
    if (enemy.hp > 0) {
      soundEngine.playSfx('boss-hit');
      enemy.sprite.setTintFill(0xffffff);
      this.scene.time.delayedCall(90, () => {
        if (enemy.sprite.active) enemy.sprite.clearTint();
      });
      return;
    }

    const ex = enemy.sprite.x;
    const ey = enemy.sprite.y;
    enemy.sprite.destroy();
    this.enemies.splice(index, 1);

    soundEngine.playSfx('egg-crack');
    this.spawnBouncyCoins(ex, ey, 2, 5);
    onEnemyKilled(ex, ey);
  }
}
