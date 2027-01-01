# Adding New Levels to Wonder Mate (Level 7+)

**Wonder Mate: Great Aussie Adventure** uses a 100% data-driven JSON level system validated with Zod (`src/levels/schema.ts`). You can add new Australian destinations (Perth, Adelaide, Darwin, Gold Coast, Byron Bay, Canberra, etc.) in two ways:

## Option 1: Test Instantly in the Browser (Custom Level Loader)

1. Open the game and navigate to the **Australia Road-Trip Map**.
2. Click **"+ Custom Level"** (or the top-bar **Custom Level** button).
3. Click **Load Perth Level 7 Template** or **Download Template JSON** to grab a working example (`src/levels/sample-custom-perth.json`).
4. Paste or upload your edited JSON file and click **Validate & Play**.
5. Any schema errors are reported by exact field path; valid levels are saved in your browser and appear right on the Australia Road-Trip Map!

## Option 2: Add a Permanent Official Campaign Level (Level 7+)

1. Create a new JSON file in `src/levels/campaign/`, e.g. `level-07-perth.json`.
2. Give it a unique lowercase `id` (e.g. `"level-07-perth"`) and sequential `order` (`7`).
3. Register it in `src/levels/registry.ts`:
   ```ts
   import perthRaw from './campaign/level-07-perth.json';
   // Add validateBuiltIn(perthRaw, 'level-07-perth') to CAMPAIGN_LEVELS
   ```
4. Run `npm test` — `src/__tests__/levelSchema.test.ts` automatically verifies every level in `CAMPAIGN_LEVELS` for schema integrity, boss bounds, reachable checkpoints, and valid enemy/buddy IDs!

## Coordinate System & Gameplay Tips

- **Internal Resolution**: `640 × 360` pixels.
- **Standard Ground Floor**: `y: 312`, `height: 48` (fills `312..360`).
- **Player Jump Physics**: Standard single jump clears ~`80px` vertically and ~`140px` horizontally. Keep required ledge steps ≤ `68px` and standard pits ≤ `110px` (or place a `spring` Hills Hoist / `moving` ferry platform).
- **Boss Arena**: Reserve the final `640px` (`boss.arenaStartX = worldWidth - 640`) as a flat floor with 2 optional dodging ledges around `y: 244`.

## Supported Enum Values

- **`biome`**: `sydney`, `brisbane`, `melbourne`, `fnq`, `uluru`, `tasmania`, `custom`
- **`musicTrack`**: `title`, `coastal`, `suburbs`, `urban`, `tropical`, `outback`, `alpine`, `boss`, `victory`
- **`weather`**: `none`, `four-seasons`, `tropical-rain`, `outback-heat`, `alpine-wind`
- **`buddy.id` / `buddy.ability`**:
  - `hopo` / `rescue-buoy`
  - `bazza` / `keepy-uppy`
  - `macca` / `flat-white-turbo`
  - `crikey-steve` / `croc-wrestle`
  - `bushie-trev` / `bush-tucker`
  - `wedge` / `eagle-swoop`
- **`pickups[].snackType`**: `meat-pie`, `vegemite-toast`, `tim-tam`, `mango`, `lamington`, `snag`, `pavlova`
- **`eggs[].reward`**: `surfboard`, `boomerang`, `buddy`, `invincible`, `rotten`
- **`enemies[].type`**: `bin-chicken`, `magpie`, `bluebottle`, `cane-toad`, `brush-turkey`, `possum`, `coffee-cart`, `seagull`, `posh-pigeon`, `saltie`, `cassowary`, `box-stinger`, `boxing-roo`, `drop-bear`, `redback`, `tassie-devil`, `tiger-snake`
- **`boss.archetype`**: `swoopzilla`, `big-bruce`, `mega-tram`, `chomper`, `bazza-claw`, `bunyip`
