import { useState } from 'react';
import { Link } from 'wouter';
import { BedDouble, Coffee, FlaskConical, Map, ScrollText, Store } from 'lucide-react';
import { TopNav, Bar, PageTitle, RequireHero, Footer, art } from '@/components/game/chrome';
import { ETHER_COST, ETHER_RESTORE, POTION_COST, POTION_HEAL, getHeroClass, MONSTERS } from '@/game/data';
import { levelTitle } from '@/game/engine';
import { useGame } from '@/game/store';

export default function Town() {
  return (
    <RequireHero>
      <TownInner />
    </RequireHero>
  );
}

function TownInner() {
  const g = useGame();
  const hero = g.hero!;
  const cls = getHeroClass(hero.classId);
  const [msg, setMsg] = useState<{ text: string; ok: boolean; k: number } | null>(null);
  const say = (ok: boolean, text: string) => setMsg({ ok, text, k: Date.now() });
  const full = hero.hp >= g.maxHp && hero.mp >= g.maxMp;
  const next = MONSTERS.find((m) => !hero.defeated[m.id] && m.level <= hero.level + 1);

  return (
    <div className="min-h-[100dvh]">
      <TopNav />
      <main className="mx-auto max-w-6xl px-5 py-10">
        <PageTitle kicker="Hub / Port Localhost" title="The Town of Localhost">
          <p className="mt-1 text-muted-foreground">Last safe harbor before production. Rest, restock, then head out.</p>
        </PageTitle>
        {msg && (
          <div key={msg.k} className={`pop mb-4 rounded border px-4 py-2 text-sm ${msg.ok ? 'border-xeno/50 bg-xeno/10 text-xeno' : 'border-destructive/50 bg-destructive/10 text-[#ff8a8f]'}`} data-testid="status-town">
            {msg.text}
          </div>
        )}
        <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
          <section className="panel panel-corners relative overflow-hidden p-6">
            <img src={art('backdrop.jpg')} alt="" className="absolute inset-0 h-full w-full object-cover opacity-20" />
            <div className="relative">
              <p className="text-xs uppercase tracking-widest text-muted-foreground">{levelTitle(hero.level)}</p>
              <h2 className="font-serif text-3xl font-black" style={{ color: cls.color }} data-testid="text-town-hero">{hero.name}</h2>
              <p className="text-sm text-muted-foreground">Level {hero.level} {cls.name}</p>
              <div className="mt-5 space-y-2 max-w-md">
                <Bar label="HP" value={hero.hp} max={g.maxHp} color="#e2484f" tall />
                <Bar label="MP" value={hero.mp} max={g.maxMp} color="#3fd7ff" tall />
                <Bar label="XP" value={hero.xp} max={g.xpToNext} color="#ffd34d" tall />
              </div>
              {next && (
                <p className="mt-5 text-sm text-[#d9d2c0]">
                  Rumor at the tavern: a <span className="font-bold" style={{ color: next.color }}>{next.name}</span> was spotted nearby.
                </p>
              )}
              <div className="mt-6 flex flex-wrap gap-6">
                <Link href="/map" className="ornate-btn mx-3 flex items-center gap-2 px-7 py-3 text-lg" data-testid="link-to-map"><Map className="h-5 w-5" /> World Map</Link>
                <Link href="/hero" className="ornate-btn teal mx-3 flex items-center gap-2 px-7 py-3 text-lg" data-testid="link-to-hero"><ScrollText className="h-5 w-5" /> Hero Sheet</Link>
              </div>
            </div>
          </section>

          <div className="space-y-5">
            <section className="panel p-5">
              <div className="flex items-center gap-3">
                <BedDouble className="h-6 w-6 text-gold" />
                <div className="flex-1">
                  <h3 className="font-serif text-xl font-black">The Sleeping Daemon Inn</h3>
                  <p className="text-sm text-muted-foreground">Full HP and MP. The beds are cached.</p>
                </div>
              </div>
              <button
                disabled={full}
                onClick={() => say(g.restAtInn(), g.hero!.gold >= g.innCost ? 'You sleep like a process with nice -n 19. Fully restored.' : 'Not enough gold. The innkeeper returns 402 Payment Required.')}
                className="ornate-btn mx-3 mt-4 w-[calc(100%-1.5rem)] py-2.5"
                data-testid="button-rest"
              >
                {full ? 'Already rested' : `Rest for ${g.innCost} gold`}
              </button>
            </section>
            <section className="panel p-5">
              <div className="flex items-center gap-3">
                <Store className="h-6 w-6 text-gold" />
                <div>
                  <h3 className="font-serif text-xl font-black">Stack Overflow Supply Co.</h3>
                  <p className="text-sm text-muted-foreground">Copy-pasted remedies. Mostly safe.</p>
                </div>
              </div>
              <div className="mt-4 space-y-2">
                <ShopRow icon={<FlaskConical className="h-5 w-5 text-[#ff8a8f]" />} name="Debug Potion" desc={`Restore ${POTION_HEAL} HP`} cost={POTION_COST} owned={hero.potions} testid="potion"
                  onBuy={() => say(g.buyPotion(), hero.gold >= POTION_COST ? 'Debug Potion added to inventory.' : 'Not enough gold.')} canAfford={hero.gold >= POTION_COST} />
                <ShopRow icon={<Coffee className="h-5 w-5 text-[#8fe6ff]" />} name="Coffee Ether" desc={`Restore ${ETHER_RESTORE} MP`} cost={ETHER_COST} owned={hero.ethers} testid="ether"
                  onBuy={() => say(g.buyEther(), hero.gold >= ETHER_COST ? 'Coffee Ether brewed. Extra shot.' : 'Not enough gold.')} canAfford={hero.gold >= ETHER_COST} />
              </div>
            </section>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

function ShopRow({ icon, name, desc, cost, owned, onBuy, canAfford, testid }: { icon: React.ReactNode; name: string; desc: string; cost: number; owned: number; onBuy: () => void; canAfford: boolean; testid: string }) {
  return (
    <div className="flex items-center gap-3 rounded border border-border bg-black/30 p-3">
      {icon}
      <div className="flex-1">
        <p className="font-bold">{name} <span className="font-mono text-xs text-muted-foreground">x{owned}</span></p>
        <p className="text-xs text-muted-foreground">{desc}</p>
      </div>
      <button onClick={onBuy} disabled={!canAfford} className="rounded border border-gold/60 bg-gold/10 px-3 py-1.5 font-mono text-sm text-gold transition hover:bg-gold/25 active:scale-95 disabled:opacity-40" data-testid={`button-buy-${testid}`}>
        {cost}g
      </button>
    </div>
  );
}
