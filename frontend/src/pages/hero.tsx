import { useState } from 'react';
import { useLocation } from 'wouter';
import { Coffee, Coins, FlaskConical, Lock, Trophy } from 'lucide-react';
import { TopNav, Bar, PageTitle, RequireHero, Footer } from '@/components/game/chrome';
import { ACHIEVEMENTS, CHALLENGES, MONSTERS, TECH_LABELS, ZONES, getHeroClass } from '@/game/data';
import { levelTitle, techLevel } from '@/game/engine';
import { useGame } from '@/game/store';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';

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
  const cls = getHeroClass(hero.classId);
  const [, nav] = useLocation();
  const [confirm, setConfirm] = useState(false);
  const accuracy = hero.stats.correct + hero.stats.wrong ? Math.round((hero.stats.correct / (hero.stats.correct + hero.stats.wrong)) * 1000) / 10 : 0;
  const masteredPct = (hero.mastered.length / CHALLENGES.length) * 100;

  return (
    <div className="min-h-[100dvh]">
      <TopNav />
      <main className="mx-auto max-w-6xl px-5 py-10">
        <PageTitle kicker="Character Sheet" title={hero.name}>
          <p className="text-muted-foreground">Level {hero.level} {cls.name} / <span className="text-gold">{levelTitle(hero.level)}</span></p>
        </PageTitle>
        <div className="grid gap-5 lg:grid-cols-[360px_1fr]">
          <div className="space-y-5">
            <section className="panel panel-corners p-5">
              <div className="space-y-2">
                <Bar label="HP" value={hero.hp} max={g.maxHp} color="#e2484f" tall />
                <Bar label="MP" value={hero.mp} max={g.maxMp} color="#3fd7ff" tall />
                <Bar label="XP" value={hero.xp} max={g.xpToNext} color="#ffd34d" tall />
              </div>
              <div className="mt-5 grid grid-cols-3 gap-2 text-center">
                <Inv icon={<Coins className="h-5 w-5 text-gold" />} n={hero.gold} label="Gold" />
                <Inv icon={<FlaskConical className="h-5 w-5 text-[#ff8a8f]" />} n={hero.potions} label="Potions" />
                <Inv icon={<Coffee className="h-5 w-5 text-[#8fe6ff]" />} n={hero.ethers} label="Ethers" />
              </div>
            </section>
            <section className="panel p-5">
              <p className="font-serif text-sm font-bold uppercase tracking-widest text-gold">Spells mastered</p>
              <p className="mt-1 font-serif text-4xl font-black" data-testid="text-mastered">{hero.mastered.length}<span className="text-lg text-muted-foreground"> / {CHALLENGES.length}</span></p>
              <Bar value={hero.mastered.length} max={CHALLENGES.length} color="#3fe8cf" className="mt-2" />
              <p className="mt-1 text-xs text-muted-foreground">{masteredPct.toFixed(1)}% of the curriculum</p>
              <dl className="mt-5 grid grid-cols-2 gap-3 font-mono text-sm">
                <Stat k="Battles won" v={hero.stats.battlesWon} />
                <Stat k="Battles lost" v={hero.stats.battlesLost} />
                <Stat k="Correct" v={hero.stats.correct} />
                <Stat k="Wrong" v={hero.stats.wrong} />
                <Stat k="Accuracy" v={`${accuracy}%`} />
                <Stat k="Best combo" v={`${hero.stats.bestCombo}x`} />
              </dl>
            </section>
            <section className="panel p-5">
              <p className="font-serif text-sm font-bold uppercase tracking-widest text-gold">Bestiary</p>
              <ul className="mt-2 space-y-1 text-sm">
                {MONSTERS.map((m) => (
                  <li key={m.id} className="flex justify-between">
                    <span style={{ color: hero.defeated[m.id] ? m.color : undefined }} className={hero.defeated[m.id] ? '' : 'text-muted-foreground/50'}>{hero.defeated[m.id] ? m.name : '???'}</span>
                    <span className="font-mono text-muted-foreground">x{hero.defeated[m.id] ?? 0}</span>
                  </li>
                ))}
              </ul>
            </section>
            <button onClick={() => setConfirm(true)} className="w-full rounded border border-destructive/50 py-2 text-sm text-destructive transition hover:bg-destructive/10" data-testid="button-reset">
              Delete hero (rm -rf save)
            </button>
          </div>

          <div className="space-y-5">
            <section className="panel p-5">
              <p className="font-serif text-sm font-bold uppercase tracking-widest text-gold">Technology mastery</p>
              <div className="mt-4 space-y-6">
                {ZONES.slice(0, 4).map((z) => (
                  <div key={z.id}>
                    <p className="text-xs uppercase tracking-widest" style={{ color: z.color }}>{z.subtitle}</p>
                    <div className="mt-2 grid gap-x-6 gap-y-2 sm:grid-cols-2">
                      {z.techs.map((t) => {
                        const xp = hero.techXp[t] ?? 0;
                        const lv = techLevel(xp);
                        const total = CHALLENGES.filter((c) => c.tech === t).length;
                        const done = CHALLENGES.filter((c) => c.tech === t && hero.mastered.includes(c.id)).length;
                        return (
                          <div key={t} data-testid={`row-tech-${t}`}>
                            <div className="flex items-baseline justify-between text-sm">
                              <span className={xp ? 'font-bold' : 'text-muted-foreground'}>{TECH_LABELS[t]}</span>
                              <span className="font-mono text-[11px] text-muted-foreground">Lv{lv} / {xp % 60}/60 / {done}/{total}</span>
                            </div>
                            <Bar value={xp % 60} max={60} color={z.color} />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </section>
            <section className="panel p-5">
              <p className="font-serif text-sm font-bold uppercase tracking-widest text-gold">Achievements {hero.achievements.length} / {ACHIEVEMENTS.length}</p>
              <div className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-3">
                {ACHIEVEMENTS.map((a) => {
                  const got = hero.achievements.includes(a.id);
                  return (
                    <div key={a.id} className={`rounded border p-3 ${got ? 'border-gold/70 bg-gold/10' : 'border-border opacity-50'}`} data-testid={`card-achievement-${a.id}`}>
                      {got ? <Trophy className="h-5 w-5 text-gold" /> : <Lock className="h-5 w-5 text-muted-foreground" />}
                      <p className="mt-1 font-serif font-bold">{a.name}</p>
                      <p className="text-xs text-muted-foreground">{a.description}</p>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        </div>
      </main>
      <Footer />
      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent className="border-destructive/60 bg-card">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-serif text-2xl">Delete {hero.name}?</AlertDialogTitle>
            <AlertDialogDescription>Level, gold, mastery and achievements will be wiped from this browser. There is no git reflog for this.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-reset">Keep my hero</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => { g.resetSave(); nav('/play'); }} data-testid="button-confirm-reset">
              Delete forever
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function Inv({ icon, n, label }: { icon: React.ReactNode; n: number; label: string }) {
  return (
    <div className="rounded border border-border bg-black/30 p-2">
      <div className="flex justify-center">{icon}</div>
      <p className="font-mono text-lg font-bold">{n}</p>
      <p className="text-[10px] uppercase text-muted-foreground">{label}</p>
    </div>
  );
}

function Stat({ k, v }: { k: string; v: number | string }) {
  return (
    <div>
      <dt className="text-[10px] uppercase text-muted-foreground">{k}</dt>
      <dd className="text-lg">{v}</dd>
    </div>
  );
}
