import { describe, expect, it } from 'vitest';
import { toHdLevel } from '../levels/hdTransform';
import { CAMPAIGN_LEVELS, getNextCampaignLevelId, SAMPLE_CUSTOM_LEVEL } from '../levels/registry';
import { parseLevelJson } from '../levels/schema';

describe('Campaign & Custom Level Integrity', () => {
  it('ships with exactly 6 ordered Australian launch levels', () => {
    expect(CAMPAIGN_LEVELS).toHaveLength(6);
    expect(CAMPAIGN_LEVELS.map((l) => l.id)).toEqual([
      'level-01-sydney',
      'level-02-brisbane',
      'level-03-melbourne',
      'level-04-fnq',
      'level-05-uluru',
      'level-06-tasmania',
    ]);
  });

  it('features Bazza the Blue Heeler in Brisbane and Crikey Steve in Far North QLD', () => {
    const brisbane = CAMPAIGN_LEVELS.find((l) => l.id === 'level-02-brisbane');
    const fnq = CAMPAIGN_LEVELS.find((l) => l.id === 'level-04-fnq');
    expect(brisbane?.buddy.id).toBe('bazza');
    expect(brisbane?.buddy.ability).toBe('keepy-uppy');
    expect(fnq?.buddy.id).toBe('crikey-steve');
    expect(fnq?.buddy.ability).toBe('croc-wrestle');
  });

  it('validates boss arenas, spawns, checkpoints, and pickups on every campaign level', () => {
    for (const level of CAMPAIGN_LEVELS) {
      expect(level.spawn.x).toBeLessThan(level.boss.arenaStartX);
      expect(level.boss.arenaStartX).toBeLessThan(level.worldWidth - 180);
      expect(level.boss.x).toBeGreaterThanOrEqual(level.boss.arenaStartX + 80);
      expect(level.boss.x).toBeLessThanOrEqual(level.worldWidth - 32);

      // Every level has at least one golden buddy egg
      expect(level.eggs.some((egg) => egg.reward === 'buddy')).toBe(true);

      // Every level has generous Aussie snacks
      const snacks = level.pickups.filter((p) => p.kind === 'snack');
      expect(snacks.length).toBeGreaterThanOrEqual(5);

      // Only the final Tasmania level is marked isFinale
      expect(level.isFinale).toBe(level.id === 'level-06-tasmania');

      // Every Monster Land HD campaign level includes in-level shop doors, secret blocks, and decor
      expect(level.shopDoors.length).toBeGreaterThanOrEqual(2);
      expect(level.secretBlocks.length).toBeGreaterThanOrEqual(3);
      expect(level.decor.length).toBeGreaterThanOrEqual(4);

      // HD transform cleanly projects into native 1280x720 HD space
      const hd = toHdLevel(level);
      expect(hd.worldHeight).toBe(720);
      expect(hd.worldWidth).toBe(level.worldWidth * 2);
      expect(hd.boss.arenaStartX).toBe(level.boss.arenaStartX * 2);
    }
  });

  it('chains campaign progression cleanly from Level 1 to Level 6', () => {
    expect(getNextCampaignLevelId('level-01-sydney')).toBe('level-02-brisbane');
    expect(getNextCampaignLevelId('level-05-uluru')).toBe('level-06-tasmania');
    expect(getNextCampaignLevelId('level-06-tasmania')).toBeUndefined();
  });

  it('parses the sample Perth Level 7 custom template cleanly', () => {
    const raw = JSON.stringify(SAMPLE_CUSTOM_LEVEL);
    const result = parseLevelJson(raw);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.level.id).toBe('custom-07-perth-rottnest');
      expect(result.level.order).toBe(7);
    }
  });

  it('reports clear validation errors for malformed custom level JSON', () => {
    const syntaxFail = parseLevelJson('{ not valid json');
    expect(syntaxFail.ok).toBe(false);
    if (!syntaxFail.ok) {
      expect(syntaxFail.errors[0]).toContain('JSON syntax error');
    }

    const badBoss = {
      ...SAMPLE_CUSTOM_LEVEL,
      id: 'Invalid ID With Spaces',
      boss: {
        ...SAMPLE_CUSTOM_LEVEL.boss,
        arenaStartX: SAMPLE_CUSTOM_LEVEL.worldWidth - 50,
      },
    };
    const schemaFail = parseLevelJson(JSON.stringify(badBoss));
    expect(schemaFail.ok).toBe(false);
    if (!schemaFail.ok) {
      expect(schemaFail.errors.some((e) => e.includes('id'))).toBe(true);
      expect(schemaFail.errors.some((e) => e.includes('boss.arenaStartX'))).toBe(true);
    }
  });
});
