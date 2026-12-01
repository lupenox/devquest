import { useMemo, useState } from 'react';
import { useLocation } from 'wouter';
import { AlertTriangle, ArrowRight } from 'lucide-react';
import { TopNav, statLine } from '@/components/game/chrome';
import { AppearanceEditor } from '@/components/game/appearance-editor';
import HeroPreview from '@/three/HeroPreview';
import { CHAPTER, DEFAULT_APPEARANCE, DEFAULT_LOADOUT, HERO_CLASSES, LOADOUTS, TECH_LABELS, getItem, getLoadout } from '@/game/data';
import { heroStats } from '@/game/engine';
import { useGame } from '@/game/store';
import type { Appearance, HeroClass, LoadoutId } from '@/game/types';

const NAME_IDEAS = ['Wren Ashcombe', 'Tamsin Vey', 'Orrin Calder', 'Ysolde Marrow', 'Iskander Pell', 'Mireille Dusk'];

function Step({ n, title, children, hint }: { n: string; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="rise border-t border-copper/20 pt-6">
      <div className="mb-4 flex items-baseline gap-3">
        <span className="font-display text-lg text-copper">{n}</span>
        <h2 className="font-display text-2xl font-semibold text-vellum">{title}</h2>
        {hint && <span className="ml-auto hidden text-xs text-muted-foreground sm:block">{hint}</span>}
      </div>
      {children}
    </section>
  );
}

