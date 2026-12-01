import { useEffect, useRef, type ReactNode } from 'react';
import { useLocation } from 'wouter';
import { Check, ChevronRight, Droplets, Flame, FlaskConical, Hammer, Heart, LogOut, RotateCcw, Shield, Skull, Sparkles, Swords, X } from 'lucide-react';
import { TopNav, Bar, Rich, Delta, RARITY, statLine } from '@/components/game/chrome';
import { ChallengePanel } from '@/components/game/challenge-panel';
import BattleScene from '@/three/BattleScene';
import { TOTAL_RINGS } from '@/three/Observatory';
import { ACHIEVEMENTS, SKILLS, getHeroClass, getItem, getMonster, getQuest } from '@/game/data';
import { canUseSkill, intentInfo, intentTell, ringsRestored } from '@/game/engine';
import { useGame } from '@/game/store';
import type { Intent } from '@/game/types';

const INTENT_UI: Record<Intent, { Icon: typeof Swords; color: string; urgent?: boolean }> = {
  strike: { Icon: Swords, color: '#e8d2b0' },
  charge: { Icon: Flame, color: '#ff7a3d', urgent: true },
  heavy: { Icon: Hammer, color: '#ff4a2a', urgent: true },
  hex: { Icon: Sparkles, color: '#7fe7ff' },
  mend: { Icon: Heart, color: '#9dff8a' },
};

