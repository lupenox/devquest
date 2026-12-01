import { useEffect, useRef } from 'react';
import { useLocation } from 'wouter';
import { CheckCircle2, Coffee, FlaskConical, LogOut, Skull, Sparkles, Trophy, XCircle, ChevronRight } from 'lucide-react';
import { TopNav, Bar, Rich } from '@/components/game/chrome';
import { ChallengePanel } from '@/components/game/challenge-panel';
import BattleScene from '@/three/BattleScene';
import { ACHIEVEMENTS, SKILLS, getHeroClass, getMonster } from '@/game/data';
import { canUseSkill } from '@/game/engine';
import { useGame } from '@/game/store';

export default function BattlePage() {
  const g = useGame();
  const [, nav] = useLocation();
  const { hero, battle } = g;
  const keyRef = useRef({ last: null as unknown, n: 0 });
  if (battle && battle.lastResult !== keyRef.current.last) {
    keyRef.current = { last: battle.lastResult, n: keyRef.current.n + 1 };
  }
  const logRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!hero) nav('/play');
    else if (!battle) nav('/map');
  }, [hero, battle, nav]);
  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: 'smooth' });
  }, [battle?.log.length]);
  useEffect(() => {
    if (battle?.phase !== 'resolve') return;
    const h = (e: KeyboardEvent) => e.key === 'Enter' && g.continueBattle();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [battle?.phase, g]);

  if (!hero || !battle) return null;
  const m = getMonster(battle.monsterId)!;
  const cls = getHeroClass(hero.classId);
  const r = battle.lastResult;
  const over = battle.phase === 'victory' || battle.phase === 'defeat' || battle.phase === 'fled';

  return (
    <div className="min-h-[100dvh]">
      <TopNav />
      <main className="mx-auto max-w-7xl px-3 sm:px-5 py-4">
        <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
          <div className="space-y-4">
            {/* ARENA */}
            <div className={`panel relative h-[320px] sm:h-[440px] overflow-hidden ${r && !r.correct && battle.phase === 'resolve' ? 'shake' : ''}`}>
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_20%,hsl(354_60%_20%/0.6),hsl(200_50%_4%)_70%)]" />
              <BattleScene
                monster={m}
                heroColor={cls.color}
                monsterHp={battle.monsterHp}
                heroHp={battle.heroHp}
                heroMp={battle.heroMp}
                phase={battle.phase}
                resultKey={keyRef.current.n}
                correct={r ? r.correct : null}
                critical={!!r?.critical}
                combo={battle.combo}
              />
              <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-3">
                <div className="w-[44%] max-w-xs rounded bg-black/55 p-2 backdrop-blur-sm">
                  <p className="truncate font-serif text-sm font-black" style={{ color: cls.color }}>{hero.name} <span className="font-sans text-xs text-muted-foreground">Lv{hero.level}</span></p>
                  <Bar label="HP" value={battle.heroHp} max={g.maxHp} color="#e2484f" tall />
                  <Bar label="MP" value={battle.heroMp} max={g.maxMp} color="#3fd7ff" tall className="mt-1" />
                </div>
                <div className="w-[44%] max-w-xs rounded bg-black/55 p-2 text-right backdrop-blur-sm">
                  <p className="truncate font-serif text-sm font-black" style={{ color: m.color }} data-testid="text-monster-name">
                    {m.isBoss && <Skull className="mr-1 inline h-3.5 w-3.5" />}{m.name} <span className="font-sans text-xs text-muted-foreground">Lv{m.level}</span>
                  </p>
                  <Bar label="HP" value={battle.monsterHp} max={m.maxHp} color={m.color} tall />
                  <p className="mt-0.5 truncate font-mono text-[10px] text-muted-foreground">{m.title}</p>
                </div>
              </div>
              {battle.combo > 1 && (
                <div key={battle.combo} className="pop pointer-events-none absolute bottom-3 left-3 font-serif font-black" data-testid="text-combo">
                  <span className="gold-text text-4xl">{battle.combo}x</span>
                  <span className="ml-1 text-sm tracking-widest text-xeno">COMBO</span>
                </div>
              )}
              <div className="pointer-events-none absolute bottom-3 right-3 font-mono text-xs text-muted-foreground">TURN {battle.turn}</div>
            </div>

            {/* ACTION PANEL */}
            <div className="panel panel-corners p-4 sm:p-5">
              {battle.phase === 'choose' && (
                <div className="rise">
                  <p className="mb-3 font-serif text-sm font-bold uppercase tracking-widest text-gold">Choose your spell</p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {SKILLS.map((s, i) => {
                      const ok = canUseSkill(battle, s.id);
                      return (
                        <button
                          key={s.id}
                          disabled={!ok}
                          onClick={() => g.chooseSkill(s.id)}
                          style={{ animationDelay: `${i * 50}ms` }}
                          className="rise group relative overflow-hidden rounded border border-gold/40 bg-gradient-to-b from-[#3a0c12] to-[#1a0609] p-3 text-left transition hover:-translate-y-0.5 hover:border-gold disabled:opacity-40 disabled:hover:translate-y-0"
                          data-testid={`button-skill-${s.id}`}
                        >
                          <div className="flex items-baseline justify-between">
                            <span className="font-serif text-lg font-black text-[#fff3dc] group-hover:text-gold">{s.name}</span>
                            <span className="font-mono text-xs text-[#8fe6ff]">{s.mpCost ? `${s.mpCost} MP` : 'FREE'}</span>
                          </div>
                          <p className="text-xs text-muted-foreground">{s.description}</p>
                          <span className="mt-1 inline-block font-mono text-[10px] uppercase text-xeno">{s.kind} / x{s.multiplier}</span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <ItemBtn onClick={g.usePotion} disabled={hero.potions <= 0} testid="potion"><FlaskConical className="h-4 w-4 text-[#ff8a8f]" /> Debug Potion x{hero.potions}</ItemBtn>
                    <ItemBtn onClick={g.useEther} disabled={hero.ethers <= 0} testid="ether"><Coffee className="h-4 w-4 text-[#8fe6ff]" /> Coffee Ether x{hero.ethers}</ItemBtn>
                    <ItemBtn onClick={g.flee} testid="flee"><LogOut className="h-4 w-4" /> {m.isBoss ? 'Flee (impossible)' : 'Ctrl+C (Flee)'}</ItemBtn>
                  </div>
                </div>
              )}
              {battle.phase === 'challenge' && battle.challenge && (
                <ChallengePanel challenge={battle.challenge} onSubmit={g.submitAnswer} />
              )}
              {battle.phase === 'resolve' && r && (
                <div className="rise space-y-3" data-testid="panel-result">
                  <div className="flex items-center gap-3">
                    {r.correct ? <CheckCircle2 className="pop h-9 w-9 text-xeno" /> : <XCircle className="pop h-9 w-9 text-destructive" />}
                    <div>
                      <p className={`font-serif text-2xl font-black ${r.correct ? 'text-xeno' : 'text-destructive'}`}>
                        {r.correct ? (r.critical ? 'Critical hit!' : 'Spell lands!') : 'Compile error.'}
                      </p>
                      <p className="font-mono text-sm text-muted-foreground">
                        {r.damageDealt > 0 && <span className="text-gold">dealt {r.damageDealt}</span>}
                        {r.damageDealt > 0 && r.damageTaken > 0 && ' / '}
                        {r.damageTaken > 0 && <span className="text-[#ff8a8f]">took {r.damageTaken}</span>}
                      </p>
                    </div>
                  </div>
                  <p className="text-[#d9d2c0]"><Rich text={r.explanation} /></p>
                  {!r.correct && (
                    <div>
                      <p className="text-xs uppercase tracking-widest text-gold">Correct answer</p>
                      <pre className="code-block mt-1 overflow-x-auto p-3 text-sm whitespace-pre-wrap">{r.solution}</pre>
                    </div>
                  )}
                  <button onClick={g.continueBattle} className="ornate-btn mx-3 flex items-center gap-1 px-8 py-2.5" data-testid="button-continue">
                    Continue <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
              {over && <Outcome />}
            </div>
          </div>

          {/* LOG */}
          <aside className="panel flex max-h-[320px] lg:max-h-[calc(100dvh-140px)] flex-col p-3">
            <p className="mb-2 font-serif text-sm font-bold uppercase tracking-widest text-gold">Battle log</p>
            <div ref={logRef} className="flex-1 space-y-1.5 overflow-y-auto pr-1 font-mono text-xs" data-testid="list-battle-log">
              {battle.log.map((e) => (
                <p key={e.id} className={`rise border-l-2 pl-2 ${e.who === 'hero' ? 'border-xeno text-[#c9f5ee]' : e.who === 'monster' ? 'border-destructive text-[#ffb3b8]' : 'border-gold text-gold'}`}>
                  {e.text}
                </p>
              ))}
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}

function ItemBtn({ children, onClick, disabled, testid }: { children: React.ReactNode; onClick: () => void; disabled?: boolean; testid: string }) {
  return (
    <button onClick={onClick} disabled={disabled} className="flex items-center gap-1.5 rounded border border-border bg-black/30 px-3 py-1.5 text-sm transition hover:border-gold active:scale-95 disabled:opacity-40" data-testid={`button-${testid}`}>
      {children}
    </button>
  );
}

function Outcome() {
  const g = useGame();
  const [, nav] = useLocation();
  const b = g.battle!;
  const m = getMonster(b.monsterId)!;
  const leave = (to: string) => {
    g.leaveBattle();
    nav(to);
  };
  if (b.phase === 'victory') {
    const rw = b.rewards;
    return (
      <div className="text-center" data-testid="panel-victory">
        <Trophy className="pop mx-auto h-12 w-12 text-gold" />
        <h2 className="gold-text pop font-logo text-5xl font-black">Victory</h2>
        <p className="mt-1 text-muted-foreground">{m.name} has been garbage collected.</p>
        {rw && (
          <div className="mt-4 flex justify-center gap-6 font-mono">
            <span className="rise text-2xl text-gold">+{rw.xp} XP</span>
            <span className="rise text-2xl text-gold" style={{ animationDelay: '.1s' }}>+{rw.gold}g</span>
          </div>
        )}
        {rw?.leveledUp && (
          <div className="pop relative mx-auto mt-4 max-w-sm overflow-hidden rounded border-2 border-gold bg-gold/15 p-3 shimmer" style={{ animationDelay: '.2s' }}>
            <p className="font-serif text-2xl font-black text-gold"><Sparkles className="mr-1 inline h-5 w-5" />LEVEL UP</p>
            <p className="text-sm">You are now level {g.hero?.level}. HP and MP fully restored.</p>
          </div>
        )}
        {rw && rw.newAchievements.length > 0 && (
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {rw.newAchievements.map((id, i) => {
              const a = ACHIEVEMENTS.find((x) => x.id === id);
              return (
                <span key={id} className="pop rounded border border-xeno/60 bg-xeno/10 px-3 py-1 text-sm text-xeno" style={{ animationDelay: `${0.3 + i * 0.12}s` }}>
                  Achievement: {a?.name ?? id}
                </span>
              );
            })}
          </div>
        )}
        <div className="mt-6 flex flex-wrap justify-center gap-6">
          <button onClick={() => leave('/map')} className="ornate-btn px-8 py-2.5" data-testid="button-back-map">Back to Map</button>
          <button onClick={() => leave('/town')} className="ornate-btn teal px-8 py-2.5" data-testid="button-back-town">Return to Town</button>
        </div>
      </div>
    );
  }
  if (b.phase === 'defeat') {
    return (
      <div className="text-center" data-testid="panel-defeat">
        <Skull className="pop mx-auto h-12 w-12 text-destructive" />
        <h2 className="pop font-logo text-5xl font-black text-destructive">Stack Overflow</h2>
        <p className="mx-auto mt-2 max-w-md text-muted-foreground">
          {m.name} wins this round. You wake at the inn with half your HP and a little less gold. Every bug you lost to is a lesson cached for next time.
        </p>
        <pre className="code-block mx-auto mt-4 max-w-md p-3 text-left text-xs text-[#ff8a8f]">Traceback (most recent call last):{'\n'}  File "hero.py", line {b.turn}, in battle{'\n'}HeroFaintedError: {m.title}</pre>
        <div className="mt-6 flex flex-wrap justify-center gap-6">
          <button onClick={() => leave('/town')} className="ornate-btn px-8 py-2.5" data-testid="button-respawn">Respawn in Town</button>
        </div>
      </div>
    );
  }
  return (
    <div className="text-center" data-testid="panel-fled">
      <LogOut className="pop mx-auto h-10 w-10 text-muted-foreground" />
      <h2 className="font-serif text-3xl font-black">^C</h2>
      <p className="text-muted-foreground">You escaped. {m.name} keeps running in the background.</p>
      <button onClick={() => leave('/map')} className="ornate-btn mt-5 px-8 py-2.5" data-testid="button-fled-map">Back to Map</button>
    </div>
  );
}
