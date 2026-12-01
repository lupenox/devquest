# Xenoxode — Fight Monsters With Code

**Xenoxode** is the live direction of this game. The public site is still [xenocode.space](https://xenocode.space). It is a free, browser-based, turn-based fantasy RPG in the spirit of AdventureQuest: **every attack is a real programming challenge** drawn from this repo's curriculum (Python, JavaScript, TypeScript, SQL, Git, Bash, React, Regex, FastAPI, Neovim, debugging, and more).

Get it right and your spell lands. Get it wrong and it fizzles, and the monster hits back.

The look being built is an original dark science-fantasy: tarnished copper, starlight cyan, and ember light. A broken copper astrolabe hangs over the obsidian observatory above the town of **Cinderwake**.

## Where it left off

`develop` still contains the 1 Dec 2026 XenoCode rebuild (commit `23c2015`): Pythonmancer, Kernel Knight, and Script Rogue, a Three.js planet, and the battle arena described below. That commit is what this README's combat and page tables describe.

The Replit workspace **Xeno Code Quest** (`artifacts/xenocode`) was redesigned after that commit. Those files are **not in this branch yet**:

- The player-facing name is Xenoxode. The landing shows the astrolabe over Cinderwake.
- The creator has three origins: **Astral Scribe** (Inkwell Mind), **Obsidian Warden** (Gatekeeper), and **Ember Courier** (Signal Fire). Switching origin changes stats, silhouette, and kit.
- The creator and landing use `src/three/heroModel.ts`, `HeroPreview.tsx`, and `Observatory.tsx` instead of the planet scene.
- `HeroPreview.tsx` was reframed so Astral Scribe's staff and lantern stay inside the stage. That was checked on the desktop-width dev preview at `/play`.
- `Observatory.tsx` varies the town houses in height, width, and spacing. The landing camera sits on the astrolabe, so that town change is saved and not confirmed on screen.
- An earlier browser playtest covered the core loop. It was not repeated after the art edits.
- The dev preview is a temporary `replit.dev` link. It is not published. The Replit agent then stopped because the workspace is out of credits for Max. A payment method is already on the account.

## Next

- Copy the Replit art-pass files back into this repo (`heroModel.ts`, `HeroPreview.tsx`, `Observatory.tsx`, and the Cinderwake pages) and replace the planet-era creator.
- Sculpt the hero so the front reads as a masked or faced figure with layered armor, a cloak, and a weapon that stays distinct per origin and per equipped reward.
- Frame Cinderwake in the landing camera: asymmetric skyline, observatory stair, buttresses, weathered copper ribs, and readable broken rings.
- Play one full chapter and record it: create a hero, read an enemy tell, answer a challenge, win, equip the reward, reload, and also lose and retry.
- Add agent credits only if the Replit agent should keep iterating. Leave the public deploy to the owner.

---

## How You Fight With Code

Each turn you pick a skill. Each skill maps to a DevQuest challenge type:

| Skill | Challenge type | What you do |
| --- | --- | --- |
| **Syntax Strike** | Multiple choice | Pick the correct answer (keys `1`–`4` work too). Your basic attack. |
| **Fill Blade** | Fill in the blank | Type the missing token in a code snippet. Hits harder. |
| **Parsons Combo** | Parsons puzzle | Reorder shuffled lines of code into a working program. Multi-hit combo. |
| **Trace Sight** | Code tracing | Predict what a snippet prints. Correct traces are critical hits. |

- **Correct answers** deal damage, build a combo multiplier, and award hero XP **and** mastery XP in that challenge's technology.
- **Wrong answers** fizzle. The monster counter-attacks and the correct answer and explanation are shown so you learn from it.
- Skills cost MP, potions restore HP, ethers restore MP, and you can always flee.

There are **73 challenges across 17 technologies**, pulled from this repo's `curriculum/` JSON.

## The World

This is the game committed on `develop`. The live Replit preview has already renamed the three origins to Astral Scribe, Obsidian Warden, and Ember Courier.

- **Three hero classes**: the **Pythonmancer** (high MP spellcaster), the **Kernel Knight** (high HP tank), and the **Script Rogue** (crit-focused).
- **Five zones** that unlock as you level: Syntax Shire, Terminal Tundra, API Citadel, Render Reef, and The Null Void.
- **Ten monsters** themed on real bugs, including the Indent Slime, Off-by-One Imp, Merge Conflict Golem, Segfault Wraith, Null Pointer Serpent, The SQL Injector, Re-render Hydra, Regex Kraken, and the final boss, **The Legacy Monolith**.
- **Town**: buy potions and ethers at the shop and rest at the inn.
- **Hero sheet**: level, stats, per-technology mastery bars, answer accuracy, and **ten achievements** (Bug Hunter, Polyglot X, Zero Warnings, Boss Slayer, and more).

## Pages

| Route | Description |
| --- | --- |
| `/` | Portal landing page: logo over a spinning 3D planet, lore, skills, zones, classes, and technologies. |
| `/play` | Create a hero or continue your saved one. |
| `/town` | Shop, inn, and quick links. |
| `/map` | Interactive Three.js planet. Drag to rotate and click zone beacons to choose a monster. |
| `/battle` | Three.js battle arena with animated hero and monster, spell effects, damage numbers, and the challenge panel. |
| `/hero` | Character sheet, mastery, and achievements. |

## Tech Stack

- **React 19 + TypeScript + Vite 6**
- **Three.js** for the planet, world map, and battle arena (all geometry is built from primitives and shaders, no external models)
- **Tailwind CSS v4**, plus a few Radix UI primitives for dialogs, tooltips, and toasts
- **wouter** for routing
- Progress is saved in the browser's `localStorage` (key `xenocode-save-v1`). There are no accounts and no server is required, so the site deploys as static files.

All character art and the logo are original. XenoCode is inspired by the feel of classic browser RPG portals but uses none of their trademarks or assets.

## Running Locally

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173
npm run build      # typecheck + production build to frontend/dist
npm run preview    # serve the production build
```

## Deployment

The site deploys to **Vercel** using the root `vercel.json`: it runs `npm ci` and `npm run build` in `frontend/` and serves `frontend/dist`, with an SPA rewrite so routes like `/battle` load `index.html`.

## Project Layout

```
frontend/              XenoCode game (what xenocode.space serves)
  src/game/            Game engine: types, data (classes, skills, zones, monsters), battle logic, save store
  src/data/            challenges.json, extracted from curriculum/
  src/three/           Three.js scenes (planet, world map, battle arena)
  src/pages/           Landing, play, town, map, battle, hero
  src/components/game/ Game UI (challenge panels, HUD, site chrome)
  public/art/          Original character and backdrop art
curriculum/            DevQuest lesson and challenge source (JSON)
backend/, cli/         Original local-first DevQuest engine (FastAPI + Neovim labs CLI)
```

### About the DevQuest engine

The `backend/` and `cli/` folders contain the original local-first **DevQuest** engine: Neovim auto-graded labs, local graders, spaced repetition, and GitHub repo interview prep. They are kept for local use, and their curriculum is the source of XenoCode's battle challenges. The previous DevQuest web dashboard is still available in git history (see the `main` branch).

## Credits

The original DevQuest project was built by prompting **AGY (Google Antigravity)**. The XenoCode game rebuild was made with **Replit Agent**.

## License

Released under the [MIT License](LICENSE).