export default function Play() {
  const g = useGame();
  const [, nav] = useLocation();
  const [classId, setClassId] = useState<HeroClass['id']>('pythonmancer');
  const [loadout, setLoadout] = useState<LoadoutId>(DEFAULT_LOADOUT.pythonmancer);
  const [appearance, setAppearance] = useState<Appearance>(DEFAULT_APPEARANCE.pythonmancer);
  const [name, setName] = useState('');
  const [touchedLook, setTouchedLook] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [creating, setCreating] = useState(!g.hero);

  const kit = getLoadout(loadout);
  const stats = useMemo(() => heroStats({ classId, level: 1, equipment: kit.items }), [classId, kit]);
  const cls = HERO_CLASSES.find((c) => c.id === classId)!;

  const chooseOrigin = (id: HeroClass['id']) => {
    setClassId(id);
    setLoadout(DEFAULT_LOADOUT[id]);
    if (!touchedLook) setAppearance(DEFAULT_APPEARANCE[id]);
  };

  const begin = () => {
    g.createHero(name || NAME_IDEAS[0], classId, loadout, appearance);
    nav('/town');
  };

  if (g.hero && !creating) {
    const h = g.hero;
    return (
      <div className="min-h-[100dvh]">
        <TopNav minimal />
        <main className="mx-auto grid max-w-5xl items-center gap-10 px-5 py-10 md:grid-cols-2">
          <HeroPreview appearance={h.appearance} equipment={h.equipment} className="h-[420px] md:h-[560px]" />
          <div className="rise">
            <p className="kicker">A hero already waits</p>
            <h1 className="mt-2 font-display text-5xl font-semibold text-vellum">{h.name}</h1>
            <p className="mt-2 font-serif text-xl italic text-vellum/75">{HERO_CLASSES.find((c) => c.id === h.classId)?.name}, level {h.level}. {h.questsDone.length} of 7 rings returned.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button type="button" onClick={() => nav('/town')} className="btn-copper px-8" data-testid="button-continue">Continue <ArrowRight className="h-4 w-4" /></button>
              <button type="button" onClick={() => setConfirmReset(true)} className="btn-ghost" data-testid="button-start-over">Start over</button>
            </div>
            {confirmReset && (
              <div className="pop mt-6 rounded-[2px] border border-blood/60 bg-blood/10 p-4" role="alertdialog" aria-labelledby="reset-title">
                <p id="reset-title" className="flex items-center gap-2 font-display text-lg text-vellum"><AlertTriangle className="h-5 w-5 text-ember" /> Forget {h.name}?</p>
                <p className="mt-1 text-sm text-muted-foreground">Their gear, gold, rings and mastery will be gone from this browser. There is no undo.</p>
                <div className="mt-3 flex gap-2">
                  <button type="button" onClick={() => { g.resetSave(); setCreating(true); setConfirmReset(false); }} className="btn-copper !min-h-9 text-sm" data-testid="button-confirm-reset">Yes, begin anew</button>
                  <button type="button" onClick={() => setConfirmReset(false)} className="btn-ghost !min-h-9 text-sm" autoFocus>Keep them</button>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh]">
      <TopNav minimal />
      <main className="mx-auto grid max-w-[1400px] gap-8 px-4 pb-32 pt-6 sm:px-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-12">
        {/* Preview */}
        <div className="lg:sticky lg:top-20 lg:h-[calc(100dvh-104px)]">
          <div className="relative h-[380px] overflow-hidden sm:h-[460px] rounded-[2px] border border-copper/20 bg-[radial-gradient(ellipse_at_50%_30%,hsl(200_40%_14%),hsl(218_30%_5%)_70%)] lg:h-full">
            <HeroPreview appearance={appearance} equipment={kit.items} className="absolute inset-0" label={`Live preview of ${name || 'your hero'}`} />
            <div className="pointer-events-none absolute left-4 top-4">
              <p className="kicker">Chapter {CHAPTER.number}</p>
              <p className="font-display text-2xl text-vellum">{name || 'Unnamed'}</p>
              <p className="text-sm" style={{ color: cls.color }}>{cls.name}</p>
            </div>
            <p className="pointer-events-none absolute bottom-3 right-4 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Drag to turn</p>
            <dl className="absolute inset-x-0 bottom-0 grid grid-cols-4 gap-px border-t border-copper/20 bg-ink/80 text-center backdrop-blur sm:grid-cols-7" data-testid="stats-preview">
              {[
                ['HP', stats.maxHp], ['Aether', stats.maxMp], ['Strike', stats.attack], ['Spell', stats.spell],
                ['Defense', stats.defense], ['Crit', `${Math.round(stats.crit * 100)}%`], ['Guard', `${Math.round(stats.guard * 100)}%`],
              ].map(([k, v], i) => (
                <div key={k as string} className={`px-1 py-2 ${i > 3 ? 'hidden sm:block' : ''}`}>
                  <dt className="font-mono text-[9px] uppercase tracking-[0.18em] text-muted-foreground">{k}</dt>
                  <dd key={`${k}-${v}`} className="pop font-display text-xl text-vellum">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        {/* Choices */}
        <div className="space-y-10">
          <header className="rise">
            <p className="kicker">Before the observatory stairs</p>
            <h1 className="mt-1 font-display text-4xl font-semibold text-vellum sm:text-5xl">Who are you, traveler?</h1>
          </header>

          <Step n="I" title="Origin" hint="Shapes your stats and passive trait">
            <div className="grid gap-3" role="radiogroup" aria-label="Origin">
              {HERO_CLASSES.map((c) => {
                const on = c.id === classId;
                return (
                  <button
                    key={c.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => chooseOrigin(c.id)}
                    className={`group grid gap-1 rounded-[2px] border p-4 text-left transition sm:grid-cols-[1fr_auto] ${on ? 'border-copper bg-copper/[0.08]' : 'border-border hover:border-copper/50'}`}
                    data-testid={`button-origin-${c.id}`}
                  >
                    <div>
                      <p className="font-display text-xl" style={{ color: on ? c.color : undefined }}>{c.name}</p>
                      <p className="mt-0.5 font-serif text-[1.05rem] italic text-vellum/75">{c.tagline}</p>
                      <p className="mt-2 text-sm text-[#f3d3a8]">{c.trait}</p>
                      <p className="mt-1 text-xs text-muted-foreground">Bonus damage with {c.affinity.map((a) => TECH_LABELS[a]).join(', ')}.</p>
                    </div>
                    <div className="flex gap-4 font-mono text-xs text-muted-foreground sm:flex-col sm:gap-0.5 sm:text-right">
                      <span>{c.baseHp} HP</span><span>{c.baseMp} Aether</span><span>{c.power} power</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </Step>

          <Step n="II" title="Starting kit" hint="Your first weapon, armor and relic">
            <div className="grid gap-3 md:grid-cols-3" role="radiogroup" aria-label="Starting kit">
              {LOADOUTS.map((l) => {
                const on = l.id === loadout;
                return (
                  <button
                    key={l.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setLoadout(l.id)}
                    className={`flex flex-col rounded-[2px] border p-4 text-left transition ${on ? 'border-copper bg-copper/[0.08]' : 'border-border hover:border-copper/50'}`}
                    data-testid={`button-kit-${l.id}`}
                  >
                    <p className="font-display text-lg text-vellum">{l.name}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{l.summary}</p>
                    <ul className="mt-3 space-y-1.5 border-t border-white/5 pt-3 text-xs">
                      {(['weapon', 'armor', 'relic'] as const).map((s) => {
                        const it = getItem(l.items[s])!;
                        return (
                          <li key={s}>
                            <span className="text-vellum">{it.name}</span>
                            <span className="block font-mono text-[10px] text-copper">{statLine(it)}</span>
                          </li>
                        );
                      })}
                    </ul>
                    <p className="mt-auto pt-3 font-mono text-[11px] text-muted-foreground">{l.potions} Emberdraught / {l.ethers} Starwater</p>
                  </button>
                );
              })}
            </div>
          </Step>

          <Step n="III" title="Name">
            <label htmlFor="hero-name" className="sr-only">Hero name</label>
            <input
              id="hero-name"
              value={name}
              maxLength={24}
              onChange={(e) => setName(e.target.value)}
              placeholder="What do the townsfolk call you?"
              className="w-full rounded-[2px] border border-border bg-black/30 px-4 py-3 font-display text-2xl tracking-wider text-vellum placeholder:font-serif placeholder:text-lg placeholder:italic placeholder:tracking-normal placeholder:text-muted-foreground/70 focus:border-copper focus:outline-none"
              data-testid="input-hero-name"
            />
            <div className="mt-2 flex flex-wrap gap-2">
              {NAME_IDEAS.map((n) => (
                <button key={n} type="button" onClick={() => setName(n)} className="rounded-[2px] px-2 py-1 font-serif text-sm italic text-muted-foreground hover:bg-white/5 hover:text-vellum">{n}</button>
              ))}
            </div>
          </Step>

          <Step n="IV" title="Appearance" hint="Saved with your hero; change it later at the inn mirror">
            <AppearanceEditor value={appearance} onChange={(a) => { setAppearance(a); setTouchedLook(true); }} />
          </Step>

          <div className="sticky bottom-0 z-10 -mx-4 border-t border-copper/25 bg-ink/90 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-[2px] sm:border">
            <div className="flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-lg text-vellum">{name || NAME_IDEAS[0]}</p>
                <p className="truncate text-xs text-muted-foreground">{cls.name} / {kit.name}</p>
              </div>
              <button type="button" onClick={begin} className="btn-copper px-6 sm:px-10" data-testid="button-create-hero">
                Descend to Cinderwake <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
