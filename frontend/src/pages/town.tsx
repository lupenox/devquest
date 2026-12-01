import { useState } from 'react';
import { Link, useLocation } from 'wouter';
import { BedDouble, Coins, Droplets, FlaskConical, Lock, Scroll, Sparkles, Swords, Wand2 } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Bar, Footer, RequireHero, SectionHead, TopNav } from '@/components/game/chrome';
import { AppearanceEditor } from '@/components/game/appearance-editor';
import { EquipmentPanel, ItemRow } from '@/components/game/equipment';
import Observatory, { TOTAL_RINGS } from '@/three/Observatory';
import HeroPreview from '@/three/HeroPreview';
import { CHAPTER, ETHER_COST, ETHER_RESTORE, ITEMS, POTION_COST, POTION_HEAL, QUESTS, getItem, getMonster, getZone } from '@/game/data';
import { activeQuest, isZoneUnlocked, ringsRestored } from '@/game/engine';
import { useGame } from '@/game/store';
import type { Appearance } from '@/game/types';

export default function Town() {
  return (
    <RequireHero>
      <TownInner />
    </RequireHero>
  );
}

function RingPips({ n }: { n: number }) {
  return (
    <div className="flex items-center gap-1.5" aria-label={`${n} of ${TOTAL_RINGS} astrolabe rings restored`} data-testid="rings-restored">
      {Array.from({ length: TOTAL_RINGS }, (_, i) => (
        <span key={i} className={`h-3 w-3 rounded-full border ${i < n ? 'border-copper bg-[radial-gradient(circle_at_35%_35%,#f3d3a8,#b87333)] shadow-[0_0_12px_-2px_#ff7a3d]' : 'border-copper/40 border-dashed'}`} />
      ))}
    </div>
  );
}

