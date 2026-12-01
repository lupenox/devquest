import rawChallenges from '@/data/challenges.json';
import type {
  Achievement,
  Appearance,
  Challenge,
  HeroClass,
  Intent,
  Item,
  Loadout,
  Monster,
  Quest,
  Skill,
  TechSlug,
  Zone,
} from './types';

export const GAME_NAME = 'Xenoxode';

/** All challenges, extracted from the DevQuest curriculum. */
export const CHALLENGES = rawChallenges as unknown as Challenge[];

export const TECH_LABELS: Record<TechSlug, string> = {
  python: 'Python',
  javascript: 'JavaScript',
  typescript: 'TypeScript',
  cpp: 'C++',
  fastapi: 'FastAPI',
  sql: 'SQL',
  json: 'JSON',
  xml: 'XML',
  bash: 'Bash',
  git: 'Git',
  neovim: 'Neovim',
  debugging: 'Debugging',
  html: 'HTML',
  css: 'CSS',
  react: 'React',
  playwright: 'Playwright',
  regex: 'Regex',
};

export const HERO_CLASSES: HeroClass[] = [
  {
    id: 'pythonmancer',
    name: 'Astral Scribe',
    tagline: 'Raised among the observatory archives. Writes spells the way others write letters home.',
    affinity: ['python', 'fastapi', 'sql', 'json'],
    baseHp: 90,
    baseMp: 60,
    power: 14,
    color: '#7fe7ff',
    trait: 'Inkwell Mind: spells deal +4 damage.',
    critChance: 0.12,
    guardReduction: 0.55,
    spellPower: 4,
  },
  {
    id: 'kernel-knight',
    name: 'Obsidian Warden',
    tagline: 'Sworn to the observatory gate. Carries the weight of every failed deploy without complaint.',
    affinity: ['bash', 'git', 'neovim', 'debugging', 'cpp'],
    baseHp: 120,
    baseMp: 40,
    power: 16,
    color: '#c98a4b',
    trait: 'Gatekeeper: Guard blocks 75% of a blow instead of 55%.',
    critChance: 0.1,
    guardReduction: 0.75,
    spellPower: 0,
  },
  {
    id: 'script-rogue',
    name: 'Ember Courier',
    tagline: 'Runs signal-fire messages between the towers. Quick, exact, and rarely caught.',
    affinity: ['javascript', 'typescript', 'react', 'html', 'css', 'playwright', 'regex', 'xml'],
    baseHp: 100,
    baseMp: 50,
    power: 15,
    color: '#ff8a4c',
    trait: 'Signal Fire: 25% critical chance on correct answers.',
    critChance: 0.25,
    guardReduction: 0.55,
    spellPower: 1,
  },
];

export const SKILLS: Skill[] = [
  {
    id: 'strike',
    name: 'Strike',
    type: 'attack',
    description: 'Swing your weapon. Answer a concept check to land it clean; a miss still grazes.',
    kind: 'choice',
    mpCost: 0,
    multiplier: 1,
  },
  {
    id: 'fill-blade',
    name: 'Patchfire',
    type: 'spell',
    description: 'Fill the missing code to ignite the spell. Fizzles if wrong.',
    kind: 'fill',
    mpCost: 8,
    multiplier: 1.5,
  },
  {
    id: 'parsons-combo',
    name: 'Starchain',
    type: 'spell',
    description: 'Order the scattered lines into a constellation that strikes in sequence.',
    kind: 'parsons',
    mpCost: 12,
    multiplier: 1.8,
  },
  {
    id: 'trace-sight',
    name: 'Oracle Trace',
    type: 'spell',
    description: 'Predict what the code prints. A true reading is always critical.',
    kind: 'trace',
    mpCost: 15,
    multiplier: 2.2,
  },
];

