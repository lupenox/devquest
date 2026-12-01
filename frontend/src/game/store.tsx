import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { ETHER_COST, POTION_COST } from './data';
import * as E from './engine';
import type { BattleState, ChallengeAnswer, Hero, HeroClass, Skill } from './types';

const SAVE_KEY = 'xenocode-save-v1';
const INN_COST = 10;

function loadHero(): Hero | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    return raw ? (JSON.parse(raw) as Hero) : null;
  } catch {
    return null;
  }
}

export interface GameApi {
  hero: Hero | null;
  battle: BattleState | null;
  /** Derived stats for the current hero (0 when no hero). */
  maxHp: number;
  maxMp: number;
  xpToNext: number;
  innCost: number;

  createHero: (name: string, classId: HeroClass['id']) => void;
  resetSave: () => void;

  startBattle: (monsterId: string) => void;
  chooseSkill: (skillId: Skill['id']) => void;
  submitAnswer: (answer: ChallengeAnswer) => void;
  /** Advance from the result screen to the next turn (or to victory/defeat). */
  continueBattle: () => void;
  usePotion: () => void;
  useEther: () => void;
  flee: () => void;
  /** Leave a finished battle (victory/defeat/fled) and return to the map. */
  leaveBattle: () => void;

  /** Shop & inn. Return false when the hero can't afford it. */
  buyPotion: () => boolean;
  buyEther: () => boolean;
  restAtInn: () => boolean;
}

const GameContext = createContext<GameApi | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const [hero, setHero] = useState<Hero | null>(() => loadHero());
  const [battle, setBattle] = useState<BattleState | null>(null);

  useEffect(() => {
    if (hero) localStorage.setItem(SAVE_KEY, JSON.stringify(hero));
    else localStorage.removeItem(SAVE_KEY);
  }, [hero]);

  const createHero = useCallback((name: string, classId: HeroClass['id']) => {
    setHero(E.createHero(name, classId));
    setBattle(null);
  }, []);

  const resetSave = useCallback(() => {
    setHero(null);
    setBattle(null);
  }, []);

  const startBattle = useCallback(
    (monsterId: string) => {
      if (!hero) return;
      setBattle(E.startBattle(hero, monsterId));
    },
    [hero],
  );

  const chooseSkill = useCallback((skillId: Skill['id']) => {
    setBattle((b) => (b ? E.chooseSkill(b, skillId) : b));
  }, []);

  const submitAnswer = useCallback(
    (answer: ChallengeAnswer) => {
      if (!hero || !battle) return;
      const next = E.submitAnswer(hero, battle, answer);
      if (next === battle) return;
      setBattle(next);
      setHero(E.recordAnswer(hero, next));
    },
    [hero, battle],
  );

  const settle = useCallback(
    (h: Hero, b: BattleState) => {
      if (b.phase === 'victory' || b.phase === 'defeat' || b.phase === 'fled') {
        const res = E.finishBattle(h, b);
        setHero(res.hero);
        setBattle(res.battle);
      } else {
        setHero(h);
        setBattle(b);
      }
    },
    [],
  );

  const continueBattle = useCallback(() => {
    if (!hero || !battle) return;
    settle(hero, E.continueBattle(battle));
  }, [hero, battle, settle]);

  const usePotion = useCallback(() => {
    if (!hero || !battle || hero.potions <= 0 || battle.phase !== 'choose') return;
    const b = E.usePotionInBattle(hero, battle);
    settle({ ...hero, potions: hero.potions - 1 }, b);
  }, [hero, battle, settle]);

  const useEther = useCallback(() => {
    if (!hero || !battle || hero.ethers <= 0 || battle.phase !== 'choose') return;
    const b = E.useEtherInBattle(hero, battle);
    settle({ ...hero, ethers: hero.ethers - 1 }, b);
  }, [hero, battle, settle]);

  const flee = useCallback(() => {
    if (!hero || !battle) return;
    settle(hero, E.fleeBattle(battle));
  }, [hero, battle, settle]);

  const leaveBattle = useCallback(() => setBattle(null), []);

  const spend = useCallback(
    (cost: number, apply: (h: Hero) => Hero) => {
      if (!hero || hero.gold < cost) return false;
      setHero(apply({ ...hero, gold: hero.gold - cost }));
      return true;
    },
    [hero],
  );

  const buyPotion = useCallback(
    () => spend(POTION_COST, (h) => ({ ...h, potions: h.potions + 1 })),
    [spend],
  );
  const buyEther = useCallback(
    () => spend(ETHER_COST, (h) => ({ ...h, ethers: h.ethers + 1 })),
    [spend],
  );
  const restAtInn = useCallback(
    () => spend(INN_COST, (h) => ({ ...h, hp: E.maxHp(h), mp: E.maxMp(h) })),
    [spend],
  );

  const api = useMemo<GameApi>(
    () => ({
      hero,
      battle,
      maxHp: hero ? E.maxHp(hero) : 0,
      maxMp: hero ? E.maxMp(hero) : 0,
      xpToNext: hero ? E.xpToNext(hero.level) : 0,
      innCost: INN_COST,
      createHero,
      resetSave,
      startBattle,
      chooseSkill,
      submitAnswer,
      continueBattle,
      usePotion,
      useEther,
      flee,
      leaveBattle,
      buyPotion,
      buyEther,
      restAtInn,
    }),
    [
      hero,
      battle,
      createHero,
      resetSave,
      startBattle,
      chooseSkill,
      submitAnswer,
      continueBattle,
      usePotion,
      useEther,
      flee,
      leaveBattle,
      buyPotion,
      buyEther,
      restAtInn,
    ],
  );

  return <GameContext.Provider value={api}>{children}</GameContext.Provider>;
}

export function useGame(): GameApi {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used inside <GameProvider>');
  return ctx;
}
