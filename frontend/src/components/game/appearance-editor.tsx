import { Shuffle } from 'lucide-react';
import { APPEARANCE_OPTIONS } from '@/game/data';
import type { Appearance } from '@/game/types';

const NAMES: Record<string, string> = {
  shorn: 'Shorn', braid: 'Braid', mane: 'Mane', hood: 'Hood',
  slight: 'Slight', balanced: 'Balanced', broad: 'Broad',
  none: 'None', circuit: 'Circuit', ember: 'Ember', star: 'Star',
};

function Swatches({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (v: string) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">{label}</legend>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={label}>
        {options.map((c) => (
          <button
            key={c}
            type="button"
            role="radio"
            aria-checked={value === c}
            aria-label={`${label} ${c}`}
            onClick={() => onChange(c)}
            className={`h-9 w-9 rounded-full ring-offset-2 ring-offset-[hsl(var(--background))] transition ${value === c ? 'ring-2 ring-copper scale-110' : 'ring-1 ring-white/10 hover:ring-white/40'}`}
            style={{ background: `radial-gradient(circle at 35% 30%, ${c}, ${c} 50%, color-mix(in srgb, ${c} 60%, black))` }}
            data-testid={`swatch-${label.toLowerCase().replace(/\s/g, '-')}-${c.slice(1)}`}
          />
        ))}
      </div>
    </fieldset>
  );
}

function Segments<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: T[]; onChange: (v: T) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">{label}</legend>
      <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={label}>
        {options.map((o) => (
          <button
            key={o}
            type="button"
            role="radio"
            aria-checked={value === o}
            onClick={() => onChange(o)}
            className={`min-h-9 rounded-[2px] border px-3 font-display text-sm tracking-wider transition ${value === o ? 'border-copper bg-copper/15 text-[#f3d3a8]' : 'border-border text-muted-foreground hover:border-copper/50 hover:text-vellum'}`}
            data-testid={`seg-${label.toLowerCase()}-${o}`}
          >
            {NAMES[o] ?? o}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function AppearanceEditor({ value, onChange }: { value: Appearance; onChange: (a: Appearance) => void }) {
  const set = <K extends keyof Appearance>(k: K, v: Appearance[K]) => onChange({ ...value, [k]: v });
  const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
  const randomize = () =>
    onChange({
      skin: pick(APPEARANCE_OPTIONS.skin),
      hair: pick(APPEARANCE_OPTIONS.hair),
      hairColor: pick(APPEARANCE_OPTIONS.hairColor),
      glow: pick(APPEARANCE_OPTIONS.glow),
      cloak: pick(APPEARANCE_OPTIONS.cloak),
      build: pick(APPEARANCE_OPTIONS.build),
      mark: pick(APPEARANCE_OPTIONS.mark),
    });
  return (
    <div className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Swatches label="Skin" value={value.skin} options={APPEARANCE_OPTIONS.skin} onChange={(v) => set('skin', v)} />
        <Swatches label="Hair colour" value={value.hairColor} options={APPEARANCE_OPTIONS.hairColor} onChange={(v) => set('hairColor', v)} />
        <Swatches label="Eye glow" value={value.glow} options={APPEARANCE_OPTIONS.glow} onChange={(v) => set('glow', v)} />
        <Swatches label="Cloak" value={value.cloak} options={APPEARANCE_OPTIONS.cloak} onChange={(v) => set('cloak', v)} />
      </div>
      <Segments label="Hair" value={value.hair} options={APPEARANCE_OPTIONS.hair} onChange={(v) => set('hair', v)} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Segments label="Build" value={value.build} options={APPEARANCE_OPTIONS.build} onChange={(v) => set('build', v)} />
        <Segments label="Mark" value={value.mark} options={APPEARANCE_OPTIONS.mark} onChange={(v) => set('mark', v)} />
      </div>
      <button type="button" onClick={randomize} className="btn-ghost !min-h-9 text-sm" data-testid="button-randomize">
        <Shuffle className="h-4 w-4" /> Let fate decide
      </button>
    </div>
  );
}