function TownInner() {
  const g = useGame();
  const hero = g.hero!;
  const [, nav] = useLocation();
  const [mirror, setMirror] = useState(false);
  const [draft, setDraft] = useState<Appearance>(hero.appearance);
  const [note, setNote] = useState<string | null>(null);
  const quest = activeQuest(hero);
  const restored = ringsRestored(hero);
  const target = quest ? getMonster(quest.monsterId) : null;
  const zone = target ? getZone(target.zoneId) : null;
  const unlocked = zone ? isZoneUnlocked(hero, zone.minLevel) : false;
  const forSale = ITEMS.filter((i) => i.price > 0);

  const flash = (msg: string) => {
    setNote(msg);
    window.setTimeout(() => setNote((n) => (n === msg ? null : n)), 2400);
  };

  const setOut = () => {
    if (!target) return;
    g.startBattle(target.id);
    nav('/battle');
  };

  return (
    <div className="min-h-[100dvh]">
      <TopNav />

      {/* Landmark */}
      <section className="relative h-[54vh] min-h-[380px] overflow-hidden border-b border-copper/20 sm:h-[62vh]">
        <Observatory restored={restored} view="town" fallback="town" className="absolute inset-0" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-background via-background/20 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 mx-auto flex max-w-[1400px] flex-wrap items-end gap-4 px-5 pb-6 sm:px-8">
          <div>
            <p className="kicker">Chapter {CHAPTER.number} / {CHAPTER.title}</p>
            <h1 className="mt-1 font-display text-5xl font-semibold text-vellum sm:text-6xl">{CHAPTER.town}</h1>
            <p className="mt-1 font-serif text-lg italic text-vellum/75">Beneath {CHAPTER.landmark}. The forges never go cold.</p>
          </div>
          <div className="ml-auto text-right">
            <p className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">The astrolabe: {restored} / {TOTAL_RINGS} rings</p>
            <RingPips n={restored} />
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-[1400px] space-y-14 px-4 pb-28 pt-8 sm:px-8 md:pb-16">
        {note && (
          <div className="pop fixed left-1/2 top-16 z-50 -translate-x-1/2 rounded-[2px] border border-copper/50 bg-ink/95 px-4 py-2 font-serif text-vellum shadow-xl" role="status">{note}</div>
        )}

        <div className="grid gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          {/* Quest board */}
          <section className="slab slab-rivets overflow-hidden" aria-labelledby="quest-h">
            <div className="border-b border-copper/20 bg-copper/[0.06] px-5 py-3 sm:px-7">
              <p className="kicker flex items-center gap-2"><Scroll className="h-3.5 w-3.5" /> The writ board</p>
            </div>
            {quest && target && zone ? (
              <div className="p-5 sm:p-7">
                <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Ring {restored + 1} of {TOTAL_RINGS} / posted by {quest.giver}</p>
                <h2 id="quest-h" className="mt-1 font-display text-3xl font-semibold text-vellum sm:text-4xl" data-testid="text-active-quest">{quest.title}</h2>
                <p className="mt-3 max-w-2xl font-serif text-xl leading-snug text-vellum/85">&ldquo;{quest.brief}&rdquo;</p>
                <dl className="mt-6 grid grid-cols-2 gap-4 border-y border-white/5 py-4 sm:grid-cols-4">
                  <div><dt className="kicker !text-muted-foreground">Quarry</dt><dd className="font-display text-lg" style={{ color: target.color }}>{target.name}</dd></div>
                  <div><dt className="kicker !text-muted-foreground">Where</dt><dd className="font-display text-lg text-vellum">{zone.name}</dd></div>
                  <div><dt className="kicker !text-muted-foreground">Threat</dt><dd className="font-display text-lg text-vellum">Level {target.level}</dd></div>
                  <div><dt className="kicker !text-muted-foreground">Reward</dt><dd className="font-display text-lg text-[#f3d3a8]">{quest.rewardGold}g{quest.rewardItemId ? ` + ${getItem(quest.rewardItemId)?.name}` : ''}</dd></div>
                </dl>
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  {unlocked ? (
                    <button type="button" onClick={setOut} className="btn-copper px-8" data-testid="button-start-quest"><Swords className="h-4 w-4" /> Set out to face it</button>
                  ) : (
                    <span className="flex items-center gap-2 rounded-[2px] border border-border px-3 py-2 text-sm text-muted-foreground"><Lock className="h-4 w-4" /> {zone.name} opens at level {zone.minLevel}. Hunt in the wilds to grow stronger.</span>
                  )}
                  <Link href="/map" className="btn-ghost" data-testid="link-map">Open the chart</Link>
                </div>
              </div>
            ) : (
              <div className="p-7">
                <h2 id="quest-h" className="font-display text-3xl text-vellum">The astrolabe turns.</h2>
                <p className="mt-2 font-serif text-xl italic text-vellum/80">Every ring is home. Cinderwake sleeps under a sky that compiles. The wilds still hold bugs, if you miss the work.</p>
                <Link href="/map" className="btn-copper mt-6">Wander the wilds</Link>
              </div>
            )}
            <ol className="flex flex-wrap gap-x-5 gap-y-1 border-t border-white/5 px-5 py-3 text-xs sm:px-7">
              {QUESTS.map((q) => {
                const done = hero.questsDone.includes(q.id);
                return (
                  <li key={q.id} className={done ? 'text-copper line-through decoration-copper/40' : q.id === quest?.id ? 'text-vellum' : 'text-muted-foreground/60'}>{q.title}</li>
                );
              })}
            </ol>
          </section>

          {/* Inn + mirror */}
          <section className="space-y-6">
            <div className="slab p-5 sm:p-6">
              <SectionHead kicker="The Lamplit Inn" title="A bed by the forge wall" />
              <div className="space-y-2">
                <Bar label="HP" value={hero.hp} max={g.maxHp} color="#d9534a" tall />
                <Bar label="AE" value={hero.mp} max={g.maxMp} color="#7fe7ff" tall />
              </div>
              <button
                type="button"
                onClick={() => (g.restAtInn() ? flash('You sleep until the forge bells. Fully restored.') : flash('Not enough gold for a bed.'))}
                disabled={hero.hp === g.maxHp && hero.mp === g.maxMp}
                className="btn-copper mt-4 w-full"
                data-testid="button-rest"
              >
                <BedDouble className="h-4 w-4" /> Rest for {g.innCost}g
              </button>
            </div>
            <div className="slab flex items-center gap-4 overflow-hidden p-0">
              <div className="flex h-40 w-24 shrink-0 flex-col items-center justify-center gap-2 border-r border-white/5 bg-black/30">
                {[hero.appearance.skin, hero.appearance.hairColor, hero.appearance.glow, hero.appearance.cloak].map((c, i) => (
                  <span key={i} className="h-5 w-5 rounded-full ring-1 ring-white/10" style={{ background: c }} />
                ))}
              </div>
              <div className="py-4 pr-4">
                <p className="kicker">The tarnished mirror</p>
                <p className="mt-1 font-serif text-lg italic text-vellum/80">The innkeeper swears it shows you as you mean to be.</p>
                <button type="button" onClick={() => { setDraft(hero.appearance); setMirror(true); }} className="btn-ghost mt-3 !min-h-9 text-sm" data-testid="button-mirror"><Wand2 className="h-4 w-4" /> Change appearance</button>
              </div>
            </div>
          </section>
        </div>

        {/* Armory + Quartermaster */}
        <div className="grid gap-8 lg:grid-cols-2">
          <section className="slab p-5 sm:p-6" aria-labelledby="armory-h">
            <div className="mb-4 flex items-center gap-4">
              <HeroPreview appearance={hero.appearance} equipment={hero.equipment} className="h-64 w-40 shrink-0 rounded-[2px] border border-white/5 sm:h-80 sm:w-56" />
              <div>
                <p className="kicker">Your kit</p>
                <h2 id="armory-h" className="font-display text-2xl font-semibold text-vellum">Equipment</h2>
                <dl className="mt-3 grid grid-cols-3 gap-x-4 gap-y-1 font-mono text-xs">
                  <dt className="text-muted-foreground">Strike</dt><dd className="col-span-2 text-vellum">{g.stats!.attack}</dd>
                  <dt className="text-muted-foreground">Spell</dt><dd className="col-span-2 text-vellum">{g.stats!.spell}</dd>
                  <dt className="text-muted-foreground">Defense</dt><dd className="col-span-2 text-vellum">{g.stats!.defense}</dd>
                  <dt className="text-muted-foreground">Max HP</dt><dd className="col-span-2 text-vellum">{g.maxHp}</dd>
                  <dt className="text-muted-foreground">Aether</dt><dd className="col-span-2 text-vellum">{g.maxMp}</dd>
                </dl>
              </div>
            </div>
            <EquipmentPanel />
          </section>

          <section className="slab p-5 sm:p-6" aria-labelledby="shop-h">
            <SectionHead kicker="The forge-wives' stall" title="Quartermaster" right={<span className="flex items-center gap-1 font-mono text-sm text-[#e7a96b]"><Coins className="h-4 w-4" />{hero.gold}</span>} />
            <div className="grid gap-3 sm:grid-cols-2">
              <Consumable
                Icon={FlaskConical}
                color="#ff9a7a"
                name="Emberdraught"
                desc={`Restores ${POTION_HEAL} HP. Tastes of smoke.`}
                owned={hero.potions}
                price={POTION_COST}
                disabled={hero.gold < POTION_COST}
                onBuy={() => g.buyPotion() && flash('An Emberdraught, corked and warm.')}
                testid="buy-potion"
              />
              <Consumable
                Icon={Droplets}
                color="#7fe7ff"
                name="Starwater"
                desc={`Restores ${ETHER_RESTORE} Aether. Faintly luminous.`}
                owned={hero.ethers}
                price={ETHER_COST}
                disabled={hero.gold < ETHER_COST}
                onBuy={() => g.buyEther() && flash('A vial of Starwater, cold as the dome.')}
                testid="buy-ether"
              />
            </div>
            <div className="hairline my-5" />
            <div className="space-y-2">
              {forSale.map((it) => {
                const owned = hero.inventory.includes(it.id);
                return (
                  <ItemRow
                    key={it.id}
                    item={it}
                    current={getItem(hero.equipment[it.slot])}
                    action={
                      owned ? (
                        <span className="font-mono text-[11px] uppercase tracking-wider text-copper">Owned</span>
                      ) : (
                        <button
                          type="button"
                          disabled={hero.gold < it.price}
                          onClick={() => g.buyItem(it.id) && flash(`${it.name} is yours. Equip it in your kit.`)}
                          className="btn-copper !min-h-9 !px-3 text-sm"
                          data-testid={`button-buy-${it.id}`}
                        >
                          {it.price}g
                        </button>
                      )
                    }
                  />
                );
              })}
            </div>
          </section>
        </div>
      </main>
      <Footer />

      <Dialog open={mirror} onOpenChange={setMirror}>
        <DialogContent className="max-h-[92dvh] max-w-3xl overflow-y-auto rounded-[2px] border-copper/30 bg-[hsl(216_24%_8%)] p-0 sm:max-w-3xl">
          <div className="grid md:grid-cols-[260px_1fr]">
            <HeroPreview appearance={draft} equipment={hero.equipment} className="h-64 md:h-full md:min-h-[460px]" />
            <div className="p-5 sm:p-6">
              <DialogTitle className="font-display text-2xl font-semibold text-vellum">The tarnished mirror</DialogTitle>
              <DialogDescription className="mt-1 font-serif text-base italic">Change how Cinderwake sees you. Your gear stays as it is.</DialogDescription>
              <div className="mt-5"><AppearanceEditor value={draft} onChange={setDraft} /></div>
              <div className="mt-6 flex gap-2">
                <button type="button" onClick={() => { g.updateAppearance(draft); setMirror(false); flash('The mirror agrees.'); }} className="btn-copper" data-testid="button-save-appearance"><Sparkles className="h-4 w-4" /> Keep this look</button>
                <button type="button" onClick={() => setMirror(false)} className="btn-ghost">Cancel</button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Consumable({ Icon, color, name, desc, owned, price, disabled, onBuy, testid }: { Icon: typeof FlaskConical; color: string; name: string; desc: string; owned: number; price: number; disabled: boolean; onBuy: () => void; testid: string }) {
  return (
    <div className="flex items-center gap-3 rounded-[2px] border border-border bg-black/20 p-3">
      <Icon className="h-7 w-7 shrink-0" style={{ color }} strokeWidth={1.4} />
      <div className="min-w-0 flex-1">
        <p className="font-display text-vellum">{name} <span className="font-mono text-xs text-muted-foreground">x{owned}</span></p>
        <p className="text-xs text-muted-foreground">{desc}</p>
      </div>
      <button type="button" onClick={onBuy} disabled={disabled} className="btn-copper !min-h-9 !px-3 text-sm" data-testid={`button-${testid}`}>{price}g</button>
    </div>
  );
}
