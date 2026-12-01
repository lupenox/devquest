import { useMemo, useState } from 'react';
import { useLocation } from 'wouter';
import { Lock, Skull, Swords } from 'lucide-react';
import { TopNav, PageTitle, RequireHero } from '@/components/game/chrome';
import Planet, { type PlanetMarker } from '@/three/Planet';
import { MONSTERS, TECH_LABELS, ZONES } from '@/game/data';
import { isZoneUnlocked } from '@/game/engine';
import { useGame } from '@/game/store';

const COORDS: [number, number][] = [[25, -20], [55, 60], [-10, 140], [-35, -110], [-60, 30]];

export default function MapPage() {
  return (
    <RequireHero>
      <MapInner />
    </RequireHero>
  );
}

function MapInner() {
  const { hero, startBattle, battle } = useGame();
  const [, nav] = useLocation();
  const [sel, setSel] = useState(ZONES[0].id);
  const markers = useMemo<PlanetMarker[]>(
    () => ZONES.map((z, i) => ({ id: z.id, color: z.color, lat: COORDS[i][0], lon: COORDS[i][1], locked: !isZoneUnlocked(hero!, z.minLevel) })),
    [hero],
  );
  const zone = ZONES.find((z) => z.id === sel)!;
  const unlocked = isZoneUnlocked(hero!, zone.minLevel);

  const fight = (id: string) => {
    startBattle(id);
    nav('/battle');
  };

  return (
    <div className="min-h-[100dvh]">
      <TopNav />
      <main className="mx-auto max-w-6xl px-5 py-8">
        <PageTitle kicker="Planet Xeno-7" title="World Map">
          <p className="text-muted-foreground">Drag the planet. Click a beacon. Pick your bug.</p>
        </PageTitle>
        {battle && !['victory', 'defeat', 'fled'].includes(battle.phase) && (
          <button onClick={() => nav('/battle')} className="pop mb-4 w-full rounded border border-destructive bg-destructive/15 p-3 text-left text-sm" data-testid="button-resume-battle">
            A battle is still raging. Return to it.
          </button>
        )}
        <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
          <div className="relative">
            <Planet markers={markers} selected={sel} onSelect={setSel} className="h-[340px] sm:h-[480px] w-full" />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {ZONES.map((z) => {
                const lock = !isZoneUnlocked(hero!, z.minLevel);
                return (
                  <button key={z.id} onClick={() => setSel(z.id)} className={`flex items-center gap-1.5 rounded-sm border px-2.5 py-1 text-xs font-bold transition ${sel === z.id ? 'border-gold bg-gold/15' : 'border-border hover:border-gold/50'}`} data-testid={`button-zone-${z.id}`}>
                    {lock ? <Lock className="h-3 w-3 text-muted-foreground" /> : <span className="h-2 w-2 rotate-45" style={{ background: z.color }} />}
                    {z.name}
                  </button>
                );
              })}
            </div>
          </div>
          <section key={zone.id} className="panel panel-corners rise p-6" style={{ borderTop: `3px solid ${zone.color}` }}>
            <p className="font-mono text-xs text-muted-foreground">{zone.subtitle.toUpperCase()} / LV {zone.minLevel}+</p>
            <h2 className="font-serif text-3xl font-black" style={{ color: zone.color }} data-testid="text-zone-name">{zone.name}</h2>
            <p className="mt-2 text-[#d9d2c0]">{zone.description}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {zone.techs.map((t) => <span key={t} className="icode">{TECH_LABELS[t]}</span>)}
            </div>
            {!unlocked ? (
              <div className="mt-6 rounded border border-dashed border-border p-6 text-center">
                <Lock className="mx-auto h-8 w-8 text-muted-foreground" />
                <p className="mt-2 font-serif text-lg font-bold">Sealed by a firewall</p>
                <p className="text-sm text-muted-foreground">Reach level {zone.minLevel} to pass. You are level {hero!.level}.</p>
              </div>
            ) : (
              <div className="mt-6 space-y-3">
                {zone.monsterIds.map((id, i) => {
                  const m = MONSTERS.find((x) => x.id === id)!;
                  const wins = hero!.defeated[id] ?? 0;
                  return (
                    <div key={id} className="rise flex items-center gap-4 rounded border border-border bg-black/30 p-3" style={{ animationDelay: `${i * 80}ms` }}>
                      <div className="grid h-12 w-12 shrink-0 place-items-center rounded-full border-2" style={{ borderColor: m.color, background: `radial-gradient(circle, ${m.color}55, transparent)` }}>
                        {m.isBoss ? <Skull className="h-6 w-6" style={{ color: m.color }} /> : <span className="font-mono text-sm font-bold" style={{ color: m.color }}>{m.level}</span>}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-serif text-lg font-black leading-tight">{m.name}</p>
                        <p className="truncate font-mono text-[11px] text-muted-foreground">{m.title}</p>
                        <p className="text-xs text-muted-foreground">HP {m.maxHp} / ATK {m.attack} / {m.xpReward} XP / {m.goldReward}g{wins ? ` / slain x${wins}` : ''}</p>
                      </div>
                      <button onClick={() => fight(id)} className="ornate-btn mx-3 flex items-center gap-1.5 px-4 py-2 text-sm" data-testid={`button-fight-${id}`}>
                        <Swords className="h-4 w-4" /> Fight
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
