import { useState } from 'react';
import { Check, Gem, Shirt, Sword } from 'lucide-react';
import { ITEMS, getItem } from '@/game/data';
import { useGame } from '@/game/store';
import type { GearSlot, Item } from '@/game/types';
import { Delta, RARITY, statLine } from './chrome';

export const SLOT_META: Record<GearSlot, { label: string; Icon: typeof Sword }> = {
  weapon: { label: 'Weapon', Icon: Sword },
  armor: { label: 'Armor', Icon: Shirt },
  relic: { label: 'Relic', Icon: Gem },
};

export function ItemRow({ item, current, action }: { item: Item; current?: Item; action?: React.ReactNode }) {
  const r = RARITY[item.rarity];
  const { Icon } = SLOT_META[item.slot];
  return (
    <div className="group flex gap-3 rounded-[2px] border border-border bg-black/20 p-3 transition hover:border-copper/40" data-testid={`item-${item.id}`}>
      <div className="grid h-11 w-11 shrink-0 place-items-center rounded-[2px] border" style={{ borderColor: `${r.color}55`, background: `radial-gradient(circle at 50% 40%, ${item.tint}55, transparent 70%)` }}>
        <Icon className="h-5 w-5" style={{ color: r.color }} strokeWidth={1.5} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <p className="font-display text-[1.05rem] text-vellum">{item.name}</p>
          <span className="font-mono text-[9px] uppercase tracking-[0.2em]" style={{ color: r.color }}>{r.label}</span>
        </div>
        <p className="font-mono text-[11px] text-copper">{statLine(item)}</p>
        <p className="mt-0.5 font-serif text-sm italic text-muted-foreground">{item.flavor}</p>
        {current && current.id !== item.id && <div className="mt-1"><Delta item={item} current={current} /></div>}
      </div>
      {action && <div className="flex shrink-0 items-center">{action}</div>}
    </div>
  );
}

export function EquipmentPanel() {
  const { hero, equip, stats } = useGame();
  const [slot, setSlot] = useState<GearSlot>('weapon');
  if (!hero || !stats) return null;
  const owned = hero.inventory.map(getItem).filter((i): i is Item => !!i && i.slot === slot);
  const current = getItem(hero.equipment[slot]);
  return (
    <div>
      <div className="mb-4 grid grid-cols-3 gap-2" role="tablist" aria-label="Gear slot">
        {(Object.keys(SLOT_META) as GearSlot[]).map((s) => {
          const it = getItem(hero.equipment[s]);
          const { Icon, label } = SLOT_META[s];
          const on = s === slot;
          return (
            <button
              key={s}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => setSlot(s)}
              className={`rounded-[2px] border p-2.5 text-left transition ${on ? 'border-copper bg-copper/10' : 'border-border hover:border-copper/40'}`}
              data-testid={`tab-slot-${s}`}
            >
              <span className="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.2em] text-muted-foreground"><Icon className="h-3 w-3" />{label}</span>
              <span className="mt-0.5 block truncate font-display text-sm text-vellum">{it?.name ?? 'Empty'}</span>
            </button>
          );
        })}
      </div>
      <div className="space-y-2" role="tabpanel">
        {owned.map((it) => {
          const on = hero.equipment[slot] === it.id;
          return (
            <ItemRow
              key={it.id}
              item={it}
              current={current}
              action={
                on ? (
                  <span className="flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-copper"><Check className="h-4 w-4" />Worn</span>
                ) : (
                  <button type="button" onClick={() => equip(it.id)} className="btn-star !min-h-9 !px-3 text-sm" data-testid={`button-equip-${it.id}`}>Equip</button>
                )
              }
            />
          );
        })}
        {owned.length <= 1 && (
          <p className="rounded-[2px] border border-dashed border-border p-4 text-center font-serif italic text-muted-foreground">
            Nothing else for this slot yet. Bugs in the wilds drop gear, and the forge sells a little.
          </p>
        )}
      </div>
      <p className="mt-4 font-mono text-[11px] text-muted-foreground">
        {hero.inventory.length} of {ITEMS.length} pieces of gear found in this chapter.
      </p>
    </div>
  );
}
