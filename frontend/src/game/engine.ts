import {
  ACHIEVEMENTS,
  CHALLENGES,
  DEFAULT_APPEARANCE,
  DEFAULT_LOADOUT,
  ETHER_RESTORE,
  INTENT_LABELS,
  POTION_HEAL,
  QUESTS,
  getHeroClass,
  getItem,
  getLoadout,
  getMonster,
  getSkill,
} from './data';
import type {
  Appearance,
  BattleLogEntry,
  BattleState,
  Challenge,
  ChallengeAnswer,
  GearSlot,
  Hero,
  HeroClass,
  Intent,
  Item,
  LoadoutId,
  Monster,
  Quest,
  Skill,
  TechSlug,
} from './types';

export const SAVE_VERSION = 2;

/* ---------------------------------------------------------------- *
 * Progression
 * ---------------------------------------------------------------- */

export const xpToNext = (level: number) => 100 + (level - 1) * 60;

type StatHero = Pick<Hero, 'classId' | 'level'> & { equipment?: Hero['equipment'] };

/** Equipped items, skipping unknown ids. */
export const equippedItems = (hero: { equipment?: Hero['equipment'] }): Item[] =>
  hero.equipment
    ? (['weapon', 'armor', 'relic'] as GearSlot[])
        .map((s) => getItem(hero.equipment![s]))
        .filter((i): i is Item => !!i)
    : [];

const gearSum = (hero: StatHero, key: 'attack' | 'defense' | 'spell' | 'hp' | 'mp') =>
  equippedItems(hero).reduce((n, i) => n + (i[key] ?? 0), 0);

export const maxHp = (hero: StatHero) =>
  getHeroClass(hero.classId).baseHp + (hero.level - 1) * 12 + gearSum(hero, 'hp');

export const maxMp = (hero: StatHero) =>
  getHeroClass(hero.classId).baseMp + (hero.level - 1) * 6 + gearSum(hero, 'mp');

/** Combat stats shown on the character sheet and used in battle. */
export function heroStats(hero: StatHero) {
  const cls = getHeroClass(hero.classId);
  return {
    maxHp: maxHp(hero),
    maxMp: maxMp(hero),
    attack: cls.power + hero.level * 2 + gearSum(hero, 'attack'),
    spell: cls.power + hero.level * 2 + cls.spellPower + gearSum(hero, 'spell'),
    defense: gearSum(hero, 'defense'),
    crit: cls.critChance,
    guard: cls.guardReduction,
  };
}

/** Fraction of damage that gets through armor. */
const armorFactor = (defense: number) => 1 - defense / (defense + 30);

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

export function createHero(
  name: string,
  classId: HeroClass['id'],
  loadoutId: LoadoutId = DEFAULT_LOADOUT[classId],
  appearance: Appearance = DEFAULT_APPEARANCE[classId],
): Hero {
  const kit = getLoadout(loadoutId);
  const equipment = { ...kit.items };
  const base = { classId, level: 1, equipment };
  return {
    version: SAVE_VERSION,
    name: name.trim() || 'Nameless Wanderer',
    classId,
    loadout: kit.id,
    appearance: { ...appearance },
    equipment,
    inventory: Object.values(equipment),
    questsDone: [],
    level: 1,
    xp: 0,
    gold: 50,
    hp: maxHp(base),
    mp: maxMp(base),
    potions: kit.potions,
    ethers: kit.ethers,
    techXp: {},
    mastered: [],
    defeated: {},
    achievements: [],
    stats: { battlesWon: 0, battlesLost: 0, correct: 0, wrong: 0, bestCombo: 0 },
    createdAt: Date.now(),
  };
}

/**
 * Bring any saved hero (including v1 saves from before equipment existed)
 * up to the current schema without losing progress.
 */
