import {
  ACHIEVEMENTS,
  CHALLENGES,
  ETHER_RESTORE,
  POTION_HEAL,
  getHeroClass,
  getMonster,
  getSkill,
} from './data';
import type {
  BattleLogEntry,
  BattleState,
  Challenge,
  ChallengeAnswer,
  Hero,
  HeroClass,
  Monster,
  Skill,
  TechSlug,
} from './types';

/* ---------------------------------------------------------------- *
 * Progression
 * ---------------------------------------------------------------- */

export const xpToNext = (level: number) => 100 + (level - 1) * 60;

export const maxHp = (hero: Pick<Hero, 'classId' | 'level'>) =>
  getHeroClass(hero.classId).baseHp + (hero.level - 1) * 12;

export const maxMp = (hero: Pick<Hero, 'classId' | 'level'>) =>
  getHeroClass(hero.classId).baseMp + (hero.level - 1) * 6;

/** Technology mastery level (DevQuest-style): 60 XP per level. */
export const techLevel = (xp: number) => 1 + Math.floor(xp / 60);

export const levelTitle = (level: number) => {
  if (level >= 10) return 'Staff Sorcerer';
  if (level >= 8) return 'Senior Spellwright';
  if (level >= 6) return 'Full-Stack Paladin';
  if (level >= 4) return 'Code Ranger';
  if (level >= 2) return 'Junior Adventurer';
  return 'Code Apprentice';
};

export function createHero(name: string, classId: HeroClass['id']): Hero {
  const base = { classId, level: 1 };
  return {
    name: name.trim() || 'Nameless Dev',
    classId,
    level: 1,
    xp: 0,
    gold: 50,
    hp: maxHp(base),
    mp: maxMp(base),
    potions: 2,
    ethers: 1,
    techXp: {},
    mastered: [],
    defeated: {},
    achievements: [],
    stats: { battlesWon: 0, battlesLost: 0, correct: 0, wrong: 0, bestCombo: 0 },
    createdAt: Date.now(),
  };
}

/* ---------------------------------------------------------------- *
 * Challenges & grading
 * ---------------------------------------------------------------- */

const shuffle = <T,>(arr: T[]) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/** Pick a challenge of `kind` for a monster, preferring its techs and unused ones. */
export function pickChallenge(
  monster: Monster,
  kind: Challenge['kind'],
  used: string[],
): Challenge {
  const ofKind = CHALLENGES.filter((c) => c.kind === kind);
  const tiers = [
    ofKind.filter((c) => monster.techs.includes(c.tech) && !used.includes(c.id)),
    ofKind.filter((c) => !used.includes(c.id)),
    ofKind,
  ];
  const pool = tiers.find((t) => t.length > 0) ?? CHALLENGES;
  return shuffle(pool)[0];
}

/** Lines of a Parsons challenge in a scrambled order (indexes into `lines`). */
export const scrambledOrder = (c: { lines: string[] }) => {
  const idx = c.lines.map((_, i) => i);
  let s = shuffle(idx);
  // Avoid presenting the already-solved order.
  for (let tries = 0; tries < 5 && s.every((v, i) => v === i); tries++) s = shuffle(idx);
  return s;
};

const norm = (s: string) => s.trim().replace(/\s+/g, ' ');

export function gradeChallenge(c: Challenge, a: ChallengeAnswer): boolean {
  if (c.kind !== a.kind) return false;
  switch (c.kind) {
    case 'choice':
      return (a as { index: number }).index === c.answer;
    case 'fill': {
      const values = (a as { values: string[] }).values;
      return c.blanks.every((b, i) =>
        b.accepted.some((acc) => norm(acc) === norm(values[i] ?? '')),
      );
    }
    case 'parsons': {
      const order = (a as { order: number[] }).order;
      // Compare by line text so duplicate lines are interchangeable.
      const got = order.map((i) => c.lines[i]);
      return c.validOrders.some(
        (vo) => vo.length === got.length && vo.every((li, k) => c.lines[li] === got[k]),
      );
    }
    case 'trace': {
      const values = (a as { values: string[] }).values;
      return c.checkpoints.every((cp, i) =>
        cp.accepted.some((acc) => norm(acc) === norm(values[i] ?? '')),
      );
    }
  }
}

