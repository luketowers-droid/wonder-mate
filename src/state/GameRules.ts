import type {
  BuddyId,
  BuddyProfile,
  HeroId,
  HeroProfile,
  SaveData,
  ServoItem,
  SnackType,
  UpgradeId,
} from '../types/game';

export const MAX_VITALITY = 100;
export const MAX_LIVES = 6;

export const HERO_PROFILES: Record<HeroId, HeroProfile> = {
  jacko: {
    id: 'jacko',
    name: 'Jacko',
    title: 'Bondi Bush-Surfer',
    startQuip: "Strewth! Let's get Digger & the Golden Pie back!",
    clearQuip: 'Too easy, mate! Beauty!',
    accentColor: '#f5c542',
  },
  matilda: {
    id: 'matilda',
    name: 'Matilda',
    title: 'Outback Trailblazer',
    startQuip: "No worries — that Bunyip's in for a surprise!",
    clearQuip: 'Ripper effort! On to the next leg!',
    accentColor: '#36c98e',
  },
};

export const BUDDY_PROFILES: Record<BuddyId, BuddyProfile> = {
  hopo: {
    id: 'hopo',
    name: 'Hopo',
    title: 'Bondi Surf Lifeguard',
    ability: 'rescue-buoy',
    abilityLabel: 'Spinning Rescue Buoys',
    quip: 'Swim between the flags, mate!',
    durationMs: 12000,
    accentColor: '#f59e0b',
    spriteKey: 'buddy-hopo',
  },
  bazza: {
    id: 'bazza',
    name: 'Bazza the Blue Heeler',
    title: 'Playful Brisbane Pup',
    ability: 'keepy-uppy',
    abilityLabel: 'Keepy-Uppy Float & Bark',
    quip: 'For real life! Keepy-uppy!',
    durationMs: 13000,
    accentColor: '#38bdf8',
    spriteKey: 'buddy-bazza',
  },
  macca: {
    id: 'macca',
    name: 'Macca the Barista',
    title: 'Melbourne Laneway Legend',
    ability: 'flat-white-turbo',
    abilityLabel: 'Flat White Espresso Turbo',
    quip: "No dramas, flat white comin' up!",
    durationMs: 12000,
    accentColor: '#d97706',
    spriteKey: 'buddy-macca',
  },
  'crikey-steve': {
    id: 'crikey-steve',
    name: 'Crikey Steve',
    title: 'Outback Wildlife Ranger',
    ability: 'croc-wrestle',
    abilityLabel: 'CRIKEY! Invincible Croc Rush',
    quip: 'Crikey! What a beauty!',
    durationMs: 11000,
    accentColor: '#84cc16',
    spriteKey: 'buddy-crikey-steve',
  },
  'bushie-trev': {
    id: 'bushie-trev',
    name: 'Bushie Trev',
    title: 'Red Centre Tucker Guide',
    ability: 'bush-tucker',
    abilityLabel: 'Bush Tucker Feast & Freeze',
    quip: 'Fair dinkum bush tucker right here!',
    durationMs: 12000,
    accentColor: '#ea580c',
    spriteKey: 'buddy-bushie-trev',
  },
  wedge: {
    id: 'wedge',
    name: 'Wedge & Tilly',
    title: 'Wedge-Tailed Eagle & Quokka',
    ability: 'eagle-swoop',
    abilityLabel: 'Sky Rescue & Dive-Bomb',
    quip: 'Too easy, legend — hang on tight!',
    durationMs: 13000,
    accentColor: '#a855f7',
    spriteKey: 'buddy-wedge',
  },
};

export const SNACK_CONFIG: Record<
  SnackType,
  { label: string; vitality: number; score: number; spriteKey: string }
> = {
  'meat-pie': { label: 'Meat Pie', vitality: 35, score: 250, spriteKey: 'snack-meat-pie' },
  'vegemite-toast': {
    label: 'Vegemite Toast',
    vitality: 20,
    score: 160,
    spriteKey: 'snack-vegemite-toast',
  },
  'tim-tam': { label: 'Tim Tam', vitality: 15, score: 130, spriteKey: 'snack-tim-tam' },
  mango: { label: 'Bowen Mango', vitality: 26, score: 210, spriteKey: 'snack-mango' },
  lamington: { label: 'Lamington', vitality: 22, score: 190, spriteKey: 'snack-lamington' },
  snag: { label: 'Bunnings Snag', vitality: 40, score: 320, spriteKey: 'snack-snag' },
  pavlova: { label: 'Golden Pavlova', vitality: 100, score: 500, spriteKey: 'snack-pavlova' },
};

