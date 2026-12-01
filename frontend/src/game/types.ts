export type TechSlug =
  | 'python'
  | 'javascript'
  | 'typescript'
  | 'cpp'
  | 'fastapi'
  | 'sql'
  | 'json'
  | 'xml'
  | 'bash'
  | 'git'
  | 'neovim'
  | 'debugging'
  | 'html'
  | 'css'
  | 'react'
  | 'playwright'
  | 'regex';

interface ChallengeBase {
  id: string;
  tech: TechSlug;
  module: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced' | string;
  xp: number;
  explanation: string;
}

export interface ChoiceChallenge extends ChallengeBase {
  kind: 'choice';
  question: string;
  options: string[];
  answer: number;
  hint: string;
}

export interface FillChallenge extends ChallengeBase {
  kind: 'fill';
  prompt: string;
  /** Code template; each `___` is a blank, in order. */
  template: string;
  blanks: { accepted: string[]; hint: string }[];
}

export interface ParsonsChallenge extends ChallengeBase {
  kind: 'parsons';
  prompt: string;
  lines: string[];
  /** Each valid order is a list of indexes into `lines`. */
  validOrders: number[][];
}

export interface TraceChallenge extends ChallengeBase {
  kind: 'trace';
  prompt: string;
  code: string[];
  checkpoints: { label: string; accepted: string[]; expected: string }[];
}

export type Challenge =
  | ChoiceChallenge
  | FillChallenge
  | ParsonsChallenge
  | TraceChallenge;

export type ChallengeKind = Challenge['kind'];

/** What the player submits for a challenge. */
export type ChallengeAnswer =
  | { kind: 'choice'; index: number }
  | { kind: 'fill'; values: string[] }
  | { kind: 'parsons'; order: number[] }
  | { kind: 'trace'; values: string[] };

export interface HeroClass {
  id: 'pythonmancer' | 'kernel-knight' | 'script-rogue';
  name: string;
  tagline: string;
  /** Techs this class deals bonus damage with. */
  affinity: TechSlug[];
  baseHp: number;
  baseMp: number;
  power: number;
  color: string;
  /** Short description of the origin's passive trait. */
  trait: string;
  /** Base critical chance on correct answers. */
  critChance: number;
  /** Fraction of incoming damage removed while guarding. */
  guardReduction: number;
  /** Flat bonus to spell damage. */
  spellPower: number;
}

export interface Skill {
  id: 'strike' | 'fill-blade' | 'parsons-combo' | 'trace-sight';
  /** `attack` uses the weapon; `spell` spends Aether and uses the relic. */
  type: 'attack' | 'spell';
  name: string;
  description: string;
  /** Challenge type this skill casts. */
  kind: ChallengeKind;
  mpCost: number;
  /** Damage multiplier applied on a correct answer. */
  multiplier: number;
}

export interface Monster {
  id: string;
  name: string;
  title: string;
  lore: string;
  zoneId: string;
  /** Techs this monster's challenges are drawn from. */
  techs: TechSlug[];
  level: number;
  maxHp: number;
  attack: number;
  xpReward: number;
  goldReward: number;
  /** Weighted intent pattern; the monster telegraphs one each turn. */
  intents: Partial<Record<Intent, number>>;
  /** What the player sees when the monster telegraphs each intent. */
  tells?: Partial<Record<Intent, string>>;
  /** Loot table: item id and drop chance (0-1). First kill always drops the first entry. */
  loot: { itemId: string; chance: number }[];
  /** Visual hints for the 3D renderer. */
  shape: 'slime' | 'golem' | 'wraith' | 'serpent' | 'dragon' | 'cube';
  color: string;
  isBoss?: boolean;
}

export interface Zone {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  techs: TechSlug[];
  minLevel: number;
  color: string;
  monsterIds: string[];
}

export interface Achievement {
  id: string;
  name: string;
  description: string;
}

export type OriginId = HeroClass['id'];
export type LoadoutId = 'duelist' | 'bulwark' | 'lantern';
export type GearSlot = 'weapon' | 'armor' | 'relic';
export type Rarity = 'common' | 'fine' | 'rare' | 'astral';

/** Visual key the 3D hero renderer uses to build the item's model. */
export type WeaponModel = 'sabre' | 'warhammer' | 'twin-knives' | 'staff' | 'glaive';
export type ArmorModel = 'robe' | 'plate' | 'leathers' | 'mantle';
export type RelicModel = 'lantern' | 'orb' | 'astrolabe' | 'tome';