export default function BattlePage() {
  const g = useGame();
  const [, nav] = useLocation();
  const { hero, battle } = g;
  const keys = useRef({ r: null as unknown, rn: 0, e: null as unknown, en: 0 });
  if (battle && battle.lastResult !== keys.current.r) keys.current = { ...keys.current, r: battle.lastResult, rn: keys.current.rn + 1 };
  if (battle && battle.lastEnemyAction !== keys.current.e) keys.current = { ...keys.current, e: battle.lastEnemyAction, en: keys.current.en + 1 };
  const logRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!hero) nav('/play');
    else if (!battle) nav('/map');
  }, [hero, battle, nav]);
  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: 'smooth' });
  }, [battle?.log.length]);
  useEffect(() => {
    panelRef.current?.querySelector<HTMLElement>('[data-autofocus]')?.focus({ preventScroll: true });
  }, [battle?.phase]);
  const contRef = useRef(g.continueBattle);
  contRef.current = g.continueBattle;
  useEffect(() => {
    if (battle?.phase !== 'resolve') return;
    const h = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && (e.target as HTMLElement).tagName !== 'BUTTON') contRef.current();
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [battle?.phase]);

  if (!hero || !battle) return null;
  const m = getMonster(battle.monsterId)!;
  const cls = getHeroClass(hero.classId);
  const r = battle.lastResult;
  const over = battle.phase === 'victory' || battle.phase === 'defeat' || battle.phase === 'fled';
  const info = intentInfo(battle.intent);
  const iu = INTENT_UI[battle.intent];
  const ea = battle.lastEnemyAction;
  const activeSkill = battle.activeSkill ? SKILLS.find((s) => s.id === battle.activeSkill) : null;

  return (
    <div className="min-h-[100dvh] bg-ink">
      <TopNav minimal />
      <main className="mx-auto grid max-w-[1500px] gap-0 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-5 lg:px-5 lg:py-5">
        <div className="min-w-0">
          {/* ARENA */}
          <div className={`relative h-[44dvh] min-h-[280px] overflow-hidden border-b border-copper/20 bg-[radial-gradient(ellipse_at_50%_20%,hsl(200_30%_12%),hsl(218_30%_4%)_70%)] sm:h-[50dvh] lg:h-[540px] lg:rounded-[2px] lg:border ${ea && ea.intent === 'heavy' && !ea.guarded && battle.phase !== 'choose' ? 'shake' : ''}`}>
            <BattleScene
              monster={m}
              appearance={hero.appearance}
              equipment={hero.equipment}
              restored={ringsRestored(hero)}
              monsterHp={battle.monsterHp}
              heroHp={battle.heroHp}
              heroMp={battle.heroMp}
              phase={battle.phase}
              intent={battle.intent}
              resultKey={keys.current.rn}
              enemyKey={keys.current.en}
              enemyAction={battle.lastEnemyAction}
              correct={r ? r.correct : null}
              critical={!!r?.critical}
              spell={activeSkill?.type === 'spell'}
              combo={battle.combo}
            />
            {/* HUD */}
            <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 bg-gradient-to-b from-ink/80 to-transparent p-3 sm:p-4">
              <div className="w-[46%] max-w-[280px]">
                <p className="truncate font-display text-base text-vellum sm:text-lg">{hero.name} <span className="font-mono text-[10px] text-muted-foreground">Lv {hero.level}</span></p>
                <Bar label="HP" value={battle.heroHp} max={g.maxHp} color="#d9534a" tall />
                <Bar label="AE" value={battle.heroMp} max={g.maxMp} color="#7fe7ff" tall className="mt-1" />
              </div>
              <div className="w-[46%] max-w-[280px] text-right">
                <p className="truncate font-display text-base text-vellum sm:text-lg" data-testid="text-monster-name">
                  {m.isBoss && <Skull className="mr-1 inline h-4 w-4 text-ember" />}{m.name} <span className="font-mono text-[10px] text-muted-foreground">Lv {m.level}</span>
                </p>
                <Bar label="HP" value={battle.monsterHp} max={m.maxHp} color={m.color} tall />
                <p className="mt-1 truncate font-mono text-[10px] text-muted-foreground">{m.title}</p>
              </div>
            </div>
            {battle.combo > 1 && (
              <div key={battle.combo} className="pop pointer-events-none absolute left-3 top-24 sm:top-28" data-testid="text-combo">
                <span className="font-display text-3xl text-star">{battle.combo}x</span>
                <span className="ml-1 font-mono text-[10px] uppercase tracking-[0.2em] text-star/80">combo</span>
              </div>
            )}
            {/* Intent tell */}
            {!over && (
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink via-ink/80 to-transparent px-3 pb-3 pt-8 sm:px-4" aria-live="polite" data-testid="panel-intent">
                <div className="flex items-start gap-3">
                  <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full border ${iu.urgent ? 'pulse-ember' : ''}`} style={{ borderColor: iu.color, color: iu.color, boxShadow: `0 0 24px -6px ${iu.color}` }}>
                    <iu.Icon className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-mono text-[10px] uppercase tracking-[0.22em]" style={{ color: iu.color }}>Next: {info.name}</p>
                    <p className="font-serif text-[1.02rem] italic leading-snug text-vellum/90 sm:text-lg">{intentTell(m, battle.intent)}</p>
                    <p className="text-xs text-muted-foreground">{info.hint}</p>
                  </div>
                  <span className="ml-auto hidden font-mono text-[10px] text-muted-foreground sm:block">Turn {battle.turn}</span>
                </div>
              </div>
            )}
          </div>

          {/* ACTION PANEL */}
          <div ref={panelRef} className="px-3 py-4 sm:px-5 lg:px-0">
            {battle.phase === 'choose' && (
              <div className="rise space-y-3">
                {ea && (
                  <p className="text-sm text-muted-foreground" data-testid="text-enemy-action">
                    <span className="text-vellum">Last turn:</span>{' '}
                    {ea.intent === 'charge' ? `${m.name} gathered its strength.` : ea.intent === 'mend' ? `${m.name} mended ${ea.healed} HP.` : `${m.name} dealt ${ea.damage}${ea.drained ? ` and drained ${ea.drained} Aether` : ''}${ea.guarded ? ', blunted by your guard' : ''}.`}
                  </p>
                )}
                <div className="grid grid-cols-2 gap-2">
                  <ActionBtn onClick={() => g.chooseSkill('strike')} testid="skill-strike" primary autoFocus>
                    <Swords className="h-5 w-5" />
                    <span><span className="block font-display text-lg leading-tight">Strike</span><span className="block text-[11px] font-sans font-semibold text-[#1a0f08]">Weapon / concept check</span></span>
                  </ActionBtn>
                  <ActionBtn onClick={g.guard} testid="guard" urgent={battle.intent === 'heavy'}>
                    <Shield className="h-5 w-5 text-copper" />
                    <span><span className="block font-display text-lg leading-tight text-vellum">Guard</span><span className="block text-[11px] text-muted-foreground">Block {Math.round(cls.guardReduction * 100)}%, +8 Aether</span></span>
                  </ActionBtn>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {SKILLS.filter((s) => s.type === 'spell').map((s) => {
                    const ok = canUseSkill(battle, s.id);
                    return (
                      <button
                        key={s.id}
                        type="button"
                        disabled={!ok}
                        onClick={() => g.chooseSkill(s.id)}
                        title={s.description}
                        className="group flex min-h-[72px] flex-col justify-between rounded-[2px] border border-star/30 bg-star/[0.05] p-2.5 text-left transition hover:border-star/70 hover:bg-star/10 disabled:cursor-not-allowed disabled:border-border disabled:bg-transparent disabled:opacity-45"
                        data-testid={`button-skill-${s.id}`}
                      >
                        <span className="font-display text-[1.02rem] leading-tight text-vellum">{s.name}</span>
                        <span className="flex items-center justify-between font-mono text-[10px]">
                          <span className="text-star">{s.mpCost} AE</span>
                          <span className="hidden uppercase tracking-wider text-muted-foreground sm:inline">{s.kind}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className="flex flex-wrap gap-2">
                  <SmallBtn onClick={g.usePotion} disabled={hero.potions <= 0 || battle.heroHp >= g.maxHp} testid="potion"><FlaskConical className="h-4 w-4 text-[#ff9a7a]" /> Emberdraught x{hero.potions}</SmallBtn>
                  <SmallBtn onClick={g.useEther} disabled={hero.ethers <= 0 || battle.heroMp >= g.maxMp} testid="ether"><Droplets className="h-4 w-4 text-star" /> Starwater x{hero.ethers}</SmallBtn>
                  <SmallBtn onClick={g.flee} testid="flee" className="ml-auto"><LogOut className="h-4 w-4" /> {m.isBoss ? 'No escape' : 'Withdraw'}</SmallBtn>
                </div>
              </div>
            )}

            {battle.phase === 'challenge' && battle.challenge && (
              <div className="slab p-4 sm:p-6">
                <p className="kicker mb-3">{activeSkill?.name}{activeSkill?.type === 'spell' ? ` / ${activeSkill.mpCost} Aether spent` : ''}</p>
                <ChallengePanel challenge={battle.challenge} onSubmit={g.submitAnswer} />
              </div>
            )}

            {battle.phase === 'resolve' && r && (
              <div className="rise slab space-y-4 p-4 sm:p-6" data-testid="panel-result" aria-live="polite">
                <div className="flex items-center gap-3">
                  <span className={`pop grid h-11 w-11 place-items-center rounded-full border ${r.correct ? 'border-star text-star' : 'border-blood text-[#ff8a7a]'}`}>
                    {r.correct ? <Check className="h-6 w-6" /> : <X className="h-6 w-6" />}
                  </span>
                  <div>
                    <p className="font-display text-2xl text-vellum">
                      {r.correct ? (r.critical ? 'A critical blow.' : 'Clean and true.') : r.glancing ? 'A glancing blow.' : 'The spell fizzles.'}
                    </p>
                    <p className="font-mono text-sm">
                      {r.damageDealt > 0 && <span className="text-[#f3d3a8]">dealt {r.damageDealt}</span>}
                      {r.damageDealt > 0 && ea && <span className="text-muted-foreground"> / </span>}
                      {r.damageTaken > 0 && <span className="text-[#ff8a7a]">took {r.damageTaken}</span>}
                      {ea && r.damageTaken === 0 && ea.intent === 'mend' && <span className="text-[#9dff8a]">it mended {ea.healed}</span>}
                      {ea && r.damageTaken === 0 && ea.intent === 'charge' && <span className="text-ember">it is winding up</span>}
                    </p>
                  </div>
                </div>
                <p className="font-serif text-lg leading-snug text-vellum/85"><Rich text={r.explanation} /></p>
                {!r.correct && (
                  <div>
                    <p className="kicker">The true answer</p>
                    <pre className="code-block mt-1 overflow-x-auto whitespace-pre-wrap p-3 text-sm">{r.solution}</pre>
                  </div>
                )}
                <button type="button" onClick={g.continueBattle} className="btn-copper w-full sm:w-auto sm:px-10" data-testid="button-continue" data-autofocus>
                  Continue <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
            {over && <Outcome />}
          </div>
        </div>

        {/* LOG */}
        <aside className="px-3 pb-8 sm:px-5 lg:px-0 lg:pb-0">
          <details className="slab group lg:sticky lg:top-20" open>
            <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3">
              <span className="kicker">The encounter so far</span>
              <span className="font-mono text-[10px] text-muted-foreground group-open:hidden">show</span>
            </summary>
            <div ref={logRef} className="max-h-[220px] space-y-2 overflow-y-auto px-4 pb-4 text-sm lg:max-h-[calc(100dvh-200px)]" data-testid="list-battle-log">
              {battle.log.map((e) => (
                <p key={e.id} className={`border-l pl-3 leading-snug ${e.who === 'hero' ? 'border-star/60 text-vellum/90' : e.who === 'monster' ? 'border-ember/60 font-serif italic text-[#f0c7a8]' : 'border-copper text-[#f3d3a8]'}`}>
                  {e.text}
                </p>
              ))}
            </div>
          </details>
        </aside>
      </main>
    </div>
  );
}

function ActionBtn({ children, onClick, testid, primary, urgent, autoFocus }: { children: ReactNode; onClick: () => void; testid: string; primary?: boolean; urgent?: boolean; autoFocus?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-autofocus={autoFocus ? true : undefined}
      className={`flex min-h-[64px] items-center gap-3 rounded-[2px] px-4 text-left transition active:scale-[0.98] ${primary ? 'btn-copper !justify-start !tracking-normal !bg-[linear-gradient(180deg,#f2bb82,#c98243)]' : `border bg-black/30 hover:border-copper ${urgent ? 'border-ember shadow-[0_0_30px_-12px_#ff7a3d]' : 'border-border'}`}`}
      data-testid={`button-${testid}`}
    >
      {children}
    </button>
  );
}

function SmallBtn({ children, onClick, disabled, testid, className = '' }: { children: ReactNode; onClick: () => void; disabled?: boolean; testid: string; className?: string }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} className={`flex min-h-11 items-center gap-1.5 rounded-[2px] border border-border bg-black/30 px-3 text-sm text-vellum/90 transition hover:border-copper/60 disabled:opacity-40 ${className}`} data-testid={`button-${testid}`}>
      {children}
    </button>
  );
}

function Outcome() {
  const g = useGame();
  const [, nav] = useLocation();
  const b = g.battle!;
  const hero = g.hero!;
  const m = getMonster(b.monsterId)!;
  const leave = (to: string) => {
    g.leaveBattle();
    nav(to);
  };
  if (b.phase === 'victory') {
    const rw = b.rewards;
    const quest = rw?.questId ? getQuest(rw.questId) : null;
    return (
      <div className="rise slab overflow-hidden" data-testid="panel-victory">
        <div className="border-b border-copper/20 bg-[radial-gradient(ellipse_at_50%_0%,hsl(26_60%_30%/0.35),transparent_70%)] px-5 py-8 text-center sm:py-10">
          <p className="kicker">The bug is broken</p>
          <h2 className="pop mt-2 font-display text-5xl font-semibold text-vellum sm:text-6xl">Victory</h2>
          <p className="mt-2 font-serif text-lg italic text-vellum/75">{m.name} comes apart into quiet light.</p>
          {rw && (
            <div className="mt-5 flex justify-center gap-8 font-display text-2xl">
              <span className="text-[#f3d3a8]">+{rw.xp} XP</span>
              <span className="text-[#e7a96b]">+{rw.gold + rw.questGold}g</span>
            </div>
          )}
        </div>
        <div className="space-y-5 p-5 sm:p-6">
          {quest && (
            <div className="pop flex items-center gap-4 rounded-[2px] border border-copper/60 bg-copper/10 p-4" style={{ animationDelay: '.15s' }}>
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full border-2 border-copper bg-[radial-gradient(circle_at_35%_35%,#f3d3a8,#b87333)] shadow-[0_0_30px_-6px_#ff7a3d]" />
              <div>
                <p className="kicker">Writ fulfilled / ring {ringsRestored(hero)} of {TOTAL_RINGS} restored</p>
                <p className="font-display text-xl text-vellum">{quest.title}</p>
                <p className="text-sm text-muted-foreground">{quest.giver} pays {rw!.questGold}g. The astrolabe will turn a little truer over Cinderwake.</p>
              </div>
            </div>
          )}
          {rw?.leveledUp && (
            <div className="pop rounded-[2px] border border-star/50 bg-star/10 p-4" style={{ animationDelay: '.25s' }}>
              <p className="font-display text-xl text-star"><Sparkles className="mr-1.5 inline h-5 w-5" />You reach level {hero.level}</p>
              <p className="text-sm text-muted-foreground">HP and Aether fully restored. New wilds may have opened on the chart.</p>
            </div>
          )}
          {rw && rw.loot.length > 0 && (
            <div>
              <p className="kicker mb-2">Spoils</p>
              <div className="space-y-2">
                {rw.loot.map((id, i) => {
                  const it = getItem(id);
                  if (!it) return null;
                  const cur = getItem(hero.equipment[it.slot]);
                  const worn = hero.equipment[it.slot] === id;
                  return (
                    <div key={id} className="pop flex flex-wrap items-center gap-3 rounded-[2px] border bg-black/20 p-3" style={{ borderColor: `${RARITY[it.rarity].color}66`, animationDelay: `${0.3 + i * 0.12}s` }} data-testid={`loot-${id}`}>
                      <div className="min-w-0 flex-1">
                        <p className="font-display text-lg text-vellum">{it.name} <span className="font-mono text-[9px] uppercase tracking-[0.2em]" style={{ color: RARITY[it.rarity].color }}>{RARITY[it.rarity].label} {it.slot}</span></p>
                        <p className="font-mono text-[11px] text-copper">{statLine(it)}</p>
                        {!worn && <Delta item={it} current={cur} />}
                      </div>
                      {worn ? (
                        <span className="flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-copper"><Check className="h-4 w-4" />Equipped</span>
                      ) : (
                        <button type="button" onClick={() => g.equip(id)} className="btn-star !min-h-9 text-sm" data-testid={`button-equip-loot-${id}`}>Equip now</button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          {rw && rw.newAchievements.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {rw.newAchievements.map((id) => (
                <span key={id} className="rounded-[2px] border border-star/40 px-2.5 py-1 text-sm text-star">Honor: {ACHIEVEMENTS.find((a) => a.id === id)?.name ?? id}</span>
              ))}
            </div>
          )}
          <div className="flex flex-wrap gap-3 pt-1">
            <button type="button" onClick={() => leave('/town')} className="btn-copper flex-1 sm:flex-none sm:px-10" data-testid="button-back-town" data-autofocus>Return to Cinderwake</button>
            <button type="button" onClick={() => leave('/map')} className="btn-ghost flex-1 sm:flex-none" data-testid="button-back-map">Back to the chart</button>
          </div>
        </div>
      </div>
    );
  }
  if (b.phase === 'defeat') {
    return (
      <div className="rise slab p-5 text-center sm:p-8" data-testid="panel-defeat">
        <p className="kicker !text-ember">The lamps gutter</p>
        <h2 className="pop mt-2 font-display text-5xl font-semibold text-vellum">You fall</h2>
        <p className="mx-auto mt-3 max-w-lg font-serif text-lg italic text-vellum/75">
          {m.name} stands over you. The couriers carry you back to Cinderwake; the healers keep a fifth of your purse. Whatever you got wrong, you now know.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={g.retryBattle} className="btn-copper px-8" data-testid="button-retry" data-autofocus><RotateCcw className="h-4 w-4" /> Rise and face it again</button>
          <button type="button" onClick={() => leave('/town')} className="btn-ghost" data-testid="button-respawn">Recover in town</button>
        </div>
      </div>
    );
  }
  return (
    <div className="rise slab p-6 text-center" data-testid="panel-fled">
      <h2 className="font-display text-3xl text-vellum">You slip into the dark</h2>
      <p className="mt-2 font-serif text-lg italic text-muted-foreground">{m.name} is still out there, waiting.</p>
      <div className="mt-5 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={() => leave('/map')} className="btn-copper" data-testid="button-fled-map" data-autofocus>Back to the chart</button>
        <button type="button" onClick={() => leave('/town')} className="btn-ghost">Return to Cinderwake</button>
      </div>
    </div>
  );
}
