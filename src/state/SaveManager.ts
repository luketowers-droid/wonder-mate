import type {
  BuddyId,
  HeroId,
  HighScoreEntry,
  SaveData,
  SaveSettings,
  UpgradeId,
} from '../types/game';
import { LevelDefinitionSchema, type LevelDefinition } from '../levels/schema';
import { applyUpgradePurchase, canPurchaseUpgrade } from './GameRules';

export const SAVE_STORAGE_KEY = 'wonder_mate_save_v1';
export const CUSTOM_LEVELS_STORAGE_KEY = 'wonder_mate_custom_levels_v1';
export const SAVE_VERSION = 1;
const MAX_HIGH_SCORES = 10;

export const DEFAULT_HIGH_SCORES: HighScoreEntry[] = [
  { initials: 'STV', score: 24500, hero: 'jacko', levelName: 'Tasmania', date: '2026-01-26' },
  { initials: 'BLU', score: 18400, hero: 'matilda', levelName: 'Uluru', date: '2026-01-26' },
  { initials: 'DAZ', score: 13200, hero: 'jacko', levelName: 'Far North QLD', date: '2026-01-26' },
  { initials: 'SHZ', score: 9600, hero: 'matilda', levelName: 'Melbourne', date: '2026-01-26' },
  { initials: 'MAT', score: 5400, hero: 'matilda', levelName: 'Brisbane', date: '2026-01-26' },
];

export function createDefaultSave(): SaveData {
  return {
    version: SAVE_VERSION,
    hero: 'jacko',
    dollarydoos: 30,
    lives: 3,
    totalScore: 0,
    unlockedLevelIds: ['level-01-sydney'],
    completedLevelIds: [],
    upgrades: [],
    unlockedBuddies: [],
    bestScores: {},
    bestTimes: {},
    highScores: DEFAULT_HIGH_SCORES.map((entry) => ({ ...entry })),
    settings: {
      muted: false,
      musicVolume: 0.45,
      sfxVolume: 0.72,
      crtEnabled: false,
      forceTouchControls: false,
    },
  };
}