export function normalizeHero(raw: Partial<Hero> & { classId: HeroClass['id'] }): Hero {
  const classId = getHeroClassSafe(raw.classId);
  const loadout = raw.loadout ?? DEFAULT_LOADOUT[classId];
  const kit = getLoadout(loadout);
  const equipment = { ...kit.items, ...(raw.equipment ?? {}) };
  for (const slot of Object.keys(equipment) as GearSlot[]) {
    if (!getItem(equipment[slot])) equipment[slot] = kit.items[slot];
  }
  const inventory = Array.from(
    new Set([...(raw.inventory ?? []), ...Object.values(equipment)].filter((id) => getItem(id))),
  );
  const defeated = raw.defeated ?? {};
  // v1 saves: credit quests whose target was already beaten.
  const questsDone =
    raw.questsDone ?? QUESTS.filter((q) => (defeated[q.monsterId] ?? 0) > 0).map((q) => q.id);
  const fresh = createHero(raw.name ?? '', classId, kit.id, {
    ...DEFAULT_APPEARANCE[classId],
    ...(raw.appearance ?? {}),
  });
  const hero: Hero = {
    ...fresh,
    ...raw,
    version: SAVE_VERSION,
    classId,
    loadout: kit.id,
    appearance: { ...DEFAULT_APPEARANCE[classId], ...(raw.appearance ?? {}) },
    equipment,
    inventory,
    questsDone,
    defeated,
    techXp: raw.techXp ?? {},
    mastered: raw.mastered ?? [],
    achievements: raw.achievements ?? [],
    stats: { ...fresh.stats, ...(raw.stats ?? {}) },
  };
  hero.hp = Math.min(Math.max(0, hero.hp ?? maxHp(hero)), maxHp(hero));
  hero.mp = Math.min(Math.max(0, hero.mp ?? maxMp(hero)), maxMp(hero));
  return hero;
}

function getHeroClassSafe(id: string): HeroClass['id'] {
  return id === 'kernel-knight' || id === 'script-rogue' ? id : 'pythonmancer';
}

/* ---------------------------------------------------------------- *
 * Quests & equipment
 * ---------------------------------------------------------------- */

/** The next chapter quest the hero should take (null when the chapter is done). */
export const activeQuest = (hero: Hero): Quest | null =>
  QUESTS.find((q) => !hero.questsDone.includes(q.id)) ?? null;

/** Number of astrolabe rings restored (one per completed quest). */
export const ringsRestored = (hero: Hero) => hero.questsDone.length;

export function equipItem(hero: Hero, itemId: string): Hero {
  const item = getItem(itemId);
  if (!item || !hero.inventory.includes(itemId)) return hero;
  const h = { ...hero, equipment: { ...hero.equipment, [item.slot]: itemId } };
  return { ...h, hp: Math.min(h.hp, maxHp(h)), mp: Math.min(h.mp, maxMp(h)) };
}

