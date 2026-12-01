import { Fragment, useEffect, type ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import { Castle, Coins, Compass, FlaskConical, Droplets, UserRound } from 'lucide-react';
import { useGame } from '@/game/store';
import { GAME_NAME, getHeroClass } from '@/game/data';
import { levelTitle } from '@/game/engine';
import type { Item, Rarity } from '@/game/types';

export const art = (p: string) => `${import.meta.env.BASE_URL}art/${p}`;

export const RARITY: Record<Rarity, { label: string; color: string }> = {
  common: { label: 'Common', color: '#a89a86' },
  fine: { label: 'Fine', color: '#e7a96b' },
  rare: { label: 'Rare', color: '#7fe7ff' },
  astral: { label: 'Astral', color: '#ffd9a0' },
};

export function Mark({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <g fill="none" strokeLinecap="round">
        <circle cx="32" cy="32" r="24" stroke="#b87333" strokeWidth="2.5" strokeDasharray="110 40" />
        <ellipse cx="32" cy="32" rx="24" ry="10" stroke="#d4935a" strokeWidth="1.8" transform="rotate(-35 32 32)" strokeDasharray="64 22" />
        <path d="M22 22 L42 42 M42 22 L22 42" stroke="#7fe7ff" strokeWidth="2.6" />
      </g>
      <circle cx="32" cy="32" r="3.6" fill="#ff7a3d" />
    </svg>
  );
}

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2.5 rounded-sm" data-testid="link-home">
      <Mark />
      <span className="font-display text-[1.35rem] font-semibold tracking-[0.14em] text-vellum">{GAME_NAME}</span>
    </Link>
  );
}

const NAV = [
  { href: '/town', label: 'Cinderwake', Icon: Castle },
  { href: '/map', label: 'Wilds', Icon: Compass },
  { href: '/hero', label: 'Hero', Icon: UserRound },
];

export function TopNav({ minimal }: { minimal?: boolean }) {
  const { hero } = useGame();
  const [loc] = useLocation();
  return (
    <>
      <header className="sticky top-0 z-40 border-b border-copper/25 bg-ink/85 backdrop-blur-md">
        <nav className="mx-auto flex h-14 max-w-[1400px] items-center gap-4 px-4 sm:px-6" aria-label="Main">
          <Logo />
          {!minimal && hero && (
            <div className="ml-6 hidden items-center gap-1 md:flex">
              {NAV.map((n) => (
                <Link
                  key={n.href}
                  href={n.href}
                  aria-current={loc === n.href ? 'page' : undefined}
                  className={`relative px-3 py-2 font-display text-[0.95rem] tracking-[0.12em] transition-colors ${loc === n.href ? 'text-[#f3d3a8]' : 'text-muted-foreground hover:text-vellum'}`}
                  data-testid={`link-nav-${n.href.slice(1)}`}
                >
                  {n.label}
                  {loc === n.href && <span className="absolute inset-x-3 -bottom-[9px] h-px bg-copper" />}
                </Link>
              ))}
            </div>
          )}
          <div className="ml-auto flex items-center gap-3">
            {hero ? <Vitals /> : (
              <Link href="/play" className="btn-copper !min-h-9 !py-1.5 text-sm" data-testid="link-play">Begin</Link>
            )}
          </div>
        </nav>
      </header>
      {!minimal && hero && (
        <nav className="fixed inset-x-0 bottom-0 z-40 flex border-t border-copper/30 bg-ink/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden" aria-label="Sections">
          {NAV.map(({ href, label, Icon }) => (
            <Link
              key={href}
              href={href}
              aria-current={loc === href ? 'page' : undefined}
              className={`flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[11px] tracking-wider ${loc === href ? 'text-[#f3d3a8]' : 'text-muted-foreground'}`}
            >
              <Icon className="h-5 w-5" strokeWidth={1.5} />
              {label}
            </Link>
          ))}
        </nav>
      )}
    </>
  );
}

function Vitals() {
  const { hero, maxHp, maxMp, battle } = useGame();
  if (!hero) return null;
  const cls = getHeroClass(hero.classId);
  const hp = battle ? battle.heroHp : hero.hp;
  const mp = battle ? battle.heroMp : hero.mp;
  return (
    <div className="flex items-center gap-3 text-xs" data-testid="hero-strip">
      <div className="hidden min-w-0 text-right lg:block">
        <p className="truncate font-display text-sm text-vellum" data-testid="text-hero-name">{hero.name}</p>
        <p className="text-[11px] text-muted-foreground">{cls.name}, level {hero.level}</p>
      </div>
      <div className="hidden w-28 space-y-1 sm:block">
        <Bar value={hp} max={maxHp} color="#d9534a" label="HP" />
        <Bar value={mp} max={maxMp} color="#7fe7ff" label="AE" />
      </div>
      <span className="flex items-center gap-1 font-mono text-[#e7a96b]" data-testid="text-gold" title="Gold"><Coins className="h-3.5 w-3.5" />{hero.gold}</span>
      <span className="hidden items-center gap-1 font-mono text-[#ff9a7a] sm:flex" title="Emberdraughts"><FlaskConical className="h-3.5 w-3.5" />{hero.potions}</span>
      <span className="hidden items-center gap-1 font-mono text-star sm:flex" title="Starwater vials"><Droplets className="h-3.5 w-3.5" />{hero.ethers}</span>
    </div>
  );
}