function getSafeStorage(storage?: Storage): Storage | null {
  if (storage) return storage;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export class SaveManager {
  private storage: Storage | null;
  private state: SaveData;

  constructor(storage?: Storage) {
    this.storage = getSafeStorage(storage);
    this.state = this.load();
  }

  getData(): SaveData {
    return {
      ...this.state,
      unlockedLevelIds: [...this.state.unlockedLevelIds],
      completedLevelIds: [...this.state.completedLevelIds],
      upgrades: [...this.state.upgrades],
      unlockedBuddies: [...this.state.unlockedBuddies],
      bestScores: { ...this.state.bestScores },
      bestTimes: { ...this.state.bestTimes },
      highScores: this.state.highScores.map((entry) => ({ ...entry })),
      settings: { ...this.state.settings },
    };
  }

  load(): SaveData {
    const fallback = createDefaultSave();
    if (!this.storage) return fallback;

    try {
      const raw = this.storage.getItem(SAVE_STORAGE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      if (!parsed || typeof parsed !== 'object') return fallback;

      const unlocked = Array.isArray(parsed.unlockedLevelIds)
        ? parsed.unlockedLevelIds.filter((id): id is string => typeof id === 'string')
        : [];
      if (!unlocked.includes('level-01-sydney')) {
        unlocked.unshift('level-01-sydney');
      }

      const merged: SaveData = {
        version: SAVE_VERSION,
        hero: parsed.hero === 'matilda' ? 'matilda' : 'jacko',
        dollarydoos:
          typeof parsed.dollarydoos === 'number' && Number.isFinite(parsed.dollarydoos)
            ? Math.max(0, Math.floor(parsed.dollarydoos))
            : fallback.dollarydoos,
        lives:
          typeof parsed.lives === 'number' && Number.isFinite(parsed.lives)
            ? Math.min(6, Math.max(1, Math.floor(parsed.lives)))
            : fallback.lives,
        totalScore:
          typeof parsed.totalScore === 'number' && Number.isFinite(parsed.totalScore)
            ? Math.max(0, Math.floor(parsed.totalScore))
            : 0,
        unlockedLevelIds: Array.from(new Set(unlocked)),
        completedLevelIds: Array.isArray(parsed.completedLevelIds)
          ? Array.from(
              new Set(
                parsed.completedLevelIds.filter((id): id is string => typeof id === 'string'),
              ),
            )
          : [],
        upgrades: Array.isArray(parsed.upgrades)
          ? Array.from(new Set(parsed.upgrades as UpgradeId[]))
          : [],
        unlockedBuddies: Array.isArray(parsed.unlockedBuddies)
          ? Array.from(new Set(parsed.unlockedBuddies as BuddyId[]))
          : [],
        bestScores:
          parsed.bestScores && typeof parsed.bestScores === 'object' ? { ...parsed.bestScores } : {},
        bestTimes:
          parsed.bestTimes && typeof parsed.bestTimes === 'object' ? { ...parsed.bestTimes } : {},
        highScores:
          Array.isArray(parsed.highScores) && parsed.highScores.length > 0
            ? parsed.highScores
                .filter(
                  (entry): entry is HighScoreEntry =>
                    Boolean(entry) &&
                    typeof entry.initials === 'string' &&
                    typeof entry.score === 'number',
                )
                .sort((a, b) => b.score - a.score)
                .slice(0, MAX_HIGH_SCORES)
            : fallback.highScores,
        settings: {
          ...fallback.settings,
          ...(parsed.settings && typeof parsed.settings === 'object' ? parsed.settings : {}),
        },
      };

      return merged;
    } catch {
      return fallback;
    }
  }

  persist(): void {
    if (!this.storage) return;
    try {
      this.storage.setItem(SAVE_STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // Ignore quota / privacy-mode write errors gracefully
    }
  }

  resetCampaign(): SaveData {
    const keepSettings = { ...this.state.settings };
    const keepHighScores = this.state.highScores.map((e) => ({ ...e }));
    this.state = createDefaultSave();
    this.state.settings = keepSettings;
    this.state.highScores = keepHighScores;
    this.persist();
    return this.getData();
  }

  setHero(hero: HeroId): void {
    this.state.hero = hero;
    this.persist();
  }

  setLives(lives: number): void {
    this.state.lives = Math.min(6, Math.max(1, Math.floor(lives)));
    this.persist();
  }

  addDollarydoos(amount: number): void {
    if (amount <= 0) return;
    this.state.dollarydoos += Math.floor(amount);
    this.persist();
  }

  unlockBuddy(buddyId: BuddyId): void {
    if (!this.state.unlockedBuddies.includes(buddyId)) {
      this.state.unlockedBuddies.push(buddyId);
      this.persist();
    }
  }

  hasUpgrade(upgradeId: UpgradeId): boolean {
    return this.state.upgrades.includes(upgradeId);
  }

  buyUpgrade(upgradeId: UpgradeId): { ok: boolean; reason?: string; state: SaveData } {
    const check = canPurchaseUpgrade(this.state, upgradeId);
    if (!check.allowed) {
      return { ok: false, reason: check.reason, state: this.getData() };
    }
    this.state = applyUpgradePurchase(this.state, upgradeId);
    this.persist();
    return { ok: true, state: this.getData() };
  }

  recordLevelClear(params: {
    levelId: string;
    nextLevelId?: string;
    stageScore: number;
    dollarydoosEarned: number;
    elapsedSec: number;
    buddyId?: BuddyId;
  }): void {
    if (!this.state.completedLevelIds.includes(params.levelId)) {
      this.state.completedLevelIds.push(params.levelId);
    }
    if (params.nextLevelId && !this.state.unlockedLevelIds.includes(params.nextLevelId)) {
      this.state.unlockedLevelIds.push(params.nextLevelId);
    }
    if (params.buddyId && !this.state.unlockedBuddies.includes(params.buddyId)) {
      this.state.unlockedBuddies.push(params.buddyId);
    }

    this.state.dollarydoos += Math.max(0, Math.floor(params.dollarydoosEarned));
    this.state.totalScore += Math.max(0, Math.floor(params.stageScore));

    const prevBest = this.state.bestScores[params.levelId] ?? 0;
    if (params.stageScore > prevBest) {
      this.state.bestScores[params.levelId] = Math.floor(params.stageScore);
    }

    const prevTime = this.state.bestTimes[params.levelId];
    if (prevTime === undefined || params.elapsedSec < prevTime) {
      this.state.bestTimes[params.levelId] = Math.round(params.elapsedSec * 10) / 10;
    }

    this.persist();
  }

  isQualifyingHighScore(score: number): boolean {
    if (score <= 0) return false;
    if (this.state.highScores.length < MAX_HIGH_SCORES) return true;
    const lowest = this.state.highScores[this.state.highScores.length - 1];
    return score > lowest.score;
  }

  recordHighScore(initials: string, score: number, levelName: string): HighScoreEntry[] {
    const clean =
      initials
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '')
        .slice(0, 3) || 'AUS';

    const entry: HighScoreEntry = {
      initials: clean.padEnd(3, 'A').slice(0, 3),
      score: Math.max(0, Math.floor(score)),
      hero: this.state.hero,
      levelName,
      date: new Date().toISOString().slice(0, 10),
    };

    this.state.highScores = [...this.state.highScores, entry]
      .sort((a, b) => b.score - a.score)
      .slice(0, MAX_HIGH_SCORES);

    this.persist();
    return this.getData().highScores;
  }

  updateSettings(patch: Partial<SaveSettings>): SaveSettings {
    this.state.settings = {
      ...this.state.settings,
      ...patch,
    };
    this.persist();
    return { ...this.state.settings };
  }

  loadCustomLevels(): LevelDefinition[] {
    if (!this.storage) return [];
    try {
      const raw = this.storage.getItem(CUSTOM_LEVELS_STORAGE_KEY);
      if (!raw) return [];
      const arr = JSON.parse(raw);
      if (!Array.isArray(arr)) return [];
      const valid: LevelDefinition[] = [];
      for (const item of arr) {
        const res = LevelDefinitionSchema.safeParse(item);
        if (res.success) valid.push(res.data);
      }
      return valid;
    } catch {
      return [];
    }
  }

  saveCustomLevel(level: LevelDefinition): LevelDefinition[] {
    const existing = this.loadCustomLevels().filter((l) => l.id !== level.id);
    const updated = [...existing, level].sort((a, b) => a.order - b.order);
    if (this.storage) {
      try {
        this.storage.setItem(CUSTOM_LEVELS_STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // Ignore storage write errors
      }
    }
    return updated;
  }

  deleteCustomLevel(levelId: string): LevelDefinition[] {
    const updated = this.loadCustomLevels().filter((l) => l.id !== levelId);
    if (this.storage) {
      try {
        this.storage.setItem(CUSTOM_LEVELS_STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // Ignore storage write errors
      }
    }
    return updated;
  }
}

export const saveManager = new SaveManager();