export function buyItem(hero: Hero, itemId: string): Hero | null {
  const item = getItem(itemId);
  if (!item || item.price <= 0 || hero.gold < item.price || hero.inventory.includes(itemId))
    return null;
  return { ...hero, gold: hero.gold - item.price, inventory: [...hero.inventory, itemId] };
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

/** Pick the monster's next telegraphed intent. A charge is always followed by a heavy blow. */
export function rollIntent(m: Monster, prev: Intent | null, monsterHp: number): Intent {
  if (prev === 'charge') return 'heavy';
  const weights = { ...m.intents };
  // Only mend when actually hurt, and never twice in a row.
  if (monsterHp >= m.maxHp * 0.7 || prev === 'mend') delete weights.mend;
  if (prev === 'heavy') delete weights.charge;
  const entries = Object.entries(weights).filter(([, w]) => (w ?? 0) > 0) as [Intent, number][];
  if (entries.length === 0) return 'strike';
  const total = entries.reduce((n, [, w]) => n + w, 0);
  let r = Math.random() * total;
  for (const [intent, w] of entries) {
    r -= w;
    if (r <= 0) return intent;
  }
  return entries[0][0];
}

/** Text describing what the monster is visibly preparing. */
export function intentTell(m: Monster, intent: Intent): string {
  const custom = m.tells?.[intent];
  if (custom) return custom;
  switch (intent) {
    case 'strike':
      return `${m.name} circles, looking for an opening.`;
    case 'charge':
      return `${m.name} draws in, its core glowing ember-hot. Something heavy is coming.`;
    case 'heavy':
      return `${m.name} rears back at full height. Brace yourself.`;
    case 'hex':
      return `Cyan sigils crawl across ${m.name}. It reaches for your Aether.`;
    case 'mend':
      return `${m.name} folds inward, stitching its broken lines back together.`;
  }
}

export function startBattle(hero: Hero, monsterId: string): BattleState {
  const m = getMonster(monsterId);
  if (!m) throw new Error(`Unknown monster: ${monsterId}`);
  const intent = rollIntent(m, null, m.maxHp);
  return {
    monsterId,
    monsterHp: m.maxHp,
    heroHp: hero.hp,
    heroMp: hero.mp,
    phase: 'choose',
    intent,
    guarding: false,
    lastEnemyAction: null,
    combo: 0,
    turn: 1,
    activeSkill: null,
    challenge: null,
    usedChallengeIds: [],
    lastResult: null,
    log: [
      log('system', `${m.name} emerges. "${m.title}"`),
      log('monster', intentTell(m, intent)),
    ],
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
    log: [
      ...b.log,
      log(
        'hero',
        skill.type === 'spell'
          ? `You shape ${skill.name} (${skill.mpCost} Aether). The spell needs ${challenge.tech}.`
          : `You raise your weapon. ${challenge.tech} concept check.`,
      ),
    ],
  };
}

/**
 * The monster carries out its telegraphed intent, then telegraphs the next one.
 * Returns the updated battle (phase untouched unless the hero falls).
 */
function monsterActs(hero: Hero, b: BattleState, guarding: boolean): BattleState {
  const m = getMonster(b.monsterId)!;
  const stats = heroStats(hero);
  const entries: BattleLogEntry[] = [];
  let heroHp = b.heroHp;
  let heroMp = b.heroMp;
  let monsterHp = b.monsterHp;
  let damage = 0;
  let drained = 0;
  let healed = 0;
  const guardCut = guarding ? stats.guard : 0;
  const hit = (factor: number) =>
    Math.max(1, Math.round(vary(m.attack * factor) * armorFactor(stats.defense) * (1 - guardCut)));

  switch (b.intent) {
    case 'strike':
      damage = hit(1);
      entries.push(log('monster', `${m.name} strikes for ${damage}${guarding ? ' (guarded)' : ''}.`));
      break;
    case 'charge':
      entries.push(log('monster', `${m.name} gathers its strength.`));
      break;
    case 'heavy':
      damage = hit(2.3);
      entries.push(
        log(
          'monster',
          guarding
            ? `${m.name} brings down a heavy blow. Your guard holds: ${damage} damage.`
            : `${m.name} lands a crushing blow for ${damage}!`,
        ),
      );
      break;
    case 'hex':
      damage = hit(0.6);
      drained = Math.min(heroMp, guarding ? 5 : 12);
      heroMp -= drained;
      entries.push(log('monster', `${m.name} hexes you for ${damage} and drains ${drained} Aether.`));
      break;
    case 'mend':
      healed = Math.min(m.maxHp - monsterHp, Math.round(m.maxHp * 0.12));
      monsterHp += healed;
      entries.push(log('monster', `${m.name} mends ${healed} HP.`));
      break;
  }
  heroHp = Math.max(0, heroHp - damage);
  const next = rollIntent(m, b.intent, monsterHp);
  if (heroHp > 0) entries.push(log('monster', intentTell(m, next)));
  else entries.push(log('system', 'You fall. The observatory lights dim.'));
  return {
    ...b,
    heroHp,
    heroMp,
    monsterHp,
    intent: next,
    guarding: false,
    lastEnemyAction: { intent: b.intent, damage, drained, healed, guarded: guarding, turn: b.turn },
    log: [...b.log, ...entries],
  };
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
  const stats = heroStats(hero);
  const c = b.challenge;
  const correct = gradeChallenge(c, answer);
  const entries: BattleLogEntry[] = [];

  let damageDealt = 0;
  let critical = false;
  let glancing = false;
  let combo = b.combo;
  const power = skill.type === 'spell' ? stats.spell : stats.attack;
  if (correct) {
    combo += 1;
    const affinity = cls.affinity.includes(c.tech as TechSlug) ? 1.25 : 1;
    const comboBonus = 1 + Math.min(combo - 1, 5) * 0.1;
    critical = skill.id === 'trace-sight' || Math.random() < stats.crit;
    damageDealt = vary(power * skill.multiplier * affinity * comboBonus * (critical ? 1.5 : 1));
    entries.push(
      log(
        'hero',
        `${critical ? 'Critical! ' : ''}${skill.name} hits ${m.name} for ${damageDealt}${
          combo > 1 ? ` (${combo}x combo)` : ''
        }.`,
      ),
    );
  } else if (skill.type === 'attack') {
    combo = 0;
    glancing = true;
    damageDealt = Math.max(1, vary(power * 0.4));
    entries.push(log('hero', `Your answer was off. The blow only grazes for ${damageDealt}.`));
  } else {
    combo = 0;
    entries.push(log('hero', `The spell will not compile. ${skill.name} fizzles.`));
  }

  const monsterHp = Math.max(0, b.monsterHp - damageDealt);
  let next: BattleState = { ...b, combo, monsterHp, log: [...b.log, ...entries] };
  let damageTaken = 0;
  if (monsterHp > 0) {
    next = monsterActs(hero, next, false);
    damageTaken = b.heroHp - next.heroHp;
  } else {
    next = { ...next, lastEnemyAction: null, log: [...next.log, log('system', `${m.name} breaks apart.`)] };
  }

  return {
    ...next,
    phase: 'resolve',
    lastResult: {
      correct,
      damageDealt,
      damageTaken,
      critical,
      glancing,
      explanation: c.explanation,
      solution: solutionText(c),
    },
  };
}

/** After viewing a result: next turn, or end the battle. */
export function continueBattle(b: BattleState): BattleState {
  if (b.phase !== 'resolve') return b;
  if (b.monsterHp <= 0) return { ...b, phase: 'victory' };
  if (b.heroHp <= 0) return { ...b, phase: 'defeat' };
  return { ...b, phase: 'choose', turn: b.turn + 1, challenge: null, activeSkill: null };
}

const afterInstant = (b: BattleState): BattleState => ({
  ...b,
  phase: b.heroHp === 0 ? 'defeat' : 'choose',
  turn: b.turn + 1,
});

/** Brace: cut the incoming blow by the origin's guard value and recover a little Aether. */
export function guard(hero: Hero, b: BattleState): BattleState {
  if (b.phase !== 'choose') return b;
  const regain = Math.min(8, maxMp(hero) - b.heroMp);
  const braced: BattleState = {
    ...b,
    heroMp: b.heroMp + regain,
    guarding: true,
    combo: b.combo,
    log: [...b.log, log('hero', `You plant your feet and guard${regain > 0 ? `, steadying ${regain} Aether` : ''}.`)],
  };
  return afterInstant(monsterActs(hero, braced, true));
}

export function usePotionInBattle(hero: Hero, b: BattleState): BattleState {
  if (b.phase !== 'choose' || hero.potions <= 0) return b;
  const healed = Math.min(POTION_HEAL, maxHp(hero) - b.heroHp);
  const drank: BattleState = {
    ...b,
    heroHp: b.heroHp + healed,
    log: [...b.log, log('hero', `You drink an Emberdraught and restore ${healed} HP.`)],
  };
  return afterInstant(monsterActs(hero, drank, false));
}

export function useEtherInBattle(hero: Hero, b: BattleState): BattleState {
  if (b.phase !== 'choose' || hero.ethers <= 0) return b;
  const restored = Math.min(ETHER_RESTORE, maxMp(hero) - b.heroMp);
  const drank: BattleState = {
    ...b,
    heroMp: b.heroMp + restored,
    log: [...b.log, log('hero', `You drink a Starwater vial and restore ${restored} Aether.`)],
  };
  return afterInstant(monsterActs(hero, drank, false));
}

export function fleeBattle(hero: Hero, b: BattleState): BattleState {
  if (b.phase !== 'choose') return b;
  const m = getMonster(b.monsterId)!;
  if (Math.random() < 0.6 && !m.isBoss) {
    return { ...b, phase: 'fled', log: [...b.log, log('system', 'You slip away into the dark.')] };
  }
  const failed: BattleState = {
    ...b,
    log: [...b.log, log('system', m.isBoss ? 'The Monolith seals the way out.' : 'It cuts off your escape!')],
  };
  return afterInstant(monsterActs(hero, failed, false));
}

/** Label + hint for the UI. */
export const intentInfo = (intent: Intent) => INTENT_LABELS[intent];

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

    // Loot: first kill always drops the first table entry.
    const firstKill = (hero.defeated[m.id] ?? 0) === 0;
    const loot: string[] = [];
    m.loot.forEach((entry, i) => {
      const drops = (firstKill && i === 0) || Math.random() < entry.chance;
      if (drops && !h.inventory.includes(entry.itemId) && !loot.includes(entry.itemId))
        loot.push(entry.itemId);
    });

    // Quest: completing the active quest's target finishes it.
    const quest = activeQuest(hero);
    let questId: string | null = null;
    let questGold = 0;
    if (quest && quest.monsterId === m.id) {
      questId = quest.id;
      questGold = quest.rewardGold;
      if (quest.rewardItemId && !h.inventory.includes(quest.rewardItemId) && !loot.includes(quest.rewardItemId))
        loot.push(quest.rewardItemId);
      h = { ...h, questsDone: [...h.questsDone, quest.id], gold: h.gold + questGold };
    }
    h = { ...h, inventory: [...h.inventory, ...loot] };

    const noMistakes = !b.log.some(
      (e) => e.text.startsWith('Your answer was off') || e.text.startsWith('The spell will not compile'),
    );
    const newAch = checkAchievements(h, b, true);
    if (noMistakes && !h.achievements.includes('flawless') && !newAch.includes('flawless'))
      newAch.push('flawless');
    h = { ...h, achievements: [...h.achievements, ...newAch] };
    return {
      hero: h,
      battle: {
        ...b,
        rewards: {
          xp: m.xpReward,
          gold: m.goldReward,
          leveledUp,
          newAchievements: newAch,
          loot,
          questId,
          questGold,
        },
      },
    };
  }
  if (b.phase === 'defeat') {
    // Carried back to Cinderwake at half HP; the healers take a tithe of gold.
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