export interface Item {
  id: string;
  name: string;
  slot: GearSlot;
  rarity: Rarity;
  /** One line of what it does. */
  description: string;
  /** In-world flavor text. */
  flavor: string;
  /** Added to weapon attacks. */
  attack?: number;
  /** Reduces incoming damage. */
  defense?: number;
  /** Added to spell damage. */
  spell?: number;
  /** Bonus max HP / max Aether. */
  hp?: number;
  mp?: number;
  /** Visual model key (weapon/armor/relic family). */
  model: WeaponModel | ArmorModel | RelicModel;
  /** Primary material tint (hex). */
  tint: string;
  /** Shop price; 0 means not sold. */
  price: number;
}

export interface Loadout {
  id: LoadoutId;
  name: string;
  summary: string;
  /** Starting item ids (one per slot). */
  items: Record<GearSlot, string>;
  potions: number;
  ethers: number;
}

export interface Appearance {
  /** Skin tone hex. */
  skin: string;
  hair: 'shorn' | 'braid' | 'mane' | 'hood';
  hairColor: string;
  /** Eye / rune glow hex. */
  glow: string;
  /** Cloak / cloth hex. */
  cloak: string;
  build: 'slight' | 'balanced' | 'broad';
  mark: 'none' | 'circuit' | 'ember' | 'star';
}

export type Intent = 'strike' | 'charge' | 'heavy' | 'hex' | 'mend';

export interface Quest {
  id: string;
  title: string;
  giver: string;
  brief: string;
  /** Monster to defeat to complete the quest. */
  monsterId: string;
  rewardGold: number;
  rewardItemId?: string;
}

export interface Hero {
  /** Save schema version; missing on v1 saves. */
  version?: number;
  name: string;
  /** Origin id (kept as `classId` so v1 saves load unchanged). */
  classId: HeroClass['id'];
  loadout: LoadoutId;
  appearance: Appearance;
  /** Equipped item ids by slot. */
  equipment: Record<GearSlot, string>;
  /** Owned item ids (includes equipped ones). */
  inventory: string[];
  /** Completed chapter quest ids. */
  questsDone: string[];
  level: number;
  xp: number;
  gold: number;
  hp: number;
  mp: number;
  potions: number;
  ethers: number;
  /** Per-technology mastery XP, like DevQuest tracks. */
  techXp: Partial<Record<TechSlug, number>>;
  /** Challenge ids answered correctly at least once. */
  mastered: string[];
  defeated: Record<string, number>;
  achievements: string[];
  stats: {
    battlesWon: number;
    battlesLost: number;
    correct: number;
    wrong: number;
    bestCombo: number;
  };
  createdAt: number;
}

export interface BattleLogEntry {
  id: number;
  who: 'hero' | 'monster' | 'system';
  text: string;
}

export type BattlePhase =
  | 'choose' // pick a skill / item
  | 'challenge' // answering the current challenge
  | 'resolve' // showing the result of the answer, waiting for continue
  | 'victory'
  | 'defeat'
  | 'fled';

export interface BattleState {
  monsterId: string;
  monsterHp: number;
  heroHp: number;
  heroMp: number;
  phase: BattlePhase;
  /** What the monster will do after the hero's next action. Visible to the player. */
  intent: Intent;
  /** Hero is braced this turn (set by `guard`, consumed by the monster's action). */
  guarding: boolean;
  /** Last monster action, for animation: what it did and to what effect. */
  lastEnemyAction: null | {
    intent: Intent;
    damage: number;
    drained: number;
    healed: number;
    guarded: boolean;
    turn: number;
  };
  combo: number;
  turn: number;
  activeSkill: Skill['id'] | null;
  challenge: Challenge | null;
  /** Ids already used this battle so they don't repeat. */
  usedChallengeIds: string[];
  lastResult: null | {
    correct: boolean;
    damageDealt: number;
    damageTaken: number;
    critical: boolean;
    /** Wrong answer on a weapon attack still lands a weak hit. */
    glancing: boolean;
    explanation: string;
    /** Correct answer rendered as text, for the reveal. */
    solution: string;
  };
  log: BattleLogEntry[];
  rewards: null | {
    xp: number;
    gold: number;
    leveledUp: boolean;
    newAchievements: string[];
    /** Item ids dropped (already added to inventory). */
    loot: string[];
    /** Quest completed by this victory, if any. */
    questId: string | null;
    questGold: number;
  };
}