export function solutionText(c: Challenge): string {
  switch (c.kind) {
    case 'choice':
      return c.options[c.answer];
    case 'fill':
      return c.blanks.map((b, i) => `Blank ${i + 1}: ${b.accepted[0]}`).join('\n');
    case 'parsons':
      return c.validOrders[0].map((i) => c.lines[i]).join('\n');
    case 'trace':
      return c.checkpoints.map((cp) => `${cp.label}: ${cp.expected}`).join('\n');
  }
}

/* ---------------------------------------------------------------- *
 * Battle
 * ---------------------------------------------------------------- */

let logId = 0;
const log = (who: BattleLogEntry['who'], text: string): BattleLogEntry => ({
  id: ++logId,
  who,
  text,
});

const vary = (n: number) => Math.round(n * (0.9 + Math.random() * 0.2));

export function startBattle(hero: Hero, monsterId: string): BattleState {
  const m = getMonster(monsterId);
  if (!m) throw new Error(`Unknown monster: ${monsterId}`);
  return {
    monsterId,
    monsterHp: m.maxHp,
    heroHp: hero.hp,
    heroMp: hero.mp,
    phase: 'choose',
    combo: 0,
    turn: 1,
    activeSkill: null,
    challenge: null,
    usedChallengeIds: [],
    lastResult: null,
    log: [log('system', `A wild ${m.name} appears! "${m.title}"`)],
    rewards: null,
  };
}

export function canUseSkill(b: BattleState, skillId: Skill['id']) {
  return b.phase === 'choose' && b.heroMp >= getSkill(skillId).mpCost;
}

export function chooseSkill(b: BattleState, skillId: Skill['id']): BattleState {
  if (!canUseSkill(b, skillId)) return b;
  const m = getMonster(b.monsterId)!;
  const skill = getSkill(skillId);
  const challenge = pickChallenge(m, skill.kind, b.usedChallengeIds);
  return {
    ...b,
    phase: 'challenge',
    activeSkill: skillId,
    heroMp: b.heroMp - skill.mpCost,
    challenge,
    usedChallengeIds: [...b.usedChallengeIds, challenge.id],
    log: [...b.log, log('hero', `You cast ${skill.name}! (${challenge.tech})`)],
  };
}

function monsterStrike(m: Monster, factor: number) {
  return vary(m.attack * factor);
}

export function submitAnswer(
  hero: Hero,
  b: BattleState,
  answer: ChallengeAnswer,
): BattleState {
  if (b.phase !== 'challenge' || !b.challenge || !b.activeSkill) return b;
  const m = getMonster(b.monsterId)!;
  const skill = getSkill(b.activeSkill);
  const cls = getHeroClass(hero.classId);
  const c = b.challenge;
  const correct = gradeChallenge(c, answer);
  const entries: BattleLogEntry[] = [];

  let damageDealt = 0;
  let critical = false;
  let combo = b.combo;
  if (correct) {
    combo += 1;
    const affinity = cls.affinity.includes(c.tech as TechSlug) ? 1.25 : 1;
    const comboBonus = 1 + Math.min(combo - 1, 5) * 0.1;
    critical = skill.id === 'trace-sight' || Math.random() < 0.15;
    const base = cls.power + hero.level * 2;
    damageDealt = vary(base * skill.multiplier * affinity * comboBonus * (critical ? 1.5 : 1));
    entries.push(
      log(
        'hero',
        `${critical ? 'CRITICAL! ' : ''}${skill.name} hits ${m.name} for ${damageDealt} damage${
          combo > 1 ? ` (${combo}x combo)` : ''
        }.`,
      ),
    );
  } else {
    combo = 0;
    entries.push(log('hero', `Compile error! ${skill.name} fizzles.`));
  }

  const monsterHp = Math.max(0, b.monsterHp - damageDealt);
  let damageTaken = 0;
  if (monsterHp > 0) {
    damageTaken = monsterStrike(m, correct ? 0.6 : 1.3);
    entries.push(log('monster', `${m.name} strikes back for ${damageTaken} damage.`));
  } else {
    entries.push(log('system', `${m.name} has been defeated!`));
  }
  const heroHp = Math.max(0, b.heroHp - damageTaken);
  if (heroHp === 0) entries.push(log('system', 'You have fallen. Stack overflow...'));

  return {
    ...b,
    phase: 'resolve',
    combo,
    monsterHp,
    heroHp,
    lastResult: {
      correct,
      damageDealt,
      damageTaken,
      critical,
      explanation: c.explanation,
      solution: solutionText(c),
    },
    log: [...b.log, ...entries],
  };
}

