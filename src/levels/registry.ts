import { LevelDefinitionSchema, type LevelDefinition } from './schema';
import sydneyRaw from './campaign/level-01-sydney.json';
import brisbaneRaw from './campaign/level-02-brisbane.json';
import melbourneRaw from './campaign/level-03-melbourne.json';
import fnqRaw from './campaign/level-04-fnq.json';
import uluruRaw from './campaign/level-05-uluru.json';
import tasmaniaRaw from './campaign/level-06-tasmania.json';
import samplePerthRaw from './sample-custom-perth.json';

function validateBuiltIn(raw: unknown, label: string): LevelDefinition {
  const result = LevelDefinitionSchema.safeParse(raw);
  if (!result.success) {
    const details = result.error.issues
      .map((i) => `${i.path.join('.')}: ${i.message}`)
      .join('; ');
    throw new Error(`Invalid built-in level "${label}": ${details}`);
  }
  return result.data;
}

/**
 * Official 6-level launch campaign.
 * To add Level 7+ permanently, drop a new JSON file in src/levels/campaign/
 * and add it to this array — RoadTripMapScene, SaveManager, and GameScene pick it up automatically.
 */
export const CAMPAIGN_LEVELS: LevelDefinition[] = [
  validateBuiltIn(sydneyRaw, 'level-01-sydney'),
  validateBuiltIn(brisbaneRaw, 'level-02-brisbane'),
  validateBuiltIn(melbourneRaw, 'level-03-melbourne'),
  validateBuiltIn(fnqRaw, 'level-04-fnq'),
  validateBuiltIn(uluruRaw, 'level-05-uluru'),
  validateBuiltIn(tasmaniaRaw, 'level-06-tasmania'),
].sort((a, b) => a.order - b.order);

export const SAMPLE_CUSTOM_LEVEL: LevelDefinition = validateBuiltIn(
  samplePerthRaw,
  'sample-custom-perth',
);

export function getCampaignLevelById(id: string): LevelDefinition | undefined {
  return CAMPAIGN_LEVELS.find((level) => level.id === id);
}

export function getNextCampaignLevelId(currentLevelId: string): string | undefined {
  const idx = CAMPAIGN_LEVELS.findIndex((level) => level.id === currentLevelId);
  if (idx < 0 || idx >= CAMPAIGN_LEVELS.length - 1) return undefined;
  return CAMPAIGN_LEVELS[idx + 1].id;
}