export const SERVO_CATALOG: ServoItem[] = [
  {
    id: 'double-pluggers',
    name: 'Double-Plugger Thongs',
    shortName: 'Double-Pluggers',
    cost: 60,
    description: 'Unlocks mid-air Double Jump + faster sprint across every level.',
    aussieQuip: 'Guaranteed not to blow out on hot bitumen!',
    repeatable: false,
    iconKey: 'icon-pluggers',
  },
  {
    id: 'esky-pouch',
    name: 'Insulated Esky Pouch',
    shortName: 'Esky Pouch',
    cost: 80,
    description: 'Keeps your snags cold: slows Tucker bar drain by 30%.',
    aussieQuip: 'Ice-cold tucker from Bondi to Broome.',
    repeatable: false,
    iconKey: 'icon-esky',
  },
  {
    id: 'steel-boomerang',
    name: 'Steel-Tipped Boomerang',
    shortName: 'Steel Boomerang',
    cost: 90,
    description: 'Longer range, snappier return, and 2x damage against bosses.',
    aussieQuip: 'Forged in Broken Hill — comes back every time.',
    repeatable: false,
    iconKey: 'icon-steel-boomerang',
  },
  {
    id: 'akubra-armour',
    name: 'Akubra & Stubbies Kit',
    shortName: 'Akubra Armour',
    cost: 110,
    description: 'Start every stage with a sturdy hit shield (even off your board).',
    aussieQuip: 'Magpie-proof and drop-bear tested.',
    repeatable: false,
    iconKey: 'icon-armour',
  },
  {
    id: 'golden-malibu',
    name: 'Golden Malibu Surfboard',
    shortName: 'Golden Malibu',
    cost: 150,
    description: 'Roll into every level already cruising on your trusty surfboard.',
    aussieQuip: 'Carve the tarmac like Bells Beach!',
    repeatable: false,
    iconKey: 'item-surfboard',
  },
  {
    id: 'meat-pie-pack',
    name: 'Servo Meat Pie 4-Pack',
    shortName: '+1 Extra Life',
    cost: 45,
    description: `Adds +1 Extra Life (up to ${MAX_LIVES} max) with complimentary dead horse.`,
    aussieQuip: 'Careful mate, piping hot out of the warmer!',
    repeatable: true,
    iconKey: 'snack-meat-pie',
  },
];

export function calculateVitalityDrain(
  baseDrainPerSec: number,
  hasEskyPouch: boolean,
  rottenCurseActive: boolean,
  dtSec: number,
): number {
  let multiplier = 1;
  if (hasEskyPouch) multiplier *= 0.7;
  if (rottenCurseActive) multiplier *= 1.85;
  return Math.max(0, baseDrainPerSec * multiplier * Math.max(0, dtSec));
}

export function applySnackVitality(currentVitality: number, snackType: SnackType): number {
  const gain = SNACK_CONFIG[snackType].vitality;
  return Math.min(MAX_VITALITY, Math.max(0, currentVitality + gain));
}

export function getBoomerangStats(
  hasSteelBoomerang: boolean,
  hasEspressoBoost: boolean,
): {
  damage: number;
  maxDistance: number;
  speed: number;
  cooldownMs: number;
  maxActive: number;
} {
  return {
    damage: hasSteelBoomerang ? 2 : 1,
    maxDistance: hasSteelBoomerang ? 250 : 185,
    speed: hasSteelBoomerang ? 390 : 320,
    cooldownMs: hasEspressoBoost ? 190 : 300,
    maxActive: hasEspressoBoost ? 3 : 2,
  };
}

export function canPurchaseUpgrade(
  save: SaveData,
  upgradeId: UpgradeId,
): { allowed: boolean; reason?: string } {
  const item = SERVO_CATALOG.find((entry) => entry.id === upgradeId);
  if (!item) return { allowed: false, reason: 'Item not found at the Servo.' };

  if (!item.repeatable && save.upgrades.includes(upgradeId)) {
    return { allowed: false, reason: 'Already owned, mate!' };
  }

  if (upgradeId === 'meat-pie-pack' && save.lives >= MAX_LIVES) {
    return { allowed: false, reason: `Already at max ${MAX_LIVES} lives!` };
  }

  if (save.dollarydoos < item.cost) {
    return { allowed: false, reason: `Need $${item.cost} Dollarydoos.` };
  }

  return { allowed: true };
}

export function applyUpgradePurchase(save: SaveData, upgradeId: UpgradeId): SaveData {
  const check = canPurchaseUpgrade(save, upgradeId);
  if (!check.allowed) return save;

  const item = SERVO_CATALOG.find((entry) => entry.id === upgradeId)!;
  const next: SaveData = {
    ...save,
    dollarydoos: save.dollarydoos - item.cost,
    upgrades: [...save.upgrades],
  };

  if (upgradeId === 'meat-pie-pack') {
    next.lives = Math.min(MAX_LIVES, next.lives + 1);
  } else if (!next.upgrades.includes(upgradeId)) {
    next.upgrades.push(upgradeId);
  }

  return next;
}

export function calculateStageClearBonus(params: {
  vitalityRemaining: number;
  dollarydoosCollected: number;
  elapsedSec: number;
  noDamage: boolean;
}): {
  vitalityBonus: number;
  dollarydooBonus: number;
  speedBonus: number;
  noDamageBonus: number;
  totalBonus: number;
} {
  const vitalityBonus = Math.round(Math.max(0, params.vitalityRemaining) * 20);
  const dollarydooBonus = Math.max(0, params.dollarydoosCollected) * 15;
  const speedBonus = Math.max(0, Math.round((150 - Math.max(0, params.elapsedSec)) * 12));
  const noDamageBonus = params.noDamage ? 1500 : 0;
  const totalBonus = vitalityBonus + dollarydooBonus + speedBonus + noDamageBonus;
  return {
    vitalityBonus,
    dollarydooBonus,
    speedBonus,
    noDamageBonus,
    totalBonus,
  };
}