/** After viewing a result: next turn, or end the battle. */
export function continueBattle(b: BattleState): BattleState {
  if (b.phase !== 'resolve') return b;
  if (b.monsterHp <= 0) return { ...b, phase: 'victory' };
  if (b.heroHp <= 0) return { ...b, phase: 'defeat' };
  return { ...b, phase: 'choose', turn: b.turn + 1, challenge: null, activeSkill: null };
}

export function usePotionInBattle(hero: Hero, b: BattleState): BattleState {
  if (b.phase !== 'choose' || hero.potions <= 0) return b;
  const m = getMonster(b.monsterId)!;
  const healed = Math.min(POTION_HEAL, maxHp(hero) - b.heroHp);
  const dmg = monsterStrike(m, 1);
  const heroHp = Math.max(0, b.heroHp + healed - dmg);
  return {
    ...b,
    heroHp,
    phase: heroHp === 0 ? 'defeat' : 'choose',
    turn: b.turn + 1,
    log: [
      ...b.log,
      log('hero', `You drink a Debug Potion and restore ${healed} HP.`),
      log('monster', `${m.name} attacks for ${dmg} damage.`),
    ],
  };
}

export function useEtherInBattle(hero: Hero, b: BattleState): BattleState {
  if (b.phase !== 'choose' || hero.ethers <= 0) return b;
  const m = getMonster(b.monsterId)!;
  const restored = Math.min(ETHER_RESTORE, maxMp(hero) - b.heroMp);
  const dmg = monsterStrike(m, 1);
  const heroHp = Math.max(0, b.heroHp - dmg);
  return {
    ...b,
    heroHp,
    heroMp: b.heroMp + restored,
    phase: heroHp === 0 ? 'defeat' : 'choose',
    turn: b.turn + 1,
    log: [
      ...b.log,
      log('hero', `You drink a Coffee Ether and restore ${restored} MP.`),
      log('monster', `${m.name} attacks for ${dmg} damage.`),
    ],
  };
}

export function fleeBattle(b: BattleState): BattleState {
  if (b.phase !== 'choose') return b;
  const m = getMonster(b.monsterId)!;
  if (Math.random() < 0.6 && !m.isBoss) {
    return { ...b, phase: 'fled', log: [...b.log, log('system', 'You Ctrl+C out of the fight.')] };
  }
  const dmg = monsterStrike(m, 1);
  const heroHp = Math.max(0, b.heroHp - dmg);
  return {
    ...b,
    heroHp,
    phase: heroHp === 0 ? 'defeat' : 'choose',
    turn: b.turn + 1,
    log: [
      ...b.log,
      log('system', m.isBoss ? 'There is no escape from the Monolith!' : 'Escape failed!'),
      log('monster', `${m.name} attacks for ${dmg} damage.`),
    ],
  };
}

/* ---------------------------------------------------------------- *
 * Applying battle outcomes to the hero
 * ---------------------------------------------------------------- */