export const ZONES: Zone[] = [
  {
    id: 'syntax-shire',
    name: 'Syntax Shire',
    subtitle: 'Core Languages',
    description:
      'Rolling hills where indentation is law. Wild generators roam free and loops never quite terminate.',
    techs: ['python', 'javascript', 'typescript', 'cpp'],
    minLevel: 1,
    color: '#4ade80',
    monsterIds: ['indent-slime', 'off-by-one-imp', 'generator-wisp'],
  },
  {
    id: 'terminal-tundra',
    name: 'Terminal Tundra',
    subtitle: 'Dev Tools & Workflow',
    description:
      'A frozen wasteland of blinking cursors. Merge conflicts lurk beneath the ice.',
    techs: ['bash', 'git', 'neovim', 'debugging'],
    minLevel: 2,
    color: '#7dd3fc',
    monsterIds: ['merge-conflict-golem', 'segfault-wraith'],
  },
  {
    id: 'api-citadel',
    name: 'API Citadel',
    subtitle: 'Backend & Data',
    description:
      'A fortress of endpoints guarded by schema sentinels. Malformed payloads are not tolerated.',
    techs: ['fastapi', 'sql', 'json', 'xml'],
    minLevel: 3,
    color: '#fbbf24',
    monsterIds: ['null-pointer-serpent', 'sql-injector'],
  },
  {
    id: 'render-reef',
    name: 'Render Reef',
    subtitle: 'Frontend & Testing',
    description:
      'A glittering reef of components that re-render forever. Flaky tests drift in the current.',
    techs: ['html', 'css', 'react', 'playwright', 'regex'],
    minLevel: 4,
    color: '#f472b6',
    monsterIds: ['rerender-hydra', 'regex-kraken'],
  },
  {
    id: 'null-void',
    name: 'The Null Void',
    subtitle: 'Boss Realm',
    description:
      'Where undefined behavior was born. Only a polyglot hero can face the Legacy Monolith.',
    techs: [
      'python',
      'javascript',
      'typescript',
      'bash',
      'git',
      'sql',
      'react',
      'fastapi',
      'debugging',
      'regex',
    ],
    minLevel: 6,
    color: '#ef4444',
    monsterIds: ['legacy-monolith'],
  },
];

