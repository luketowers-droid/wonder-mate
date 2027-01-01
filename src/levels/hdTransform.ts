import type { LevelDefinition } from './schema';

export const HD_VIEW_WIDTH = 1280;
export const HD_VIEW_HEIGHT = 720;

/**
 * Projects any level authored in compact 360p coordinates cleanly into native 1280x720 HD
 * physics & rendering space (2x scale) while leaving native 720p custom levels untouched.
 */
export function toHdLevel(level: LevelDefinition): LevelDefinition {
  const s = level.worldHeight <= 480 ? 2 : 1;
  if (s === 1) return level;

  return {
    ...level,
    worldWidth: level.worldWidth * s,
    worldHeight: level.worldHeight * s,
    gravity: Math.round(level.gravity * 1.75),
    spawn: {
      x: level.spawn.x * s,
      y: level.spawn.y * s,
    },
    platforms: level.platforms.map((p) => ({
      ...p,
      x: p.x * s,
      y: p.y * s,
      width: p.width * s,
      height: p.kind === 'ledge' || p.kind === 'moving' || p.kind === 'crumble' ? 32 : p.height * s,
      moveRange: p.moveRange ? p.moveRange * s : undefined,
      moveSpeed: p.moveSpeed ? Math.round(p.moveSpeed * 1.55) : undefined,
    })),
    hazards: level.hazards.map((h) => ({
      ...h,
      x: h.x * s,
      y: h.y * s,
      width: h.width * s,
      height: h.height * s,
      speed: h.speed ? Math.round(h.speed * 1.6) : undefined,
    })),
    pickups: level.pickups.map((p) => ({
      ...p,
      x: p.x * s,
      y: p.y * s,
    })),
    eggs: level.eggs.map((e) => ({
      ...e,
      x: e.x * s,
      y: e.y * s,
    })),
    checkpoints: level.checkpoints.map((cp) => ({
      ...cp,
      x: cp.x * s,
      y: cp.y * s,
    })),
    shopDoors: (level.shopDoors ?? []).map((door) => ({
      ...door,
      x: door.x * s,
      y: door.y * s,
    })),
    secretBlocks: (level.secretBlocks ?? []).map((blk) => ({
      ...blk,
      x: blk.x * s,
      y: blk.y * s,
    })),
    decor: (level.decor ?? []).map((d) => ({
      ...d,
      x: d.x * s,
      y: d.y * s,
    })),
    enemies: level.enemies.map((e) => ({
      ...e,
      x: e.x * s,
      y: e.y * s,
      patrolWidth: e.patrolWidth * s,
      speed: Math.round(e.speed * 1.55),
    })),
    signposts: level.signposts.map((sp) => ({
      ...sp,
      x: sp.x * s,
      y: sp.y * s,
    })),
    boss: {
      ...level.boss,
      arenaStartX: level.boss.arenaStartX * s,
      x: level.boss.x * s,
      y: level.boss.y * s,
      speed: Math.round(level.boss.speed * 1.6),
    },
  };
}
