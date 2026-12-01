import { useLocation } from 'wouter';
import { Crosshair, Lock, Skull, Swords } from 'lucide-react';
import { Footer, RequireHero, TopNav, art } from '@/components/game/chrome';
import { MONSTERS, TECH_LABELS, ZONES, getItem } from '@/game/data';
import { activeQuest, intentInfo, isZoneUnlocked } from '@/game/engine';
import { useGame } from '@/game/store';
import type { Intent } from '@/game/types';

/** Positions on the chart (percent) for the desktop constellation. */
const POS: Record<string, [number, number]> = {
  'syntax-shire': [16, 70],
  'terminal-tundra': [34, 28],
  'api-citadel': [55, 62],
  'render-reef': [74, 30],
  'null-void': [88, 72],
};

export default function MapPage() {
  return (
    <RequireHero>
      <MapInner />
    </RequireHero>
  );
}

function MapInner() {
  const g = useGame();
  const hero = g.hero!;
  const [, nav] = useLocation();
  const quest = activeQuest(hero);
  const fight = (id: string) => {
    g.startBattle(id);
    nav('/battle');
  };

  return (
    <div className="min-h-[100dvh]">
      <TopNav />
      <main className="mx-auto max-w-[1400px] px-4 pb-28 pt-8 sm:px-8 md:pb-16">
        <header className="rise mb-8 flex flex-wrap items-end gap-4">
          <div>
            <p className="kicker">Cartographer Ilse&rsquo;s chart</p>
            <h1 className="mt-1 font-display text-4xl font-semibold text-vellum sm:text-5xl">The wilds beyond the wall</h1>
          </div>
          {quest && (
            <p className="ml-auto flex items-center gap-2 rounded-[2px] border border-ember/40 bg-ember/10 px-3 py-2 text-sm text-vellum">
              <Crosshair className="h-4 w-4 text-ember" /> Writ: <b className="font-display tracking-wider">{quest.title}</b>
            </p>
          )}
        </header>

        {/* Constellation chart (desktop) */}
        <div className="relative mb-10 hidden h-[340px] overflow-hidden rounded-[2px] border border-copper/20 md:block" aria-hidden>
          <img src={art('keyart.jpg')} alt="" className="absolute inset-0 h-full w-full object-cover opacity-25" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent,hsl(218_30%_4%/0.9))]" />
          <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
            <polyline
              points={ZONES.map((z) => POS[z.id].join(',')).join(' ')}
              fill="none"
              stroke="#b87333"
              strokeWidth="0.25"
              strokeDasharray="1 1"
              vectorEffect="non-scaling-stroke"
              style={{ strokeWidth: 1.5 }}
            />
          </svg>
          {ZONES.map((z) => {
            const [x, y] = POS[z.id];
            const open = isZoneUnlocked(hero, z.minLevel);
            const target = quest && MONSTERS.find((m) => m.id === quest.monsterId)?.zoneId === z.id;
            return (
              <a key={z.id} href={`#zone-${z.id}`} className="absolute -translate-x-1/2 -translate-y-1/2 text-center" style={{ left: `${x}%`, top: `${y}%` }} tabIndex={-1}>
                <span className={`mx-auto block h-4 w-4 rounded-full border-2 ${target ? 'pulse-ember border-ember bg-ember' : open ? 'border-copper bg-copper/60' : 'border-muted-foreground/50 bg-transparent'}`} />
                <span className={`mt-1 block whitespace-nowrap font-display text-sm tracking-wider ${open ? 'text-vellum' : 'text-muted-foreground'}`}>{z.name}</span>
              </a>
            );
          })}
        </div>

        <div className="space-y-6">
          {ZONES.map((z, zi) => {
            const open = isZoneUnlocked(hero, z.minLevel);
            const monsters = z.monsterIds.map((id) => MONSTERS.find((m) => m.id === id)!).filter(Boolean);
            return (
              <section
                key={z.id}
                id={`zone-${z.id}`}
                className={`rise slab overflow-hidden ${open ? '' : 'opacity-70'}`}
                style={{ animationDelay: `${zi * 70}ms` }}
                aria-labelledby={`zh-${z.id}`}
              >
                <div className="grid gap-4 p-5 sm:p-6 lg:grid-cols-[300px_1fr]">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.2em]" style={{ color: z.color }}>{z.subtitle}</p>
                    <h2 id={`zh-${z.id}`} className="mt-1 flex items-center gap-2 font-display text-2xl font-semibold text-vellum">
                      {!open && <Lock className="h-4 w-4 text-muted-foreground" />}{z.name}
                    </h2>
                    <p className="mt-1 font-serif text-[1.05rem] italic text-vellum/70">{z.description}</p>
                    <p className="mt-2 text-xs text-muted-foreground">{z.techs.map((t) => TECH_LABELS[t]).join(' / ')}</p>
                    {!open && <p className="mt-3 font-mono text-[11px] uppercase tracking-wider text-ember">Opens at level {z.minLevel}. You are level {hero.level}.</p>}
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {monsters.map((m) => {
                      const isTarget = quest?.monsterId === m.id;
                      const kills = hero.defeated[m.id] ?? 0;
                      const drop = getItem(m.loot[0]?.itemId ?? '');
                      const intents = Object.keys(m.intents) as Intent[];
                      return (
                        <button
                          key={m.id}
                          type="button"
                          disabled={!open}
                          onClick={() => fight(m.id)}
                          className={`group relative flex flex-col rounded-[2px] border p-4 text-left transition disabled:cursor-not-allowed ${isTarget ? 'border-ember/70 bg-ember/[0.07] shadow-[0_0_40px_-20px_#ff7a3d]' : 'border-border bg-black/20 enabled:hover:border-copper/60'}`}
                          data-testid={`button-monster-${m.id}`}
                        >
                          {isTarget && <span className="absolute -top-2.5 left-3 bg-ember px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.2em] text-ink">Writ target</span>}
                          <div className="flex items-start gap-3">
                            <span className="mt-1 h-3 w-3 shrink-0 rounded-full" style={{ background: m.color, boxShadow: `0 0 12px ${m.color}` }} />
                            <div className="min-w-0">
                              <p className="flex items-center gap-1.5 font-display text-lg text-vellum">{m.isBoss && <Skull className="h-4 w-4 text-ember" />}{m.name}</p>
                              <p className="truncate font-mono text-[11px] text-muted-foreground">{m.title}</p>
                            </div>
                          </div>
                          <p className="mt-2 font-serif text-sm italic text-vellum/70">{m.lore}</p>
                          <div className="mt-3 flex flex-wrap gap-1">
                            {intents.map((i) => (
                              <span key={i} className="rounded-[2px] border border-white/10 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-muted-foreground">{intentInfo(i).name}</span>
                            ))}
                          </div>
                          <div className="mt-auto flex items-center gap-3 pt-3 font-mono text-[11px] text-muted-foreground">
                            <span>Lv {m.level}</span><span>{m.maxHp} HP</span>
                            {drop && <span className="truncate text-copper">{drop.name}</span>}
                            <span className="ml-auto">{kills ? `x${kills}` : ''}</span>
                          </div>
                          {open && <span className="mt-3 flex items-center gap-1.5 font-display text-sm tracking-wider text-[#f3d3a8] opacity-80 group-hover:opacity-100"><Swords className="h-4 w-4" /> Engage</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      </main>
      <Footer />
    </div>
  );
}