export const MONSTERS: Monster[] = [
  {
    id: 'indent-slime',
    name: 'Indent Slime',
    title: 'Mixer of Tabs and Spaces',
    lore: 'A wobbling mass that raises IndentationError wherever it oozes.',
    zoneId: 'syntax-shire',
    techs: ['python'],
    level: 1,
    maxHp: 60,
    attack: 8,
    xpReward: 40,
    goldReward: 15,
    intents: { strike: 3, hex: 1, mend: 1 },
    loot: [{ itemId: 'tidecut-sabre', chance: 0.35 }],
    shape: 'slime',
    color: '#4ade80',
  },
  {
    id: 'off-by-one-imp',
    name: 'Off-by-One Imp',
    title: 'Keeper of the Fencepost',
    lore: 'It always stops one step too early. Or one step too late.',
    zoneId: 'syntax-shire',
    techs: ['python', 'javascript', 'cpp'],
    level: 2,
    maxHp: 80,
    attack: 10,
    xpReward: 55,
    goldReward: 20,
    intents: { strike: 3, charge: 1 },
    loot: [{ itemId: 'fencepost-knives', chance: 0.35 }],
    shape: 'cube',
    color: '#facc15',
  },
  {
    id: 'generator-wisp',
    name: 'Generator Wisp',
    title: 'The Lazy Evaluator',
    lore: 'It yields only when asked, and never all at once.',
    zoneId: 'syntax-shire',
    techs: ['python', 'typescript'],
    level: 3,
    maxHp: 100,
    attack: 12,
    xpReward: 70,
    goldReward: 25,
    intents: { strike: 2, hex: 2, charge: 1 },
    loot: [{ itemId: 'wisp-lantern', chance: 0.35 }],
    shape: 'wraith',
    color: '#67e8f9',
  },
  {
    id: 'merge-conflict-golem',
    name: 'Merge Conflict Golem',
    title: '<<<<<<< HEAD',
    lore: 'Built from two histories that refused to agree.',
    zoneId: 'terminal-tundra',
    techs: ['git', 'bash'],
    level: 3,
    maxHp: 130,
    attack: 13,
    xpReward: 85,
    goldReward: 35,
    intents: { strike: 2, charge: 2 },
    loot: [{ itemId: 'conflict-plate', chance: 0.35 }],
    shape: 'golem',
    color: '#94a3b8',
  },
  {
    id: 'segfault-wraith',
    name: 'Segfault Wraith',
    title: 'Core Dumper',
    lore: 'It reads memory that was never yours. Only a debugger can pin it down.',
    zoneId: 'terminal-tundra',
    techs: ['debugging', 'neovim', 'cpp'],
    level: 4,
    maxHp: 150,
    attack: 15,
    xpReward: 100,
    goldReward: 40,
    intents: { strike: 2, hex: 2, charge: 1 },
    loot: [{ itemId: 'starlit-glaive', chance: 0.35 }],
    shape: 'wraith',
    color: '#a78bfa',
  },
  {
    id: 'null-pointer-serpent',
    name: 'Null Pointer Serpent',
    title: 'Dereferencer of Nothing',
    lore: 'Its bite returns None where you expected a value.',
    zoneId: 'api-citadel',
    techs: ['fastapi', 'json', 'xml'],
    level: 4,
    maxHp: 160,
    attack: 16,
    xpReward: 110,
    goldReward: 45,
    intents: { strike: 3, hex: 1, charge: 1 },
    loot: [{ itemId: 'nightglass-robe', chance: 0.35 }],
    shape: 'serpent',
    color: '#fbbf24',
  },
  {
    id: 'sql-injector',
    name: 'The SQL Injector',
    title: "Robert'); DROP TABLE Students;--",
    lore: 'Concatenates strings into queries. Fears only parameter binding.',
    zoneId: 'api-citadel',
    techs: ['sql', 'fastapi'],
    level: 5,
    maxHp: 180,
    attack: 18,
    xpReward: 130,
    goldReward: 55,
    intents: { strike: 2, charge: 2 },
    loot: [{ itemId: 'injector-tome', chance: 0.35 }],
    shape: 'golem',
    color: '#f97316',
  },
  {
    id: 'rerender-hydra',
    name: 'Re-render Hydra',
    title: 'Missing Dependency Array',
    lore: 'Cut off one render and two more take its place.',
    zoneId: 'render-reef',
    techs: ['react', 'html', 'css'],
    level: 5,
    maxHp: 190,
    attack: 18,
    xpReward: 140,
    goldReward: 60,
    intents: { strike: 3, hex: 1, charge: 1 },
    loot: [{ itemId: 'obsidian-carapace', chance: 0.35 }],
    shape: 'serpent',
    color: '#f472b6',
  },
  {
    id: 'regex-kraken',
    name: 'Regex Kraken',
    title: 'Catastrophic Backtracker',
    lore: 'Its tentacles match everything, slowly. (.*)*$',
    zoneId: 'render-reef',
    techs: ['regex', 'playwright', 'javascript'],
    level: 6,
    maxHp: 210,
    attack: 20,
    xpReward: 160,
    goldReward: 70,
    intents: { strike: 3, hex: 1, mend: 1 },
    loot: [{ itemId: 'meridian-staff', chance: 0.35 }],
    shape: 'slime',
    color: '#22d3ee',
  },
  {
    id: 'legacy-monolith',
    name: 'The Legacy Monolith',
    title: 'Ten Thousand Lines, Zero Tests',
    lore: 'A god-class from a forgotten era. Every concept you have learned will be tested.',
    zoneId: 'null-void',
    techs: [
      'python',
      'javascript',
      'typescript',
      'bash',
      'git',
      'sql',
      'react',
      'fastapi',
      'debugging',
      'regex',
    ],
    level: 8,
    maxHp: 360,
    attack: 24,
    xpReward: 400,
    goldReward: 200,
    intents: { strike: 2, charge: 2, hex: 1, mend: 1 },
    loot: [{ itemId: 'monolith-maul', chance: 0.35 }],
    shape: 'dragon',
    color: '#ef4444',
    isBoss: true,
  },
];

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first-quest', name: 'First Quest', description: 'Win your first battle.' },
  { id: 'bug-hunter', name: 'Bug Hunter', description: 'Defeat the Segfault Wraith.' },
  { id: 'polyglot-5', name: 'Polyglot V', description: 'Earn mastery XP in 5 or more technologies.' },
  { id: 'polyglot-10', name: 'Polyglot X', description: 'Earn mastery XP in 10 or more technologies.' },
  { id: 'boss-slayer', name: 'Boss Slayer', description: 'Defeat the Legacy Monolith.' },
  { id: 'flow-state', name: 'Flow State 3x', description: 'Reach a 3x answer combo in battle.' },
  { id: 'level-5', name: 'Level 5 Hero', description: 'Reach hero level 5.' },
  { id: 'parsons-master', name: 'Line Whisperer', description: 'Land a Parsons Combo.' },
  { id: 'tracer', name: 'Stack Tracer', description: 'Land a Trace Sight critical hit.' },
  { id: 'flawless', name: 'Zero Warnings', description: 'Win a battle without a wrong answer.' },
];

