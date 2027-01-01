import { beforeEach, describe, expect, it } from 'vitest';
import { SAMPLE_CUSTOM_LEVEL } from '../levels/registry';
import { SAVE_STORAGE_KEY, SaveManager } from '../state/SaveManager';

describe('SaveManager Persistence & High Scores', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('initializes with Sydney unlocked and recovers gracefully from corrupted JSON', () => {
    localStorage.setItem(SAVE_STORAGE_KEY, '{corrupt json!!!');
    const mgr = new SaveManager(localStorage);
    const data = mgr.getData();
    expect(data.unlockedLevelIds).toContain('level-01-sydney');
    expect(data.hero).toBe('jacko');
    expect(data.highScores.length).toBeGreaterThan(0);
  });

  it('persists hero choice, level clears, unlocks, and Servo purchases', () => {
    const mgr = new SaveManager(localStorage);
    mgr.setHero('matilda');
    mgr.recordLevelClear({
      levelId: 'level-01-sydney',
      nextLevelId: 'level-02-brisbane',
      stageScore: 8400,
      dollarydoosEarned: 75,
      elapsedSec: 64.2,
      buddyId: 'hopo',
    });

    const purchase = mgr.buyUpgrade('double-pluggers');
    expect(purchase.ok).toBe(true);

    // Reload from storage into a brand-new SaveManager instance
    const reloaded = new SaveManager(localStorage).getData();
    expect(reloaded.hero).toBe('matilda');
    expect(reloaded.completedLevelIds).toContain('level-01-sydney');
    expect(reloaded.unlockedLevelIds).toContain('level-02-brisbane');
    expect(reloaded.unlockedBuddies).toContain('hopo');
    expect(reloaded.upgrades).toContain('double-pluggers');
    expect(reloaded.bestScores['level-01-sydney']).toBe(8400);
    expect(reloaded.dollarydoos).toBe(30 + 75 - 60);
  });

  it('sorts arcade high scores descending and sanitizes 3-letter initials', () => {
    const mgr = new SaveManager(localStorage);
    const scores = mgr.recordHighScore('l!u9k', 99999, 'Tasmania Finale');
    expect(scores[0].initials).toBe('LU9');
    expect(scores[0].score).toBe(99999);
    expect(scores.length).toBeLessThanOrEqual(10);
  });

  it('saves and deletes validated custom levels in localStorage', () => {
    const mgr = new SaveManager(localStorage);
    expect(mgr.loadCustomLevels()).toHaveLength(0);

    mgr.saveCustomLevel(SAMPLE_CUSTOM_LEVEL);
    expect(mgr.loadCustomLevels()).toHaveLength(1);
    expect(mgr.loadCustomLevels()[0].id).toBe('custom-07-perth-rottnest');

    mgr.deleteCustomLevel('custom-07-perth-rottnest');
    expect(mgr.loadCustomLevels()).toHaveLength(0);
  });
});
