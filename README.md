# xenocode

Above Cinderwake, a broken copper astrolabe hangs over the Obsidian Observatory. Its seven missing rings have taken the form of living bugs. In this turn-based browser RPG, a well-placed line of code can bring one home.

![Cinderwake and the broken astrolabe](docs/screenshots/cinderwake.webp)

## Create a wanderer

Open `/play` and choose an origin. The **Astral Scribe** deals extra spell damage, the **Obsidian Warden** can guard against three quarters of a blow, and the **Ember Courier** has a one-in-four chance to land a critical hit on a correct answer. Choose a starting kit independently of origin. Drag the Three.js character preview to inspect your weapon, armor, and floating relic as you change your build, skin, hair, mark, glow, and cloak.

![The xenocode character creator](docs/screenshots/creator.webp)

## Fight and restore the rings

Take the first writ, **Damp Lenses**, from Cinderwake’s board at `/town`. Each turn the enemy shows its intent. A wind-up gives you a turn to act before a heavy blow. Guard to absorb damage, use a consumable, or commit to an attack. The game draws on 73 programming challenges across 17 technologies.

| Action | How to play |
| --- | --- |
| Strike | Choose an answer or press its number. Strike costs no Aether, and a wrong answer still grazes. |
| Patchfire | Type the missing code and submit with Enter or the cast button. |
| Starchain | Drag code lines into order, or use each line’s up and down buttons. Cast when the sequence is ready. |
| Oracle Trace | Predict the program’s output. A correct trace lands a critical hit. |

![A turn-based xenocode encounter](docs/screenshots/battle.webp)

Win fights to gain experience, gold, and equipment. Correct answers also build technology mastery. Hunt across five regions on the chart at `/map` as your level opens new territory. Each completed writ restores a ring to the town landmark. The seventh leads to the Legacy Monolith. Between battles, visit the inn, buy supplies, or open `/hero` to equip gear, revise your appearance, and inspect your mastery and achievements. After a defeat, Retry restores health and Aether for another attempt at the same encounter.

## Saves

The browser saves one hero per site under the existing `localStorage` key `xenocode-save-v1`. Returning XenoCode players can continue in the same browser on the same site. The game fills in the origin’s starting appearance and equipment when those fields are missing, and credits earlier victories toward the corresponding writs. Hero progress persists through reloads. The turn currently in progress lives in memory.

## Run locally

From the repository root, run the following commands and open [localhost:5173](http://localhost:5173).

```sh
cd frontend
npm ci
npm run dev
```

To type-check, build, and serve the production files locally, run the following commands in `frontend/`.

```sh
npm run build
npm run preview
```

The React and TypeScript game ships as static files in `frontend/dist/`. For a Vercel project rooted at this repository, the checked-in configuration installs and builds the frontend and rewrites game routes to `index.html`. On another static host, configure the same fallback so a direct visit to `/town` or `/play` opens the game. [Vercel configuration](vercel.json)

The original DevQuest curriculum lives in `curriculum/`. The challenge bank used during play is `frontend/src/data/challenges.json`. The separate local DevQuest tools remain in `backend/` and `cli/`.

## Credits and license

The original DevQuest project was built with AGY (Google Antigravity). The browser RPG was developed with Replit Agent. [MIT License](LICENSE)