export const POTION_COST = 20;
export const ETHER_COST = 25;
export const POTION_HEAL = 40;
export const ETHER_RESTORE = 30;

export const getMonster = (id: string) => MONSTERS.find((m) => m.id === id);
export const getZone = (id: string) => ZONES.find((z) => z.id === id);
export const getHeroClass = (id: HeroClass['id']) =>
  HERO_CLASSES.find((c) => c.id === id)!;
export const getSkill = (id: Skill['id']) => SKILLS.find((s) => s.id === id)!;

/* ---------------------------------------------------------------- *
 * Chapter I: The Broken Astrolabe
 * ---------------------------------------------------------------- */

export const CHAPTER = {
  number: 'I',
  title: 'The Broken Astrolabe',
  town: 'Cinderwake',
  landmark: 'the Obsidian Observatory',
  premise:
    'Above Cinderwake the great copper astrolabe hangs cracked over the Obsidian Observatory. Each ring it lost fell into the wilds as a living bug. Bring the rings home and the sky will compile again.',
};

const COPPER = '#b87333';
const CYAN = '#7fe7ff';
const EMBER = '#ff7a3d';
const OBSIDIAN = '#1b1d24';

export const ITEMS: Item[] = [
  /* --- weapons --- */
  { id: 'tarnished-sabre', name: 'Tarnished Sabre', slot: 'weapon', rarity: 'common', model: 'sabre', tint: COPPER, attack: 4, price: 0,
    description: '+4 strike damage.', flavor: 'Green at the hilt where a hundred hands have held it.' },
  { id: 'warden-maul', name: 'Gatewarden Maul', slot: 'weapon', rarity: 'common', model: 'warhammer', tint: '#6b6f7a', attack: 6, price: 0,
    description: '+6 strike damage.', flavor: 'An iron head on an obsidian haft. It has opened more doors than any key.' },
  { id: 'ash-staff', name: 'Ashwood Staff', slot: 'weapon', rarity: 'common', model: 'staff', tint: '#8a6a4a', attack: 2, spell: 3, price: 0,
    description: '+2 strike, +3 spell damage.', flavor: 'Cut from the one tree that grew in the observatory courtyard.' },
  { id: 'tidecut-sabre', name: 'Tidecut Sabre', slot: 'weapon', rarity: 'fine', model: 'sabre', tint: '#5fb7c9', attack: 7, price: 0,
    description: '+7 strike damage.', flavor: 'Fished out of the Indent Slime, still dripping with whitespace.' },
  { id: 'fencepost-knives', name: 'Fencepost Knives', slot: 'weapon', rarity: 'fine', model: 'twin-knives', tint: EMBER, attack: 8, price: 0,
    description: '+8 strike damage.', flavor: 'Two blades, because one is always off by one.' },
  { id: 'ember-edge', name: 'Ember Edge', slot: 'weapon', rarity: 'fine', model: 'sabre', tint: EMBER, attack: 8, price: 120,
    description: '+8 strike damage.', flavor: 'Quenched in the forge-fires under Cinderwake. It never quite cools.' },
  { id: 'starlit-glaive', name: 'Starlit Glaive', slot: 'weapon', rarity: 'rare', model: 'glaive', tint: CYAN, attack: 11, price: 0,
    description: '+11 strike damage.', flavor: 'Its blade remembers the constellation it was cut from.' },
  { id: 'meridian-staff', name: 'Meridian Staff', slot: 'weapon', rarity: 'rare', model: 'staff', tint: CYAN, attack: 5, spell: 7, price: 0,
    description: '+5 strike, +7 spell damage.', flavor: 'Aligned to true north of the observatory, whichever way you hold it.' },
  { id: 'monolith-maul', name: 'Monolith Breaker', slot: 'weapon', rarity: 'astral', model: 'warhammer', tint: OBSIDIAN, attack: 16, price: 0,
    description: '+16 strike damage.', flavor: 'Carved from the god-class itself. Ten thousand lines, now one hammer.' },

  /* --- armor --- */
  { id: 'patched-leathers', name: 'Patched Leathers', slot: 'armor', rarity: 'common', model: 'leathers', tint: '#6a4a33', defense: 3, hp: 5, price: 0,
    description: '+3 defense, +5 HP.', flavor: 'Every patch is a lesson. Some are lessons twice.' },
  { id: 'warden-plate', name: 'Gatewarden Plate', slot: 'armor', rarity: 'common', model: 'plate', tint: '#5d626e', defense: 6, hp: 15, price: 0,
    description: '+6 defense, +15 HP.', flavor: 'Heavy, honest, and dented in all the right places.' },
  { id: 'scribe-robe', name: 'Archive Robe', slot: 'armor', rarity: 'common', model: 'robe', tint: '#2b3550', defense: 1, mp: 10, price: 0,
    description: '+1 defense, +10 Aether.', flavor: 'Ink-stained at the cuffs. The ink still moves at night.' },
  { id: 'copperweave-mantle', name: 'Copperweave Mantle', slot: 'armor', rarity: 'fine', model: 'mantle', tint: COPPER, defense: 5, hp: 10, mp: 5, price: 140,
    description: '+5 defense, +10 HP, +5 Aether.', flavor: 'Woven from wire salvaged off the fallen astrolabe rings.' },
  { id: 'conflict-plate', name: 'Conflict Plate', slot: 'armor', rarity: 'fine', model: 'plate', tint: '#8a5a3a', defense: 8, hp: 18, price: 0,
    description: '+8 defense, +18 HP.', flavor: 'Two armors merged into one. Somehow it resolved cleanly.' },
  { id: 'nightglass-robe', name: 'Nightglass Robe', slot: 'armor', rarity: 'rare', model: 'robe', tint: '#16324a', defense: 3, mp: 20, spell: 3, price: 0,
    description: '+3 defense, +20 Aether, +3 spell damage.', flavor: 'Holds a little of the night sky in its folds.' },
  { id: 'obsidian-carapace', name: 'Obsidian Carapace', slot: 'armor', rarity: 'rare', model: 'plate', tint: OBSIDIAN, defense: 11, hp: 28, price: 0,
    description: '+11 defense, +28 HP.', flavor: 'Shed by the Hydra between renders. Cold to the touch, always.' },

  /* --- relics --- */
  { id: 'cracked-orb', name: 'Cracked Focus Orb', slot: 'relic', rarity: 'common', model: 'orb', tint: CYAN, spell: 3, price: 0,
    description: '+3 spell damage.', flavor: 'The crack lets the light out. That is the point.' },
  { id: 'warden-tome', name: 'Gate Ledger', slot: 'relic', rarity: 'common', model: 'tome', tint: '#5a3a2a', spell: 2, hp: 8, price: 0,
    description: '+2 spell damage, +8 HP.', flavor: 'Every traveler who ever passed the gate, in a cramped hand.' },
  { id: 'signal-lantern', name: 'Signal Lantern', slot: 'relic', rarity: 'common', model: 'lantern', tint: EMBER, spell: 4, mp: 10, price: 0,
    description: '+4 spell damage, +10 Aether.', flavor: 'Lit once, from the last fire the old couriers kept.' },
  { id: 'wisp-lantern', name: 'Wisp-caught Lantern', slot: 'relic', rarity: 'fine', model: 'lantern', tint: CYAN, spell: 6, mp: 8, price: 0,
    description: '+6 spell damage, +8 Aether.', flavor: 'A generator wisp, politely asked to yield forever.' },
  { id: 'ember-lantern', name: 'Ember Lantern', slot: 'relic', rarity: 'fine', model: 'lantern', tint: EMBER, spell: 6, mp: 6, price: 130,
    description: '+6 spell damage, +6 Aether.', flavor: 'Sold by the forge-wives, who refuse to say what burns inside.' },
  { id: 'injector-tome', name: 'Parameterized Codex', slot: 'relic', rarity: 'rare', model: 'tome', tint: '#3a2a5a', spell: 8, hp: 10, price: 0,
    description: '+8 spell damage, +10 HP.', flavor: 'Nothing written in it can be turned against its reader.' },
  { id: 'astrolabe-shard', name: 'Astrolabe Ring Shard', slot: 'relic', rarity: 'rare', model: 'astrolabe', tint: COPPER, spell: 8, mp: 12, price: 0,
    description: '+8 spell damage, +12 Aether.', flavor: 'A sliver of the great ring. It hums toward the observatory.' },
  { id: 'astral-gyre', name: 'Astral Gyre', slot: 'relic', rarity: 'astral', model: 'astrolabe', tint: CYAN, spell: 13, mp: 20, attack: 4, price: 0,
    description: '+13 spell, +4 strike damage, +20 Aether.', flavor: 'The astrolabe\u2019s heart, turning again in your hand.' },
];