export function Bar({
  label, value, max, color, className = '', tall,
}: { label?: string; value: number; max: number; color: string; className?: string; tall?: boolean }) {
  const pct = Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100));
  return (
    <div className={`flex items-center gap-1.5 ${className}`}>
      {label && <span className="w-5 font-mono text-[9px] tracking-wider text-muted-foreground">{label}</span>}
      <div
        className={`relative flex-1 overflow-hidden rounded-[1px] bg-black/60 ring-1 ring-white/5 ${tall ? 'h-3.5' : 'h-1.5'}`}
        role="meter"
        aria-label={label}
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={max}
      >
        <div className="absolute inset-y-0 left-0 transition-[width] duration-700 ease-out" style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${color}aa, ${color})` }} />
        {tall && (
          <span className="absolute inset-0 grid place-items-center font-mono text-[10px] text-vellum [text-shadow:0_1px_1px_#000]">
            {value} / {max}
          </span>
        )}
      </div>
    </div>
  );
}

/** Render text with `inline code` segments. */
export function Rich({ text }: { text: string }) {
  const parts = text.split(/(`[^`]+`)/g);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith('`') && p.endsWith('`') && p.length > 1 ? (
          <code key={i} className="icode">{p.slice(1, -1)}</code>
        ) : (
          <Fragment key={i}>{p}</Fragment>
        ),
      )}
    </>
  );
}

export function RequireHero({ children }: { children: ReactNode }) {
  const { hero } = useGame();
  const [, nav] = useLocation();
  useEffect(() => {
    if (!hero) nav('/play');
  }, [hero, nav]);
  if (!hero) return null;
  return <>{children}</>;
}

export function Footer() {
  return (
    <footer className="border-t border-copper/20 bg-ink/80 pb-20 md:pb-0">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-6 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center">
        <div className="flex items-center gap-2"><Mark className="h-5 w-5" /><span className="font-display tracking-[0.14em] text-vellum">{GAME_NAME}</span></div>
        <p className="sm:ml-6">Your hero is kept in this browser. No account, no server.</p>
        <p className="font-mono text-[11px] sm:ml-auto">Chapter I / The Broken Astrolabe</p>
      </div>
    </footer>
  );
}

export function PageTitle({ kicker, title, children }: { kicker: string; title: string; children?: ReactNode }) {
  return (
    <div className="rise mb-6">
      <p className="kicker">{kicker}</p>
      <h1 className="mt-1 font-display text-4xl font-semibold text-vellum sm:text-5xl">{title}</h1>
      {children}
    </div>
  );
}

export function SectionHead({ kicker, title, right }: { kicker?: string; title: string; right?: ReactNode }) {
  return (
    <div className="mb-3 flex items-end gap-3">
      <div>
        {kicker && <p className="kicker">{kicker}</p>}
        <h2 className="font-display text-2xl font-semibold text-vellum">{title}</h2>
      </div>
      {right && <div className="ml-auto">{right}</div>}
    </div>
  );
}

export function statLine(i: Item) {
  const parts: string[] = [];
  if (i.attack) parts.push(`+${i.attack} strike`);
  if (i.spell) parts.push(`+${i.spell} spell`);
  if (i.defense) parts.push(`+${i.defense} def`);
  if (i.hp) parts.push(`+${i.hp} HP`);
  if (i.mp) parts.push(`+${i.mp} Aether`);
  return parts.join(' / ');
}

/** Stat difference between an item and the one it would replace. */
export function Delta({ item, current }: { item: Item; current?: Item }) {
  const keys = ['attack', 'spell', 'defense', 'hp', 'mp'] as const;
  const names = { attack: 'STR', spell: 'SPL', defense: 'DEF', hp: 'HP', mp: 'AE' };
  const diffs = keys.map((k) => [k, (item[k] ?? 0) - (current?.[k] ?? 0)] as const).filter(([, d]) => d !== 0);
  if (!diffs.length) return <span className="font-mono text-[11px] text-muted-foreground">no change</span>;
  return (
    <span className="flex flex-wrap gap-x-2 font-mono text-[11px]">
      {diffs.map(([k, d]) => (
        <span key={k} className={d > 0 ? 'text-[#9be3a0]' : 'text-[#ff8a7a]'}>{d > 0 ? '+' : ''}{d} {names[k]}</span>
      ))}
    </span>
  );
}

export function TitleOf(level: number) {
  return levelTitle(level);
}
