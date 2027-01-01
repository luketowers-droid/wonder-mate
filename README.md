# Wonder Mate: Great Aussie Adventure

**Play Live on Vercel:** https://wonder-mate-seven.vercel.app

A 16-bit retro side-scrolling adventure game inspired by classic *Wonder Boy* (1986 & *Monster Land*), set across 6 iconic Australian regions — built with **Phaser 3 + TypeScript + Vite** and hosted on **Vercel**.

## Features

- **Playable Aussie Duo**: Choose **Jacko** or **Matilda** to rescue **Digger the Kelpie** and the stolen **Golden Meat Pie** from the **Mythical Bunyip**.
- **Hybrid Classic Wonder Boy Gameplay**:
  - Constantly draining **Tucker / Vitality Bar** replenished by Aussie snacks (*Meat Pies, Vegemite Toast, Tim Tams, Bowen Mangoes, Lamingtons, Bunnings Snags, and Golden Pavlova*).
  - Crack **Giant Emu Eggs** for **Surfboard rides** (extra speed + hit shield), **Returning Boomerangs**, **Vegemite Super-Juice** invincibility, and **Golden Mate Eggs**.
  - Collect **Dollarydoos (`$`)** and visit **Big Dave's Servo & Milk Bar** between stages for permanent upgrades (*Double-Plugger Thongs, Insulated Esky Pouch, Steel-Tipped Boomerang, Akubra Armour, Golden Malibu Surfboard*).
- **6 Launch Levels Across Australia**:
  1. **Sydney** (*Bondi Beach to the Harbour*) — Mate: **Hopo the Bondi Lifeguard** • Boss: **Swoopzilla**
  2. **Brisbane** (*South Bank & Jacaranda Suburbs*) — Mate: **Bazza the Blue Heeler** (*Keepy-Uppy balloon bounce!*) • Boss: **Big Bruce**
  3. **Melbourne** (*Laneways, Trams & Great Ocean Rd*) — Mate: **Macca the Barista** (*Flat White Turbo*) • Boss: **Runaway Mega Tram**
  4. **Far North QLD** (*Daintree & Great Barrier Reef*) — Mate: **Crikey Steve** (*Outback Wildlife Ranger*) • Boss: **Chomper**
  5. **Uluru Red Centre** (*Outback Mesas & Drop-Bear Country*) — Mate: **Bushie Trev** • Boss: **Bazza-Claw**
  6. **Tasmania Finale** (*Cradle Mountain & Bunyip's Lair*) — Mate: **Wedge & Tilly** • Final Boss: **The Mythical Bunyip**
- **Extensible Level 7+ JSON Architecture**: Drop new level JSON files into `src/levels/campaign/` or test custom levels live via the in-game **+ Custom Level** modal (includes a ready-to-play **Perth & Rottnest Level 7** template). See [docs/ADDING_LEVELS.md](docs/ADDING_LEVELS.md).
- **16-bit Pixel Art & Chiptune Audio**: Custom programmatic pixel sprites, iconic Aussie landmark parallax backdrops, Web Audio chiptune soundtrack, optional CRT scanlines, plus keyboard, gamepad, and responsive mobile touch controls.

## Controls

| Action | Keyboard | Gamepad | Touch |
|---|---|---|---|
| Run | `←` `→` or `A` `D` | D-Pad / Stick | `◀` `▶` |
| Jump / Double Jump | `Space`, `↑`, `W`, `Z` | A / Cross | `JUMP` |
| Throw Boomerang | `X`, `J`, `Shift` | X / B | `RANG` |
| Summon Regional Mate | `C`, `E`, `K` | Y / RB | `MATE` |
| Pause (Smoko Break) | `P` / `Esc` | Start | HUD `II` |

## Local Development

```bash
npm install
npm run dev        # Start local dev server (http://localhost:5173)
npm run typecheck  # Strict TypeScript check
npm test           # Run Vitest unit & level integrity tests
npm run build      # Build production bundle to dist/
```