export const getItem = (id: string) => ITEMS.find((i) => i.id === id);

export const LOADOUTS: Loadout[] = [
  { id: 'duelist', name: 'Duelist\u2019s Kit', summary: 'Sabre, leathers and a cracked focus. Balanced, with an extra potion.',
    items: { weapon: 'tarnished-sabre', armor: 'patched-leathers', relic: 'cracked-orb' }, potions: 3, ethers: 1 },
  { id: 'bulwark', name: 'Warden\u2019s Kit', summary: 'Maul and heavy plate. Hits hard and shrugs off blows; few spells.',
    items: { weapon: 'warden-maul', armor: 'warden-plate', relic: 'warden-tome' }, potions: 2, ethers: 1 },
  { id: 'lantern', name: 'Lantern-bearer\u2019s Kit', summary: 'Staff, robe and signal lantern. Deep Aether for spellwork, thin armor.',
    items: { weapon: 'ash-staff', armor: 'scribe-robe', relic: 'signal-lantern' }, potions: 1, ethers: 3 },
];

export const getLoadout = (id: string) => LOADOUTS.find((l) => l.id === id) ?? LOADOUTS[0];

export const QUESTS: Quest[] = [
  { id: 'q-damp-lenses', title: 'Damp Lenses', giver: 'Archivist Oriel', monsterId: 'indent-slime', rewardGold: 25,
    brief: 'Something wet and badly indented is fogging the lower telescopes. Clear it out of Syntax Shire before it reaches the archive.' },
  { id: 'q-fencepost', title: 'The Fencepost Thief', giver: 'Warden Kesh', monsterId: 'off-by-one-imp', rewardGold: 30,
    brief: 'An imp keeps stealing the last post from every fence. Or the first. Nobody can agree. Stop it.' },
  { id: 'q-tundra-gate', title: 'Seams of the Tundra Gate', giver: 'Warden Kesh', monsterId: 'merge-conflict-golem', rewardGold: 40, rewardItemId: 'copperweave-mantle',
    brief: 'The northern gate is held shut by a golem made of two histories that refuse to agree. Resolve it.' },
  { id: 'q-hollow-signal', title: 'The Hollow Signal', giver: 'Cartographer Ilse', monsterId: 'segfault-wraith', rewardGold: 50,
    brief: 'Our signal towers report from addresses that no longer exist. A wraith is reading where it should not.' },
  { id: 'q-citadel-null', title: 'Nothing at the Citadel', giver: 'Archivist Oriel', monsterId: 'null-pointer-serpent', rewardGold: 60, rewardItemId: 'astrolabe-shard',
    brief: 'A serpent coils around a ring shard in the API Citadel and returns nothing when asked. Take the shard back.' },
  { id: 'q-many-heads', title: 'Too Many Heads', giver: 'Cartographer Ilse', monsterId: 'rerender-hydra', rewardGold: 70,
    brief: 'Every time the reef is mapped, the Hydra grows a new head and redraws the coastline. End the loop.' },
  { id: 'q-last-ring', title: 'The Astrolabe\u2019s Last Ring', giver: 'Archivist Oriel', monsterId: 'legacy-monolith', rewardGold: 150, rewardItemId: 'astral-gyre',
    brief: 'The last ring sits inside the Legacy Monolith in the Null Void. Bring it home and the astrolabe will turn again.' },
];

