import { Link } from 'wouter';
import { TopNav, art } from '@/components/game/chrome';

export default function NotFound() {
  return (
    <div className="relative min-h-[100dvh] overflow-hidden">
      <img src={art('town.jpg')} alt="" className="absolute inset-0 h-full w-full object-cover opacity-30" />
      <div className="absolute inset-0 bg-gradient-to-t from-background to-background/40" />
      <div className="relative">
        <TopNav minimal />
        <main className="mx-auto flex max-w-xl flex-col items-center px-6 py-28 text-center">
          <p className="kicker">Off the chart</p>
          <h1 className="mt-3 font-display text-5xl font-semibold text-vellum">This path leads nowhere.</h1>
          <p className="mt-3 font-serif text-xl italic text-vellum/75">Even Cartographer Ilse never drew this road. It returned <span className="icode">undefined</span>.</p>
          <Link href="/" className="btn-copper mt-8 px-10" data-testid="link-home-404">Back to the observatory</Link>
        </main>
      </div>
    </div>
  );
}
