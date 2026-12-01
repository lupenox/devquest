import { useLocation } from 'wouter';
import { Lock, Trophy, Skull } from 'lucide-react';
import { TopNav, Footer, Logo, art } from '@/components/game/chrome';
import Planet from '@/three/Planet';
import { ACHIEVEMENTS, CHALLENGES, HERO_CLASSES, MONSTERS, SKILLS, TECH_LABELS, ZONES } from '@/game/data';
import { useGame } from '@/game/store';
import type { TechSlug } from '@/game/types';

const SKILL_SNIPPETS: Record<string, string> = {
  strike: 'answer = options[2]   # concept check',
  'fill-blade': 'for x in ___(10):\n    yield x',
  'parsons-combo': '3: return total\n1: total = 0\n2: for n in nums: total += n',
  'trace-sight': 'a = [1, 2]; b = a; b.append(3)\n# len(a) == ?',
};

export default function Landing() {
  const [, nav] = useLocation();
  const { hero } = useGame();
  const count = (t: TechSlug) => CHALLENGES.filter((c) => c.tech === t).length;

  return (
    <div className="min-h-[100dvh]">
      <TopNav />
      {/* HERO */}
      <section className="relative overflow-hidden border-b-2 border-[#c79a2c]/50">
        <img src={art('backdrop.jpg')} alt="" className="absolute inset-0 h-full w-full object-cover opacity-55" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_10%,hsl(200_40%_4%/0.9)_75%)]" />
        <Planet ambient className="absolute left-1/2 top-[38%] h-[560px] w-[560px] -translate-x-1/2 -translate-y-1/2 opacity-70 pointer-events-none" />
        <img src={art('hero-mage.png')} alt="Pythonmancer" className="float-y pointer-events-none absolute bottom-0 left-[-6%] hidden h-[92%] max-h-[720px] lg:block xl:left-0 drop-shadow-[0_0_40px_hsl(172_90%_40%/0.35)]" />
        <img src={art('hero-knight.png')} alt="Kernel Knight" className="float-y pointer-events-none absolute bottom-0 right-[-6%] hidden h-[95%] max-h-[740px] lg:block xl:right-0 drop-shadow-[0_0_40px_hsl(354_90%_40%/0.4)]" style={{ animationDelay: '1.5s' }} />
        <div className="relative mx-auto flex min-h-[86dvh] max-w-3xl flex-col items-center justify-center px-6 py-16 text-center">
          <div className="rise"><Logo size="lg" /></div>
          <p className="rise mt-6 font-serif text-xl sm:text-3xl font-black tracking-wide text-[#fff3dc]" style={{ animationDelay: '.15s' }}>
            COMPILING MAGIC. ENDLESS BUGS.
          </p>
          <p className="rise mt-2 text-sm sm:text-base uppercase tracking-[0.25em] text-muted-foreground" style={{ animationDelay: '.25s' }}>
            Debuggers needed on the planet of runtime evil
          </p>
          <div className="rise mt-10 flex flex-col sm:flex-row gap-6" style={{ animationDelay: '.4s' }}>
            <button className="ornate-btn px-10 py-3.5 text-xl" onClick={() => nav('/play')} data-testid="button-play-free">
              {hero ? 'Continue Quest' : 'Play Free'}
            </button>
            <button className="ornate-btn teal px-10 py-3.5 text-xl" onClick={() => nav('/play')} data-testid="button-create-hero">
              Create Hero
            </button>
          </div>
          <div className="rise mt-14 max-w-xl" style={{ animationDelay: '.55s' }}>
            <h2 className="font-serif text-lg font-black tracking-widest">LORE AWAITS</h2>
            <p className="mt-2 text-muted-foreground">
              A turn-based RPG where every attack is a real programming challenge. {CHALLENGES.length} spells, 17 technologies, one Legacy Monolith that has never been refactored.
            </p>
          </div>
        </div>
      </section>

      {/* LORE */}
      <section className="mx-auto grid max-w-6xl gap-10 px-6 py-24 md:grid-cols-[1.1fr_1fr] items-center">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-xeno">Chapter 0 / The Crash</p>
          <h2 className="gold-text mt-2 font-serif text-4xl sm:text-5xl font-black leading-tight">The planet Xeno-7 shipped on a Friday.</h2>
          <div className="mt-6 space-y-4 text-lg text-[#d9d2c0]">
            <p>Nobody wrote tests. By Monday the bugs had grown teeth. Slimes made of mixed tabs and spaces. A golem stitched from two branches that refused to merge. Something in the void that reads memory it does not own.</p>
            <p>Swords do nothing here. The only weapon that works is <span className="icode">understanding</span>. Answer correctly and your spell lands. Guess, and it fizzles in a cloud of compile errors.</p>
          </div>
        </div>
        <div className="panel panel-corners p-5 font-mono text-sm">
          <p className="text-muted-foreground">$ xenocode --status</p>
          <p className="mt-2 text-[#ff8a8f]">ERROR: 9 hostile processes detected</p>
          {MONSTERS.slice(0, 6).map((m) => (
            <p key={m.id} className="text-muted-foreground">
              <span style={{ color: m.color }}>pid {String(m.level * 1137).padStart(5, '0')}</span> {m.name.toLowerCase().replace(/ /g, '_')}
            </p>
          ))}
          <p className="mt-2 text-xeno">&gt; awaiting hero input_</p>
        </div>
      </section>

      {/* SKILLS */}
      <section className="border-y border-border bg-ink/60 py-24">
        <div className="mx-auto max-w-6xl px-6">
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-xeno">The Spellbook</p>
          <h2 className="gold-text font-serif text-4xl font-black">Four ways to hit a bug</h2>
          <div className="mt-10 grid gap-5 md:grid-cols-2">
            {SKILLS.map((s, i) => (
              <div key={s.id} className={`panel p-5 ${i % 2 ? 'md:translate-y-8' : ''}`}>
                <div className="flex items-baseline justify-between">
                  <h3 className="font-serif text-2xl font-black text-gold">{s.name}</h3>
                  <span className="font-mono text-xs text-[#8fe6ff]">{s.mpCost} MP / x{s.multiplier}</span>
                </div>
                <p className="mt-1 text-muted-foreground">{s.description}</p>
                <pre className="code-block mt-4 p-3 text-xs whitespace-pre-wrap">{SKILL_SNIPPETS[s.id]}</pre>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ZONES */}
      <section className="mx-auto max-w-6xl px-6 py-24">
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-xeno">Bestiary</p>
        <h2 className="gold-text font-serif text-4xl font-black">Five realms. Ten bugs. One monolith.</h2>
        <div className="mt-10 space-y-4">
          {ZONES.map((z, i) => (
            <div key={z.id} className="panel grid gap-4 overflow-hidden p-5 md:grid-cols-[240px_1fr]" style={{ borderLeft: `4px solid ${z.color}` }}>
              <div>
                <p className="font-mono text-[11px] text-muted-foreground">REALM {i + 1} / LV {z.minLevel}+</p>
                <h3 className="font-serif text-2xl font-black" style={{ color: z.color }}>{z.name}</h3>
                <p className="text-xs uppercase tracking-widest text-muted-foreground">{z.subtitle}</p>
              </div>
              <div>
                <p className="text-[#d9d2c0]">{z.description}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {z.monsterIds.map((id) => {
                    const m = MONSTERS.find((x) => x.id === id)!;
                    return (
                      <span key={id} className="flex items-center gap-2 rounded-sm border border-border bg-black/40 px-2.5 py-1 text-sm">
                        {m.isBoss ? <Skull className="h-3.5 w-3.5 text-destructive" /> : <span className="h-2 w-2 rotate-45" style={{ background: m.color }} />}
                        {m.name} <span className="text-[11px] text-muted-foreground">Lv{m.level}</span>
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CLASSES */}
      <section className="relative overflow-hidden border-y-2 border-[#c79a2c]/40 py-24">
        <div className="absolute inset-0 bg-[linear-gradient(120deg,hsl(354_70%_18%/0.6),transparent_60%)]" />
        <div className="relative mx-auto max-w-6xl px-6">
          <h2 className="gold-text font-serif text-4xl font-black">Choose your class</h2>
          <div className="mt-10 grid gap-6 lg:grid-cols-[1.3fr_1fr_1fr]">
            {HERO_CLASSES.map((c) => (
              <div key={c.id} className="panel p-6" style={{ boxShadow: `inset 0 3px 0 ${c.color}` }}>
                <h3 className="font-serif text-2xl font-black" style={{ color: c.color }}>{c.name}</h3>
                <p className="mt-1 text-[#d9d2c0]">{c.tagline}</p>
                <dl className="mt-4 grid grid-cols-3 gap-2 font-mono text-xs">
                  <div><dt className="text-muted-foreground">HP</dt><dd className="text-lg text-[#ff8a8f]">{c.baseHp}</dd></div>
                  <div><dt className="text-muted-foreground">MP</dt><dd className="text-lg text-[#8fe6ff]">{c.baseMp}</dd></div>
                  <div><dt className="text-muted-foreground">PWR</dt><dd className="text-lg text-gold">{c.power}</dd></div>
                </dl>
                <p className="mt-3 text-xs text-muted-foreground">Affinity: {c.affinity.map((a) => TECH_LABELS[a]).join(', ')}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TECH */}
      <section className="mx-auto max-w-6xl px-6 py-24">
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-xeno">Learning tracks</p>
        <h2 className="gold-text font-serif text-4xl font-black">17 schools of magic</h2>
        <p className="mt-2 max-w-2xl text-muted-foreground">Every challenge comes from the XenoCode curriculum. Correct answers grant mastery XP in that technology, just like a track.</p>
        <div className="mt-8 flex flex-wrap gap-2.5">
          {(Object.keys(TECH_LABELS) as TechSlug[]).map((t, i) => (
            <span key={t} className="rise flex items-baseline gap-2 border border-gold/30 bg-gold/5 px-4 py-2 font-serif text-lg font-bold hover:border-gold hover:bg-gold/15 transition" style={{ animationDelay: `${i * 30}ms` }}>
              {TECH_LABELS[t]} <span className="font-mono text-[11px] text-xeno">{count(t)}</span>
            </span>
          ))}
        </div>
      </section>

      {/* ACHIEVEMENTS */}
      <section className="mx-auto max-w-6xl px-6 pb-12">
        <h2 className="gold-text font-serif text-4xl font-black">Trophies of the realm</h2>
        <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-5">
          {ACHIEVEMENTS.map((a) => (
            <div key={a.id} className="panel p-4 text-center">
              <Trophy className="mx-auto h-6 w-6 text-gold" />
              <p className="mt-2 font-serif font-bold">{a.name}</p>
              <p className="text-xs text-muted-foreground">{a.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-4xl px-6 py-20 text-center">
        <Lock className="mx-auto h-8 w-8 text-destructive" />
        <h2 className="mt-3 font-serif text-3xl sm:text-4xl font-black">The Legacy Monolith is waiting at level 6.</h2>
        <p className="mt-2 text-muted-foreground">Ten thousand lines. Zero tests. Bring every concept you have.</p>
        <button className="ornate-btn mt-8 px-12 py-4 text-xl" onClick={() => nav('/play')} data-testid="button-cta-play">Begin the Quest</button>
      </section>
      <Footer />
    </div>
  );
}
