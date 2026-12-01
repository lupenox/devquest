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
}

export interface Skill {
  id: 'strike' | 'fill-blade' | 'parsons-combo' | 'trace-sight';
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

export interface Hero {
  name: string;
  classId: HeroClass['id'];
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
  };
}
