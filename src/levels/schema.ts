import { z } from 'zod';

const HexColorSchema = z
  .string()
  .regex(/^#[0-9a-fA-F]{6}$/, 'Color must be a 6-digit hex value like #1b7fd1');

export const BiomeSchema = z.enum([
  'sydney',
  'brisbane',
  'melbourne',
  'fnq',
  'uluru',
  'tasmania',
  'custom',
]);

export const WeatherSchema = z.enum([
  'none',
  'four-seasons',
  'tropical-rain',
  'outback-heat',
  'alpine-wind',
]);

export const MusicTrackSchema = z.enum([
  'title',
  'coastal',
  'suburbs',
  'urban',
  'tropical',
  'outback',
  'alpine',
  'boss',
  'victory',
]);

export const BuddyIdSchema = z.enum([
  'hopo',
  'bazza',
  'macca',
  'crikey-steve',
  'bushie-trev',
  'wedge',
]);

export const BuddyAbilitySchema = z.enum([
  'rescue-buoy',
  'keepy-uppy',
  'flat-white-turbo',
  'croc-wrestle',
  'bush-tucker',
  'eagle-swoop',
]);

export const SnackTypeSchema = z.enum([
  'meat-pie',
  'vegemite-toast',
  'tim-tam',
  'mango',
  'lamington',
  'snag',
  'pavlova',
]);

export const EggRewardSchema = z.enum([
  'surfboard',
  'boomerang',
  'buddy',
  'invincible',
  'rotten',
]);

export const EnemyTypeSchema = z.enum([
  'bin-chicken',
  'magpie',
  'bluebottle',
  'cane-toad',
  'brush-turkey',
  'possum',
  'coffee-cart',
  'seagull',
  'posh-pigeon',
  'saltie',
  'cassowary',
  'box-stinger',
  'boxing-roo',
  'drop-bear',
  'redback',
  'tassie-devil',
  'tiger-snake',
]);

export const BossArchetypeSchema = z.enum([
  'swoopzilla',
  'big-bruce',
  'mega-tram',
  'chomper',
  'bazza-claw',
  'bunyip',
]);

export const DecorKindSchema = z.enum([
  'bondi-flag',
  'gum-tree',
  'jacaranda',
  'streetlamp',
  'fern',
  'campfire',
]);

export const PlatformSchema = z.object({
  x: z.number().min(0),
  y: z.number().min(32).max(720),
  width: z.number().min(24).max(4800),
  height: z.number().min(12).max(320).default(24),
  kind: z.enum(['ground', 'ledge', 'moving', 'crumble', 'spring']).default('ground'),
  moveAxis: z.enum(['x', 'y']).optional(),
  moveRange: z.number().min(16).max(600).optional(),
  moveSpeed: z.number().min(15).max(380).optional(),
  label: z.string().max(40).optional(),
});

export const HazardSchema = z.object({
  x: z.number().min(0),
  y: z.number().min(40).max(720),
  width: z.number().min(16).max(1600),
  height: z.number().min(12).max(200).default(24),
  kind: z.enum(['water', 'spikes', 'rolling-spawner']),
  intervalMs: z.number().min(900).max(8000).optional(),
  speed: z.number().min(50).max(420).optional(),
});

export const PickupSchema = z.object({
  x: z.number().min(0),
  y: z.number().min(24).max(680),
  kind: z.enum(['snack', 'dollarydoo']),
  snackType: SnackTypeSchema.optional(),
  value: z.number().int().min(1).max(50).optional(),
});

export const EggSchema = z.object({
  x: z.number().min(0),
  y: z.number().min(24).max(680),
  reward: EggRewardSchema,
});

export const CheckpointSchema = z.object({
  x: z.number().min(100),
  y: z.number().min(40).max(680),
  label: z.string().min(2).max(48),
});

export const ShopDoorSchema = z.object({
  x: z.number().min(80),
  y: z.number().min(40).max(680),
  label: z.string().min(2).max(36),
});

export const SecretBlockSchema = z.object({
  x: z.number().min(60),
  y: z.number().min(40).max(640),
  reward: z.enum(['coin-fountain', 'pavlova', 'dollarydoo-stash']).default('coin-fountain'),
});

export const DecorSchema = z.object({
  x: z.number().min(0),
  y: z.number().min(24).max(720),
  kind: DecorKindSchema,
});

export const EnemySpawnSchema = z.object({
  x: z.number().min(120),
  y: z.number().min(24).max(680),
  type: EnemyTypeSchema,
  patrolWidth: z.number().min(32).max(720).default(120),
  speed: z.number().min(25).max(360).default(72),
});

export const SignpostSchema = z.object({
  x: z.number().min(40),
  y: z.number().min(40).max(680),
  text: z.string().min(2).max(96),
});

export const BossDefinitionSchema = z.object({
  archetype: BossArchetypeSchema,
  name: z.string().min(2).max(48),
  title: z.string().min(2).max(64),
  introQuip: z.string().min(2).max(96),
  defeatQuip: z.string().min(2).max(96),
  arenaStartX: z.number().min(600),
  x: z.number().min(700),
  y: z.number().min(48).max(640),
  maxHp: z.number().int().min(4).max(35),
  speed: z.number().min(55).max(380).default(105),
});

export const LevelDefinitionSchema = z
  .object({
    id: z
      .string()
      .min(3)
      .max(48)
      .regex(/^[a-z0-9-]+$/, 'Level id must be lowercase letters, digits, and hyphens'),
    order: z.number().int().min(1).max(99),
    name: z.string().min(2).max(48),
    subtitle: z.string().min(2).max(72),
    region: z.string().min(2).max(48),
    postcardText: z.string().min(4).max(160),
    isFinale: z.boolean().default(false),
    mapPin: z.object({
      x: z.number().min(40).max(1240),
      y: z.number().min(40).max(680),
    }),
    biome: BiomeSchema,
    musicTrack: MusicTrackSchema,
    weather: WeatherSchema.default('none'),
    palette: z.object({
      skyTop: HexColorSchema,
      skyBottom: HexColorSchema,
      farHill: HexColorSchema,
      midHill: HexColorSchema,
      groundTop: HexColorSchema,
      groundBody: HexColorSchema,
      accent: HexColorSchema,
    }),
    worldWidth: z.number().int().min(1200).max(18000),
    worldHeight: z.number().int().min(320).max(800).default(360),
    gravity: z.number().min(500).max(2400).default(880),
    vitalityDrainRate: z.number().min(1.2).max(8).default(2.6),
    spawn: z.object({
      x: z.number().min(24).max(600),
      y: z.number().min(40).max(660),
    }),
    buddy: z.object({
      id: BuddyIdSchema,
      name: z.string().min(2).max(48),
      title: z.string().min(2).max(64),
      quip: z.string().min(2).max(96),
      ability: BuddyAbilitySchema,
    }),
    platforms: z.array(PlatformSchema).min(2),
    hazards: z.array(HazardSchema).default([]),
    pickups: z.array(PickupSchema).min(3),
    eggs: z.array(EggSchema).default([]),
    checkpoints: z.array(CheckpointSchema).default([]),
    shopDoors: z.array(ShopDoorSchema).default([]),
    secretBlocks: z.array(SecretBlockSchema).default([]),
    decor: z.array(DecorSchema).default([]),
    enemies: z.array(EnemySpawnSchema).default([]),
    signposts: z.array(SignpostSchema).default([]),
    boss: BossDefinitionSchema,
  })
  .superRefine((level, ctx) => {
    if (level.boss.arenaStartX >= level.worldWidth - 180) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['boss', 'arenaStartX'],
        message: 'boss.arenaStartX must leave at least 180px before worldWidth',
      });
    }
    if (level.boss.x < level.boss.arenaStartX + 80 || level.boss.x > level.worldWidth - 32) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['boss', 'x'],
        message: 'boss.x must sit inside the boss arena (arenaStartX + 80 .. worldWidth - 32)',
      });
    }
    if (level.spawn.x >= level.boss.arenaStartX) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['spawn', 'x'],
        message: 'spawn.x must be before boss.arenaStartX',
      });
    }
    for (let i = 0; i < level.checkpoints.length; i++) {
      const cp = level.checkpoints[i];
      if (cp.x >= level.boss.arenaStartX) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['checkpoints', i, 'x'],
          message: 'checkpoint must be placed before boss.arenaStartX',
        });
      }
    }
    for (let i = 0; i < level.pickups.length; i++) {
      const p = level.pickups[i];
      if (p.kind === 'snack' && !p.snackType) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['pickups', i, 'snackType'],
          message: 'snack pickups must specify snackType',
        });
      }
    }
  });

export type LevelDefinition = z.infer<typeof LevelDefinitionSchema>;

export type ParseLevelResult =
  | { ok: true; level: LevelDefinition }
  | { ok: false; errors: string[] };

export function parseLevelJson(rawJson: string): ParseLevelResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Invalid JSON syntax';
    return { ok: false, errors: [`JSON syntax error: ${message}`] };
  }

  const result = LevelDefinitionSchema.safeParse(parsed);
  if (!result.success) {
    const errors = result.error.issues.map((issue) => {
      const path = issue.path.length > 0 ? issue.path.join('.') : 'root';
      return `${path}: ${issue.message}`;
    });
    return { ok: false, errors };
  }

  return { ok: true, level: result.data };
}