export const getQuest = (id: string) => QUESTS.find((q) => q.id === id);

export const INTENT_LABELS: Record<Intent, { name: string; hint: string }> = {
  strike: { name: 'Strike', hint: 'A normal attack. Guarding softens it.' },
  charge: { name: 'Winding Up', hint: 'Gathering power. Next turn comes a heavy blow.' },
  heavy: { name: 'Heavy Blow', hint: 'Over twice the damage. Guard now.' },
  hex: { name: 'Hex', hint: 'A weaker hit that drains your Aether.' },
  mend: { name: 'Mending', hint: 'It will heal itself. Strike hard now.' },
};

export const APPEARANCE_OPTIONS = {
  skin: ['#f1d2b6', '#d9a982', '#b07a52', '#7d4f33', '#4a2f22', '#9aa7b8'],
  hairColor: ['#1a1412', '#5a3a22', '#a8642e', '#d8c7a0', '#c9ccd4', '#2e4f6a'],
  glow: [CYAN, EMBER, '#c9a2ff', '#9dff8a', '#ffd56b'],
  cloak: ['#3a1f1a', '#1f2b3a', '#2b2b30', '#4a3420', '#1f3a33', '#5a1e24'],
  hair: ['shorn', 'braid', 'mane', 'hood'] as Appearance['hair'][],
  build: ['slight', 'balanced', 'broad'] as Appearance['build'][],
  mark: ['none', 'circuit', 'ember', 'star'] as Appearance['mark'][],
};

export const DEFAULT_APPEARANCE: Record<HeroClass['id'], Appearance> = {
  pythonmancer: { skin: '#d9a982', hair: 'braid', hairColor: '#1a1412', glow: CYAN, cloak: '#1f2b3a', build: 'slight', mark: 'star' },
  'kernel-knight': { skin: '#7d4f33', hair: 'shorn', hairColor: '#c9ccd4', glow: EMBER, cloak: '#3a1f1a', build: 'broad', mark: 'circuit' },
  'script-rogue': { skin: '#f1d2b6', hair: 'hood', hairColor: '#a8642e', glow: EMBER, cloak: '#2b2b30', build: 'balanced', mark: 'ember' },
};

/** Default loadout for v1 saves, matched to the old class. */
export const DEFAULT_LOADOUT: Record<HeroClass['id'], Loadout['id']> = {
  pythonmancer: 'lantern',
  'kernel-knight': 'bulwark',
  'script-rogue': 'duelist',
};
