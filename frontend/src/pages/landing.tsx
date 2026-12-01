import { Link } from 'wouter';
import { ChevronDown, Shield, Sparkles, Swords } from 'lucide-react';
import { TopNav, Footer, art } from '@/components/game/chrome';
import Observatory, { TOTAL_RINGS } from '@/three/Observatory';
import { CHAPTER, GAME_NAME, HERO_CLASSES, QUESTS, ZONES, getMonster } from '@/game/data';
import { ringsRestored } from '@/game/engine';
import { useGame } from '@/game/store';

const LOOP = [
  { n: 'I', t: 'Cinderwake', d: 'Take a writ from the quest board. Buy steel from the forge-wives. Sleep at the Lamplit Inn.' },
  { n: 'II', t: 'The wilds', d: 'Follow the cartographer\u2019s chart to a living bug. Each zone speaks a different set of languages.' },
  { n: 'III', t: 'The encounter', d: 'Read its tell. Strike, guard or spend Aether on a spell. Every blow is a real question.' },
  { n: 'IV', t: 'Spoils', d: 'Carry the ring and the loot home. Equip it, and watch your hero change in the lamplight.' },
];

export default function Landing() {
  const { hero } = useGame();
  const restored = hero ? ringsRestored(hero) : 0;
  return (
    <div className="min-h-[100dvh]">
      <TopNav minimal />

      {/* HERO: the observatory */}
      <section className="relative h-[calc(100dvh-56px)] min-h-[560px] overflow-hidden">
        <Observatory restored={restored} className="absolute inset-0" />
        <div className="pointer-events-none absolute inset-0 vignette" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-background via-background/70 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-6 bg-ink sm:h-10" />
        <div className="absolute inset-x-0 bottom-0 mx-auto max-w-[1400px] px-5 pb-12 sm:px-10 sm:pb-16">
          <p className="kicker rise">Chapter {CHAPTER.number} &nbsp;/&nbsp; {CHAPTER.title}</p>
          <h1 className="rise mt-3 font-display text-[clamp(3.2rem,11vw,8.5rem)] font-semibold leading-[0.85] tracking-[0.08em] text-vellum" style={{ animationDelay: '.1s' }} data-testid="text-logo">
            {GAME_NAME}
          </h1>
          <p className="rise mt-5 max-w-xl font-serif text-xl leading-snug text-vellum/85 sm:text-2xl" style={{ animationDelay: '.2s' }}>
            Above Cinderwake the great copper astrolabe hangs cracked. Each ring it lost fell into the wilds as a living bug.
            <span className="text-[#f3d3a8]"> Every blow you land is a real programming question.</span>
          </p>
          <div className="rise mt-8 flex flex-wrap items-center gap-3" style={{ animationDelay: '.3s' }}>
            {hero ? (
              <>
                <Link href="/town" className="btn-copper px-8" data-testid="button-continue">Continue as {hero.name}</Link>
                <Link href="/play" className="btn-ghost" data-testid="button-new">New hero</Link>
              </>
            ) : (
              <Link href="/play" className="btn-copper px-10" data-testid="button-play">Begin the chapter</Link>
            )}
            <span className="ml-1 font-mono text-[11px] text-muted-foreground">{restored} / {TOTAL_RINGS} rings restored</span>
          </div>
        </div>
        <a href="#loop" className="absolute bottom-4 right-5 hidden items-center gap-1 text-xs text-muted-foreground hover:text-vellum sm:flex">
          Drag the sky to look around <ChevronDown className="h-4 w-4" />
        </a>
      </section>

      {/* LOOP */}
      <section id="loop" className="mx-auto max-w-[1200px] px-5 py-20 sm:px-10 sm:py-28">
        <p className="kicker">How an evening in Cinderwake goes</p>
        <h2 className="mt-2 max-w-2xl font-display text-4xl font-semibold text-vellum sm:text-5xl">Town. Quest. Encounter. Spoils. Again.</h2>
        <ol className="mt-12 grid gap-px overflow-hidden rounded-[2px] border border-copper/20 bg-copper/20 md:grid-cols-4">
          {LOOP.map((s) => (
            <li key={s.n} className="bg-background p-6">
              <span className="font-display text-3xl text-copper">{s.n}</span>
              <h3 className="mt-3 font-display text-xl text-vellum">{s.t}</h3>
              <p className="mt-2 text-muted-foreground">{s.d}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* A BLOW */}
      <section className="relative overflow-hidden border-y border-copper/15">
        <img src={art('arena.jpg')} alt="" className="absolute inset-0 h-full w-full object-cover opacity-30" loading="lazy" />
        <div className="absolute inset-0 bg-gradient-to-r from-background via-background/90 to-background/40" />
        <div className="relative mx-auto grid max-w-[1200px] items-center gap-12 px-5 py-20 sm:px-10 lg:grid-cols-2">
          <div>
            <p className="kicker">Readable tells</p>
            <h2 className="mt-2 font-display text-4xl font-semibold text-vellum">It shows you what it means to do.</h2>
            <p className="mt-4 max-w-lg text-lg text-muted-foreground">
              A bug that draws ember into its core is winding up. Next turn it lands a blow twice as hard. Guard, and your origin decides how much of it you shrug off. Or strike first and hope your answer is clean.
            </p>
            <ul className="mt-6 space-y-3">
              <li className="flex gap-3"><Swords className="mt-1 h-5 w-5 shrink-0 text-copper" /><span><b className="font-display tracking-wider text-vellum">Strike</b> uses your weapon and a concept check. A wrong answer still grazes.</span></li>
              <li className="flex gap-3"><Shield className="mt-1 h-5 w-5 shrink-0 text-copper" /><span><b className="font-display tracking-wider text-vellum">Guard</b> blunts the next blow and steadies a little Aether.</span></li>
              <li className="flex gap-3"><Sparkles className="mt-1 h-5 w-5 shrink-0 text-star" /><span><b className="font-display tracking-wider text-vellum">Spells</b> cost Aether: fill the missing code, order scattered lines, or trace what a program prints.</span></li>
            </ul>
          </div>
          <div className="slab slab-rivets p-6 sm:p-8">
            <div className="flex items-center gap-2">
              <span className="pulse-ember h-2 w-2 rounded-full bg-ember" />
              <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-ember">Winding up</span>
            </div>
            <p className="mt-2 font-serif text-lg italic text-vellum/80">Merge Conflict Golem draws in, its core glowing ember-hot. Something heavy is coming.</p>
            <div className="hairline my-5" />
            <p className="font-serif text-xl text-vellum">Which command shows commits on your branch that are not yet on main?</p>
            <div className="mt-4 grid gap-2">
              {['git log main..HEAD', 'git diff HEAD main', 'git status --ahead', 'git show main'].map((o, i) => (
                <div key={o} className={`flex items-center gap-3 rounded-[2px] border p-2.5 font-mono text-sm ${i === 0 ? 'border-copper/70 bg-copper/10 text-[#f3d3a8]' : 'border-border text-muted-foreground'}`}>
                  <span className="grid h-5 w-5 place-items-center rounded-full border border-current text-[10px]">{i + 1}</span>{o}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ORIGINS */}
      <section className="mx-auto max-w-[1200px] px-5 py-20 sm:px-10 sm:py-28">
        <p className="kicker">Three origins</p>
        <h2 className="mt-2 font-display text-4xl font-semibold text-vellum sm:text-5xl">Who walked up the observatory steps?</h2>
        <div className="mt-10 grid gap-8 lg:grid-cols-[1.2fr_1fr_1fr]">
          {HERO_CLASSES.map((c, i) => (
            <article key={c.id} className={`border-t pt-5 ${i === 0 ? 'lg:pr-8' : ''}`} style={{ borderColor: `${c.color}66` }}>
              <p className="font-mono text-[11px] uppercase tracking-[0.2em]" style={{ color: c.color }}>Origin {i + 1}</p>
              <h3 className="mt-1 font-display text-3xl text-vellum">{c.name}</h3>
              <p className="mt-2 font-serif text-lg italic text-vellum/75">{c.tagline}</p>
              <p className="mt-3 text-sm text-muted-foreground">{c.trait}</p>
            </article>
          ))}
        </div>
      </section>

      {/* THE SEVEN RINGS */}
      <section className="relative overflow-hidden">
        <img src={art('keyart.jpg')} alt="" className="absolute inset-0 h-full w-full object-cover opacity-40" loading="lazy" />
        <div className="absolute inset-0 bg-gradient-to-b from-background via-background/60 to-background" />
        <div className="relative mx-auto max-w-[1200px] px-5 py-24 sm:px-10">
          <p className="kicker">The chapter</p>
          <h2 className="mt-2 font-display text-4xl font-semibold text-vellum sm:text-5xl">Seven rings. Seven writs.</h2>
          <ol className="mt-10 grid gap-x-10 gap-y-6 sm:grid-cols-2">
            {QUESTS.map((q, i) => (
              <li key={q.id} className="flex gap-4">
                <span className={`mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-full border font-display ${i < restored ? 'border-copper bg-copper text-ink' : 'border-copper/40 text-copper'}`}>{i + 1}</span>
                <div>
                  <h3 className="font-display text-xl text-vellum">{q.title}</h3>
                  <p className="text-sm text-muted-foreground">{q.giver} &middot; {getMonster(q.monsterId)?.name}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ZONES */}
      <section className="mx-auto max-w-[1200px] px-5 py-20 sm:px-10">
        <p className="kicker">The wilds beyond the wall</p>
        <div className="mt-6 divide-y divide-copper/15 border-y border-copper/15">
          {ZONES.map((z) => (
            <div key={z.id} className="grid gap-1 py-5 sm:grid-cols-[220px_1fr_auto] sm:items-baseline sm:gap-6">
              <h3 className="font-display text-2xl text-vellum">{z.name}</h3>
              <p className="text-muted-foreground">{z.description}</p>
              <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-copper">from level {z.minLevel}</span>
            </div>
          ))}
        </div>
        <div className="mt-16 flex flex-col items-center text-center">
          <p className="max-w-xl font-serif text-2xl italic text-vellum/85">The sky will compile again. Someone just has to climb the stairs.</p>
          <Link href={hero ? '/town' : '/play'} className="btn-copper mt-8 px-12" data-testid="button-play-bottom">{hero ? 'Return to Cinderwake' : 'Make your hero'}</Link>
        </div>
      </section>
      <Footer />
    </div>
  );
}
