import { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { Check } from 'lucide-react';
import { TopNav, art } from '@/components/game/chrome';
import { HERO_CLASSES, TECH_LABELS } from '@/game/data';
import { useGame } from '@/game/store';
import type { HeroClass } from '@/game/types';

const PORTRAIT: Record<HeroClass['id'], string | null> = {
  pythonmancer: 'hero-mage.png',
  'kernel-knight': 'hero-knight.png',
  'script-rogue': null,
};

export default function Play() {
  const { hero, createHero } = useGame();
  const [, nav] = useLocation();
  const [name, setName] = useState('');
  const [cls, setCls] = useState<HeroClass['id']>('pythonmancer');

  useEffect(() => {
    if (hero) nav('/town');
  }, [hero, nav]);

  const chosen = HERO_CLASSES.find((c) => c.id === cls)!;
  const portrait = PORTRAIT[cls];
  const submit = () => {
    if (!name.trim()) return;
    createHero(name, cls);
  };

  return (
    <div className="min-h-[100dvh]">
      <TopNav />
      <main className="mx-auto grid max-w-6xl gap-8 px-5 py-10 lg:grid-cols-[1fr_420px]">
        <div>
          <p className="rise font-mono text-xs uppercase tracking-[0.3em] text-xeno">new_hero.init()</p>
          <h1 className="rise gold-text font-serif text-4xl sm:text-6xl font-black">Forge your hero</h1>
          <label className="rise mt-8 block" style={{ animationDelay: '.1s' }}>
            <span className="font-serif text-sm font-bold uppercase tracking-widest text-gold">Hero name</span>
            <input
              value={name}
              maxLength={20}
              autoFocus
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && submit()}
              placeholder="e.g. Ada Nullbane"
              className="mt-2 w-full border-0 border-b-2 border-gold/50 bg-transparent py-2 font-serif text-3xl font-black outline-none placeholder:text-muted-foreground/40 focus:border-gold"
              data-testid="input-hero-name"
            />
          </label>
          <div className="mt-8 space-y-3">
            {HERO_CLASSES.map((c, i) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCls(c.id)}
                style={{ animationDelay: `${0.15 + i * 0.08}s`, borderColor: cls === c.id ? c.color : undefined }}
                className={`rise panel flex w-full items-center gap-4 p-4 text-left transition ${cls === c.id ? 'translate-x-2' : 'opacity-75 hover:opacity-100'}`}
                data-testid={`button-class-${c.id}`}
              >
                <span className="grid h-10 w-10 shrink-0 rotate-45 place-items-center border-2" style={{ borderColor: c.color, background: cls === c.id ? c.color : 'transparent' }}>
                  {cls === c.id && <Check className="-rotate-45 h-5 w-5 text-ink" />}
                </span>
                <span className="ml-2 flex-1">
                  <span className="block font-serif text-xl font-black" style={{ color: c.color }}>{c.name}</span>
                  <span className="block text-sm text-muted-foreground">{c.tagline}</span>
                </span>
                <span className="hidden sm:block font-mono text-xs text-muted-foreground">{c.baseHp} HP / {c.baseMp} MP / {c.power} PWR</span>
              </button>
            ))}
          </div>
          <button onClick={submit} disabled={!name.trim()} className="ornate-btn mx-3 mt-10 px-12 py-4 text-xl" data-testid="button-begin">
            Enter Xeno-7
          </button>
        </div>
        <aside className="panel panel-corners relative min-h-[420px] overflow-hidden p-6" key={cls}>
          <div className="absolute inset-0 opacity-40" style={{ background: `radial-gradient(circle at 50% 70%, ${chosen.color}, transparent 65%)` }} />
          {portrait ? (
            <img src={art(portrait)} alt={chosen.name} className="pop relative mx-auto h-80 object-contain" />
          ) : (
            <div className="pop relative mx-auto grid h-80 place-items-center">
              <div className="grid h-52 w-52 rotate-45 place-items-center border-4" style={{ borderColor: chosen.color, boxShadow: `0 0 60px ${chosen.color}55` }}>
                <span className="-rotate-45 font-mono text-5xl font-bold" style={{ color: chosen.color }}>{'</>'}</span>
              </div>
            </div>
          )}
          <div className="relative mt-4">
            <p className="font-serif text-2xl font-black" style={{ color: chosen.color }}>{name.trim() || 'Nameless Dev'}</p>
            <p className="text-sm text-muted-foreground">Level 1 {chosen.name}</p>
            <p className="mt-3 text-xs uppercase tracking-widest text-gold">Bonus damage with</p>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {chosen.affinity.map((a) => <span key={a} className="icode">{TECH_LABELS[a]}</span>)}
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
}
