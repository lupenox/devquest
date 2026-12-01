import { Link } from 'wouter';
import { Footer, RequireHero, SectionHead, TopNav } from '@/components/game/chrome';
import { EquipmentPanel } from '@/components/game/equipment';
import HeroPreview from '@/three/HeroPreview';
import { TOTAL_RINGS } from '@/three/Observatory';
import { ACHIEVEMENTS, TECH_LABELS, getHeroClass, getLoadout } from '@/game/data';
import { levelTitle, ringsRestored, techLevel } from '@/game/engine';
import { useGame } from '@/game/store';
import type { TechSlug } from '@/game/types';

export default function HeroPage() {
  return (
    <RequireHero>
      <HeroInner />
    </RequireHero>
  );
}

function HeroInner() {
  const g = useGame();
  const hero = g.hero!;
  const s = g.stats!;
  const cls = getHeroClass(hero.classId);
  const techs = (Object.keys(TECH_LABELS) as TechSlug[]).map((t) => [t, hero.techXp[t] ?? 0] as const).sort((a, b) => b[1] - a[1]);
  const answered = hero.stats.correct + hero.stats.wrong;
  return (
    <div className="min-h-[100dvh]">
      <TopNav />
      <main className="mx-auto grid max-w-[1400px] gap-8 px-4 pb-28 pt-6 sm:px-8 md:pb-16 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="lg:sticky lg:top-20 lg:self-start">
          <div className="relative overflow-hidden rounded-[2px] border border-copper/20 bg-[radial-gradient(ellipse_at_50%_30%,hsl(200_40%_14%),hsl(218_30%_5%)_70%)]">
            <HeroPreview appearance={hero.appearance} equipment={hero.equipment} className="h-[400px] sm:h-[520px] lg:h-[calc(100dvh-220px)]" />
            <div className="pointer-events-none absolute left-4 top-4">
              <p className="kicker">{cls.name} / {getLoadout(hero.loadout).name}</p>
              <h1 className="font-display text-4xl font-semibold text-vellum" data-testid="text-hero-name-sheet">{hero.name}</h1>
              <p className="font-serif text-lg italic text-vellum/75">Level {hero.level}, {levelTitle(hero.level)}</p>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-4 gap-px overflow-hidden rounded-[2px] border border-copper/20 bg-copper/20 text-center">
            {[['XP', `${hero.xp}/${g.xpToNext}`], ['Rings', `${ringsRestored(hero)}/${TOTAL_RINGS}`], ['Won', hero.stats.battlesWon], ['Fell', hero.stats.battlesLost]].map(([k, v]) => (
              <div key={k as string} className="bg-background py-2"><p className="font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground">{k}</p><p className="font-display text-lg text-vellum">{v}</p></div>
            ))}
          </div>
        </div>

        <div className="space-y-8">
          <section className="slab p-5 sm:p-6">
            <SectionHead kicker="Measured in the lamplight" title="Attributes" />
            <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4">
              {[['Max HP', s.maxHp], ['Aether', s.maxMp], ['Strike', s.attack], ['Spell', s.spell], ['Defense', s.defense], ['Critical', `${Math.round(s.crit * 100)}%`], ['Guard', `${Math.round(s.guard * 100)}%`], ['Accuracy', answered ? `${Math.round((hero.stats.correct / answered) * 100)}%` : '--']].map(([k, v]) => (
                <div key={k as string} className="border-l border-copper/30 pl-3"><dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">{k}</dt><dd className="font-display text-2xl text-vellum">{v}</dd></div>
              ))}
            </dl>
            <p className="mt-4 text-sm text-[#f3d3a8]">{cls.trait}</p>
          </section>

          <section className="slab p-5 sm:p-6">
            <SectionHead kicker="Worn and carried" title="Equipment" />
            <EquipmentPanel />
          </section>

          <section className="slab p-5 sm:p-6">
            <SectionHead kicker="What you have learned" title="Mastery" right={<span className="font-mono text-xs text-muted-foreground">{hero.mastered.length} questions mastered</span>} />
            <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
              {techs.map(([t, xp]) => {
                const lvl = techLevel(xp);
                const pct = ((xp % 60) / 60) * 100;
                const aff = cls.affinity.includes(t);
                return (
                  <li key={t} className={xp ? '' : 'opacity-50'}>
                    <div className="flex items-baseline justify-between text-sm">
                      <span className="text-vellum">{TECH_LABELS[t]}{aff && <span className="ml-2 font-mono text-[9px] uppercase tracking-wider text-copper">affinity</span>}</span>
                      <span className="font-mono text-[11px] text-muted-foreground">rank {lvl} / {xp} xp</span>
                    </div>
                    <div className="mt-1 h-1 overflow-hidden bg-black/50"><div className="h-full bg-gradient-to-r from-copper to-star" style={{ width: `${pct}%` }} /></div>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="slab p-5 sm:p-6">
            <SectionHead kicker="Spoken of in Cinderwake" title="Honors" />
            <ul className="grid gap-2 sm:grid-cols-2">
              {ACHIEVEMENTS.map((a) => {
                const got = hero.achievements.includes(a.id);
                return (
                  <li key={a.id} className={`flex items-start gap-3 rounded-[2px] border p-3 ${got ? 'border-copper/50 bg-copper/[0.06]' : 'border-border opacity-55'}`}>
                    <span className={`mt-1 h-3 w-3 shrink-0 rotate-45 border ${got ? 'border-copper bg-copper' : 'border-muted-foreground'}`} />
                    <div><p className="font-display text-vellum">{a.name}</p><p className="text-xs text-muted-foreground">{a.description}</p></div>
                  </li>
                );
              })}
            </ul>
          </section>
          <p className="text-sm text-muted-foreground">Want a different life? <Link href="/play" className="text-copper underline-offset-4 hover:underline">Start over from the creator</Link>.</p>
        </div>
      </main>
      <Footer />
    </div>
  );
}