function checkAchievements(hero: Hero, b: BattleState, won: boolean): string[] {
  const has = new Set(hero.achievements);
  const out: string[] = [];
  const add = (id: string) => {
    if (!has.has(id) && ACHIEVEMENTS.some((a) => a.id === id)) {
      has.add(id);
      out.push(id);
    }
  };
  const techCount = Object.values(hero.techXp).filter((v) => (v ?? 0) > 0).length;
  if (won) add('first-quest');
  if (won && b.monsterId === 'segfault-wraith') add('bug-hunter');
  if (won && b.monsterId === 'legacy-monolith') add('boss-slayer');
  if (techCount >= 5) add('polyglot-5');
  if (techCount >= 10) add('polyglot-10');
  if (hero.stats.bestCombo >= 3) add('flow-state');
  if (hero.level >= 5) add('level-5');
  return out;
}

/**
 * Record one answered challenge on the hero (mastery XP, stats).
 * Called right after `submitAnswer` resolves.
 */
export function recordAnswer(hero: Hero, b: BattleState): Hero {
  if (!b.lastResult || !b.challenge) return hero;
  const c = b.challenge;
  const correct = b.lastResult.correct;
  const achievements = [...hero.achievements];
  if (correct && b.activeSkill === 'parsons-combo' && !achievements.includes('parsons-master'))
    achievements.push('parsons-master');
  if (correct && b.activeSkill === 'trace-sight' && !achievements.includes('tracer'))
    achievements.push('tracer');
  return {
    ...hero,
    techXp: correct
      ? { ...hero.techXp, [c.tech]: (hero.techXp[c.tech] ?? 0) + c.xp }
      : hero.techXp,
    mastered: correct && !hero.mastered.includes(c.id) ? [...hero.mastered, c.id] : hero.mastered,
    achievements,
    stats: {
      ...hero.stats,
      correct: hero.stats.correct + (correct ? 1 : 0),
      wrong: hero.stats.wrong + (correct ? 0 : 1),
      bestCombo: Math.max(hero.stats.bestCombo, b.combo),
    },
  };
}

/** Apply the end of a battle (victory/defeat/fled). Returns updated hero and battle w/ rewards. */
export function finishBattle(hero: Hero, b: BattleState): { hero: Hero; battle: BattleState } {
  const m = getMonster(b.monsterId)!;
  if (b.phase === 'victory') {
    let h: Hero = {
      ...hero,
      hp: b.heroHp,
      mp: b.heroMp,
      xp: hero.xp + m.xpReward,
      gold: hero.gold + m.goldReward,
      defeated: { ...hero.defeated, [m.id]: (hero.defeated[m.id] ?? 0) + 1 },
      stats: { ...hero.stats, battlesWon: hero.stats.battlesWon + 1 },
    };
    let leveledUp = false;
    while (h.xp >= xpToNext(h.level)) {
      h = { ...h, xp: h.xp - xpToNext(h.level), level: h.level + 1 };
      leveledUp = true;
    }
    if (leveledUp) h = { ...h, hp: maxHp(h), mp: maxMp(h) };
    const noMistakes = !b.log.some((e) => e.text.startsWith('Compile error'));
    const newAch = checkAchievements(h, b, true);
    if (noMistakes && !h.achievements.includes('flawless') && !newAch.includes('flawless'))
      newAch.push('flawless');
    h = { ...h, achievements: [...h.achievements, ...newAch] };
    return {
      hero: h,
      battle: {
        ...b,
        rewards: { xp: m.xpReward, gold: m.goldReward, leveledUp, newAchievements: newAch },
      },
    };
  }
  if (b.phase === 'defeat') {
    // Respawn at the inn with half HP, lose some gold.
    const h: Hero = {
      ...hero,
      hp: Math.ceil(maxHp(hero) / 2),
      mp: b.heroMp,
      gold: Math.floor(hero.gold * 0.8),
      stats: { ...hero.stats, battlesLost: hero.stats.battlesLost + 1 },
    };
    return { hero: h, battle: b };
  }
  // fled
  return { hero: { ...hero, hp: b.heroHp, mp: b.heroMp }, battle: b };
}

export const isZoneUnlocked = (hero: Hero, minLevel: number) => hero.level >= minLevel;
