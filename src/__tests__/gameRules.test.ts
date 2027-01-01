import { describe, expect, it } from 'vitest';
import {
  applySnackVitality,
  applyUpgradePurchase,
  calculateStageClearBonus,
  calculateVitalityDrain,
  canPurchaseUpgrade,
  getBoomerangStats,
  MAX_LIVES,
  MAX_VITALITY,
} from '../state/GameRules';
import { createDefaultSave } from '../state/SaveManager';

describe('Wonder Mate Game Rules & Servo Economy', () => {
  it('drains vitality slower with Insulated Esky Pouch and faster under rotten egg curse', () => {
    const base = calculateVitalityDrain(2.5, false, false, 1);
    const withEsky = calculateVitalityDrain(2.5, true, false, 1);
    const cursed = calculateVitalityDrain(2.5, false, true, 1);

    expect(withEsky).toBeCloseTo(base * 0.7, 5);
    expect(cursed).toBeCloseTo(base * 1.85, 5);
  });

  it('restores vitality with Aussie snacks and clamps at MAX_VITALITY', () => {
    expect(applySnackVitality(40, 'meat-pie')).toBe(75);
    expect(applySnackVitality(90, 'snag')).toBe(MAX_VITALITY);
    expect(applySnackVitality(12, 'pavlova')).toBe(MAX_VITALITY);
  });

  it('enforces Servo upgrade costs, ownership, and max lives cap', () => {
    let save = createDefaultSave();
    save.dollarydoos = 50;

    // Cannot buy Double-Pluggers ($60) with $50
    expect(canPurchaseUpgrade(save, 'double-pluggers').allowed).toBe(false);

    // Can buy Meat Pie 4-Pack ($45) -> +1 life
    expect(canPurchaseUpgrade(save, 'meat-pie-pack').allowed).toBe(true);
    save = applyUpgradePurchase(save, 'meat-pie-pack');
    expect(save.dollarydoos).toBe(5);
    expect(save.lives).toBe(4);

    // Permanent upgrade can only be purchased once
    save.dollarydoos = 200;
    save = applyUpgradePurchase(save, 'double-pluggers');
    expect(save.upgrades).toContain('double-pluggers');
    expect(canPurchaseUpgrade(save, 'double-pluggers').allowed).toBe(false);

    // Lives cap prevents buying past MAX_LIVES
    save.lives = MAX_LIVES;
    expect(canPurchaseUpgrade(save, 'meat-pie-pack').allowed).toBe(false);
  });

  it('boosts boomerang stats with Steel-Tipped upgrade and Macca Espresso Turbo', () => {
    const standard = getBoomerangStats(false, false);
    const steel = getBoomerangStats(true, false);
    const espresso = getBoomerangStats(true, true);

    expect(steel.damage).toBeGreaterThan(standard.damage);
    expect(steel.maxDistance).toBeGreaterThan(standard.maxDistance);
    expect(espresso.cooldownMs).toBeLessThan(steel.cooldownMs);
    expect(espresso.maxActive).toBeGreaterThan(steel.maxActive);
  });

  it('calculates stage clear bonuses including no-damage bonus', () => {
    const perfect = calculateStageClearBonus({
      vitalityRemaining: 80,
      dollarydoosCollected: 50,
      elapsedSec: 70,
      noDamage: true,
    });
    const damaged = calculateStageClearBonus({
      vitalityRemaining: 80,
      dollarydoosCollected: 50,
      elapsedSec: 70,
      noDamage: false,
    });

    expect(perfect.noDamageBonus).toBe(1500);
    expect(damaged.noDamageBonus).toBe(0);
    expect(perfect.totalBonus - damaged.totalBonus).toBe(1500);
  });
});
