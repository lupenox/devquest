import { Fragment, useEffect, type ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import { Coins, FlaskConical, Coffee, Swords } from 'lucide-react';
import { useGame } from '@/game/store';
import { getHeroClass } from '@/game/data';
import { levelTitle } from '@/game/engine';

export const art = (p: string) => `${import.meta.env.BASE_URL}art/${p}`;

export function Logo({ size = 'sm' }: { size?: 'sm' | 'lg' }) {
  if (size === 'lg')
    return (
      <h1 className="gold-text select-none text-center font-logo leading-[0.85] text-[clamp(3.4rem,11vw,8rem)] font-black" data-testid="text-logo">
        Xeno<span className="block -mt-2 text-[0.8em]">Code</span>
      </h1>
    );
  return (
    <Link href="/" className="flex items-center gap-2" data-testid="link-home">
      <span className="grid h-8 w-8 place-items-center rotate-45 border-2 border-gold bg-crimson">
        <span className="-rotate-45 font-mono text-xs font-bold text-gold">&gt;_</span>
      </span>
      <span className="gold-text font-logo text-xl font-black">XenoCode</span>
    </Link>
  );
}

const NAV = [
  { href: '/town', label: 'Town' },
  { href: '/map', label: 'World Map' },
  { href: '/hero', label: 'Hero' },
];

export function TopNav() {
  const { hero } = useGame();
  const [loc] = useLocation();
  return (
    <header className="sticky top-0 z-40">
      <div className="hidden sm:flex h-7 items-center gap-5 bg-ink px-4 text-[11px] uppercase tracking-widest text-muted-foreground">
        <span className="text-xeno">XenoCode Portal</span>
        <span>17 Technologies</span>
        <span>73 Challenges</span>
        <span className="ml-auto">Server: Planet Xeno-7 / online</span>
      </div>
      <nav className="crimson-bar flex h-14 items-center gap-2 px-3 sm:px-5">
        <Logo />
        <div className="ml-4 hidden md:flex items-center gap-1">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              data-testid={`link-nav-${n.label.toLowerCase().replace(' ', '-')}`}
              className={`px-3 py-1.5 font-serif text-sm font-bold uppercase tracking-wider transition-colors ${
                loc === n.href ? 'text-gold' : 'text-[#f5dcc0] hover:text-gold'
              }`}
            >
              {n.label}
            </Link>
          ))}
        </div>
        <Link
          href="/play"
          data-testid="link-play"
          className="ml-auto flex items-center gap-2 border-l border-[#c79a2c]/50 pl-4 font-logo text-lg font-black text-gold hover:brightness-125"
        >
          <Swords className="h-4 w-4" /> {hero ? 'Continue' : 'Play'}
        </Link>
      </nav>
      {hero && <HeroStrip />}
      <div className="md:hidden flex bg-ink/95 border-b border-border">
        {NAV.map((n) => (
          <Link key={n.href} href={n.href} className={`flex-1 py-2 text-center font-serif text-xs font-bold uppercase ${loc === n.href ? 'text-gold' : 'text-muted-foreground'}`}>
            {n.label}
          </Link>
        ))}
      </div>
    </header>
  );
}

function HeroStrip() {
  const { hero, maxHp, maxMp, xpToNext, battle } = useGame();
  if (!hero) return null;
  const cls = getHeroClass(hero.classId);
  const hp = battle ? battle.heroHp : hero.hp;
  const mp = battle ? battle.heroMp : hero.mp;
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-1 border-b border-border bg-[hsl(200_40%_5%/0.92)] px-4 py-1.5 text-xs backdrop-blur" data-testid="hero-strip">
      <span className="font-serif font-bold" style={{ color: cls.color }} data-testid="text-hero-name">
        {hero.name} <span className="text-muted-foreground font-sans font-normal">Lv.{hero.level} {levelTitle(hero.level)}</span>
      </span>
      <Bar label="HP" value={hp} max={maxHp} color="#e2484f" className="w-28" />
      <Bar label="MP" value={mp} max={maxMp} color="#3fd7ff" className="w-28" />
      <Bar label="XP" value={hero.xp} max={xpToNext} color="#ffd34d" className="w-28" />
      <span className="flex items-center gap-1 text-gold" data-testid="text-gold"><Coins className="h-3.5 w-3.5" />{hero.gold}</span>
      <span className="flex items-center gap-1 text-[#ff8a8f]"><FlaskConical className="h-3.5 w-3.5" />{hero.potions}</span>
      <span className="flex items-center gap-1 text-[#8fe6ff]"><Coffee className="h-3.5 w-3.5" />{hero.ethers}</span>
    </div>
  );
}

export function Bar({
  label, value, max, color, className = '', tall,
}: { label?: string; value: number; max: number; color: string; className?: string; tall?: boolean }) {
  const pct = Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100));
  return (
    <div className={`flex items-center gap-1.5 ${className}`}>
      {label && <span className="w-5 font-mono text-[10px] font-bold text-muted-foreground">{label}</span>}
      <div className={`relative flex-1 overflow-hidden rounded-sm border border-black/60 bg-black/50 ${tall ? 'h-4' : 'h-2'}`}>
        <div
          className="absolute inset-y-0 left-0 origin-left transition-[width] duration-500 ease-out"
          style={{ width: `${pct}%`, background: `linear-gradient(180deg, ${color}, ${color}99)` }}
        />
        {tall && (
          <span className="absolute inset-0 grid place-items-center font-mono text-[10px] font-bold text-white [text-shadow:0_1px_0_#000]">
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
    <footer className="mt-20 border-t-2 border-[#c79a2c]/60 bg-ink">
      <div className="mx-auto grid max-w-6xl gap-8 px-6 py-10 sm:grid-cols-3 text-sm">
        <div>
          <Logo />
          <p className="mt-3 text-muted-foreground">A browser RPG where every spell is real code. Built from the XenoCode / DevQuest curriculum.</p>
        </div>
        <div className="space-y-1.5">
          <p className="font-serif font-bold text-gold">Play</p>
          <Link href="/play" className="block text-muted-foreground hover:text-foreground">Create Hero</Link>
          <Link href="/map" className="block text-muted-foreground hover:text-foreground">World Map</Link>
          <Link href="/hero" className="block text-muted-foreground hover:text-foreground">Character Sheet</Link>
        </div>
        <div className="text-muted-foreground">
          <p className="font-serif font-bold text-gold">Save data</p>
          <p className="mt-1.5">Your hero lives in this browser's localStorage. No account, no server, no excuses.</p>
        </div>
      </div>
      <p className="pb-6 text-center font-mono text-[11px] text-muted-foreground/60">exit code 0 -- XenoCode, a coding planet far from production</p>
    </footer>
  );
}

export function PageTitle({ kicker, title, children }: { kicker: string; title: string; children?: ReactNode }) {
  return (
    <div className="rise mb-6">
      <p className="font-mono text-xs uppercase tracking-[0.3em] text-xeno">{kicker}</p>
      <h1 className="gold-text font-serif text-4xl sm:text-5xl font-black">{title}</h1>
      {children}
    </div>
  );
}
