import { Link } from 'wouter';
import { TopNav } from '@/components/game/chrome';

export default function NotFound() {
  return (
    <div className="min-h-[100dvh]">
      <TopNav />
      <main className="mx-auto flex max-w-xl flex-col items-center px-6 py-24 text-center">
        <p className="gold-text font-logo text-8xl font-black">404</p>
        <h1 className="mt-4 font-serif text-3xl font-black">You wandered off the map.</h1>
        <p className="mt-2 text-muted-foreground">This route returned <span className="icode">undefined</span>. Even the Null Void has better signage.</p>
        <Link href="/" className="ornate-btn mt-8 px-10 py-3 text-lg" data-testid="link-home-404">Return to the Portal</Link>
      </main>
    </div>
  );
}
