export type HeroId = 'jacko' | 'matilda';

export type BiomeId =
  | 'sydney'
  | 'brisbane'
  | 'melbourne'
  | 'fnq'
  | 'uluru'
  | 'tasmania'
  | 'custom';

export type WeatherType =
  | 'none'
  | 'four-seasons'
  | 'tropical-rain'
  | 'outback-heat'
  | 'alpine-wind';

export type MusicTrackId =
  | 'title'
  | 'coastal'
  | 'suburbs'
  | 'urban'
  | 'tropical'
  | 'outback'
  | 'alpine'
  | 'boss'
  | 'victory';

export type BuddyId =
  | 'hopo'
  | 'bazza'
  | 'macca'
  | 'crikey-steve'
  | 'bushie-trev'
  | 'wedge';

export type BuddyAbilityId =
  | 'rescue-buoy'
  | 'keepy-uppy'
  | 'flat-white-turbo'
  | 'croc-wrestle'
  | 'bush-tucker'
  | 'eagle-swoop';

export type SnackType =
  | 'meat-pie'
  | 'vegemite-toast'
  | 'tim-tam'
  | 'mango'
  | 'lamington'
  | 'snag'
  | 'pavlova';

export type EggRewardType =
  | 'surfboard'
  | 'boomerang'
  | 'buddy'
  | 'invincible'
  | 'rotten';

export type EnemyType =
  | 'bin-chicken'
  | 'magpie'
  | 'bluebottle'
  | 'cane-toad'
  | 'brush-turkey'
  | 'possum'
  | 'coffee-cart'
  | 'seagull'
  | 'posh-pigeon'
  | 'saltie'
  | 'cassowary'
  | 'box-stinger'
  | 'boxing-roo'
  | 'drop-bear'
  | 'redback'
  | 'tassie-devil'
  | 'tiger-snake';

export type BossArchetype =
  | 'swoopzilla'
  | 'big-bruce'
  | 'mega-tram'
  | 'chomper'
  | 'bazza-claw'
  | 'bunyip';

export type UpgradeId =
  | 'double-pluggers'
  | 'steel-boomerang'
  | 'akubra-armour'
  | 'esky-pouch'
  | 'golden-malibu'
  | 'meat-pie-pack';

export type PlatformKind = 'ground' | 'ledge' | 'moving' | 'crumble' | 'spring';

export type HazardKind = 'water' | 'spikes' | 'rolling-spawner';

export interface ServoItem {
  id: UpgradeId;
  name: string;
  shortName: string;
  cost: number;
  description: string;
  aussieQuip: string;
  repeatable: boolean;
  iconKey: string;
}

export interface BuddyProfile {
  id: BuddyId;
  name: string;
  title: string;
  ability: BuddyAbilityId;
  abilityLabel: string;
  quip: string;
  durationMs: number;
  accentColor: string;
  spriteKey: string;
}

export interface HeroProfile {
  id: HeroId;
  name: string;
  title: string;
  startQuip: string;
  clearQuip: string;
  accentColor: string;
}

export interface HighScoreEntry {
  initials: string;
  score: number;
  hero: HeroId;
  levelName: string;
  date: string;
}

export interface SaveSettings {
  muted: boolean;
  musicVolume: number;
  sfxVolume: number;
  crtEnabled: boolean;
  forceTouchControls: boolean;
}

export interface SaveData {
  version: number;
  hero: HeroId;
  dollarydoos: number;
  lives: number;
  totalScore: number;
  unlockedLevelIds: string[];
  completedLevelIds: string[];
  upgrades: UpgradeId[];
  unlockedBuddies: BuddyId[];
  bestScores: Record<string, number>;
  bestTimes: Record<string, number>;
  highScores: HighScoreEntry[];
  settings: SaveSettings;
}

export interface LevelClearPayload {
  levelId: string;
  levelName: string;
  region: string;
  isFinale: boolean;
  isCustom: boolean;
  hero: HeroId;
  buddyId: BuddyId;
  baseScore: number;
  vitalityRemaining: number;
  dollarydoosCollected: number;
  elapsedSec: number;
  noDamage: boolean;
}

export interface HudSnapshot {
  hero: HeroId;
  levelName: string;
  region: string;
  vitality: number;
  maxVitality: number;
  lives: number;
  score: number;
  dollarydoos: number;
  hasSurfboard: boolean;
  hasArmour: boolean;
  hasSteelBoomerang: boolean;
  buddyId: BuddyId;
  buddyName: string;
  buddyCharge: number; // 0..100
  buddyActiveRatio: number; // 0..1
  invincibleRatio: number; // 0..1
  rottenCurseActive: boolean;
  weatherLabel: string;
  bossActive: boolean;
  bossArchetype: BossArchetype;
  bossName: string;
  bossHp: number;
  bossMaxHp: number;
  paused: boolean;
}
