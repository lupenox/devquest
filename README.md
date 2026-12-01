# XenoCode — Fight Monsters With Code

**XenoCode** ([xenocode.space](https://xenocode.space)) is a free, browser-based, turn-based fantasy RPG in the spirit of classic Flash-era portal games like AdventureQuest, where **every attack is a real programming challenge**. You create a hero, explore an alien coding planet rendered in **Three.js**, and defeat bugs, wraiths, and legacy monoliths by answering questions drawn from the DevQuest curriculum: Python, JavaScript, TypeScript, SQL, Git, Bash, React, Regex, FastAPI, Neovim, debugging, and more.

Get it right and your spell lands. Get it wrong and it fizzles, and the monster hits back.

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
