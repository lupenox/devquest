import { useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, GripVertical, Send } from 'lucide-react';
import type { Challenge, ChallengeAnswer } from '@/game/types';
import { TECH_LABELS } from '@/game/data';
import { scrambledOrder } from '@/game/engine';
import { Rich } from './chrome';

export function ChallengePanel({ challenge, onSubmit }: { challenge: Challenge; onSubmit: (a: ChallengeAnswer) => void }) {
  return (
    <div className="rise space-y-3" key={challenge.id}>
      <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em]">
        <span className="rounded-[2px] border border-star/40 bg-star/10 px-2 py-0.5 text-star" data-testid="text-challenge-tech">{TECH_LABELS[challenge.tech]}</span>
        <span className="text-muted-foreground">{challenge.module}</span>
        <span className="ml-auto text-copper">{challenge.difficulty} / +{challenge.xp} mastery</span>
      </div>
      {challenge.kind === 'choice' && <Choice c={challenge} onSubmit={onSubmit} />}
      {challenge.kind === 'fill' && <Fill c={challenge} onSubmit={onSubmit} />}
      {challenge.kind === 'parsons' && <Parsons c={challenge} onSubmit={onSubmit} />}
      {challenge.kind === 'trace' && <Trace c={challenge} onSubmit={onSubmit} />}
    </div>
  );
}

function Prompt({ text }: { text: string }) {
  return <p className="font-serif text-xl sm:text-2xl leading-snug text-vellum" data-testid="text-challenge-prompt"><Rich text={text} /></p>;
}

function CastButton({ disabled, onClick, label = 'Cast' }: { disabled?: boolean; onClick: () => void; label?: string }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} className="btn-copper w-full sm:w-auto" data-testid="button-cast">
      <Send className="h-4 w-4" /> {label}
    </button>
  );
}

function Choice({ c, onSubmit }: { c: Extract<Challenge, { kind: 'choice' }>; onSubmit: (a: ChallengeAnswer) => void }) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === 'INPUT') return;
      const n = Number(e.key);
      if (n >= 1 && n <= c.options.length) onSubmit({ kind: 'choice', index: n - 1 });
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [c, onSubmit]);
  return (
    <>
      <Prompt text={c.question} />
      <div className="grid gap-2 sm:grid-cols-2">
        {c.options.map((o, i) => (
          <button
            key={i}
            type="button"
            onClick={() => onSubmit({ kind: 'choice', index: i })}
            style={{ animationDelay: `${i * 60}ms` }}
            className="rise group flex min-h-12 items-start gap-3 rounded-[2px] border border-border bg-black/30 p-3 text-left transition hover:border-copper hover:bg-copper/10 focus-visible:border-star"
            data-testid={`button-option-${i}`}
          >
            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-copper/60 font-mono text-xs text-copper group-hover:bg-copper group-hover:text-ink">{i + 1}</span>
            <span className="text-sm"><Rich text={o} /></span>
          </button>
        ))}
      </div>
      {c.hint && <p className="text-xs text-muted-foreground"><span className="text-copper">Hint.</span> <Rich text={c.hint} /></p>}
    </>
  );
}

function Fill({ c, onSubmit }: { c: Extract<Challenge, { kind: 'fill' }>; onSubmit: (a: ChallengeAnswer) => void }) {
  const segs = useMemo(() => c.template.split('___'), [c.template]);
  const [vals, setVals] = useState<string[]>(() => c.blanks.map(() => ''));
  const ready = vals.every((v) => v.trim());
  const submit = () => ready && onSubmit({ kind: 'fill', values: vals });
  return (
    <>
      <Prompt text={c.prompt} />
      <pre className="code-block overflow-x-auto p-4 text-sm leading-7 whitespace-pre">
        {segs.map((s, i) => (
          <span key={i}>
            {s}
            {i < segs.length - 1 && (
              <input
                value={vals[i] ?? ''}
                autoFocus={i === 0}
                onChange={(e) => setVals((v) => v.map((x, k) => (k === i ? e.target.value : x)))}
                onKeyDown={(e) => e.key === 'Enter' && submit()}
                placeholder={c.blanks[i]?.hint ? '?' : '___'}
                title={c.blanks[i]?.hint}
                style={{ width: `${Math.max(4, (vals[i] ?? '').length + 2)}ch` }}
                className="mx-0.5 rounded-sm border-b-2 border-copper bg-copper/10 px-1 font-mono text-[#f3d3a8] outline-none focus:border-star focus:bg-star/10"
                data-testid={`input-blank-${i}`}
              />
            )}
          </span>
        ))}
      </pre>
      <div className="flex flex-wrap gap-x-4 text-xs text-muted-foreground">
        {c.blanks.map((b, i) => b.hint && <span key={i}>Blank {i + 1}: <Rich text={b.hint} /></span>)}
      </div>
      <CastButton disabled={!ready} onClick={submit} label="Ignite Patchfire" />
    </>
  );
}

function Parsons({ c, onSubmit }: { c: Extract<Challenge, { kind: 'parsons' }>; onSubmit: (a: ChallengeAnswer) => void }) {
  const [order, setOrder] = useState<number[]>(() => scrambledOrder(c));
  const [drag, setDrag] = useState<number | null>(null);
  const move = (from: number, to: number) => {
    if (to < 0 || to >= order.length) return;
    setOrder((o) => {
      const a = [...o];
      const [x] = a.splice(from, 1);
      a.splice(to, 0, x);
      return a;
    });
  };
  return (
    <>
      <Prompt text={c.prompt} />
      <ol className="code-block divide-y divide-white/5 p-1">
        {order.map((li, pos) => (
          <li
            key={li}
            draggable
            onDragStart={() => setDrag(pos)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => { if (drag !== null) move(drag, pos); setDrag(null); }}
            className={`flex items-center gap-2 px-2 py-1.5 transition ${drag === pos ? 'opacity-40' : ''} hover:bg-star/5`}
            data-testid={`row-parsons-${pos}`}
          >
            <GripVertical className="h-4 w-4 shrink-0 cursor-grab text-muted-foreground" />
            <span className="w-5 font-mono text-[11px] text-muted-foreground">{pos + 1}</span>
            <code className="flex-1 overflow-x-auto whitespace-pre font-mono text-sm">{c.lines[li]}</code>
            <button type="button" onClick={() => move(pos, pos - 1)} className="grid h-9 w-9 place-items-center rounded-[2px] text-muted-foreground hover:bg-copper/15 hover:text-[#f3d3a8]" data-testid={`button-up-${pos}`} aria-label="Move up"><ArrowUp className="h-4 w-4" /></button>
            <button type="button" onClick={() => move(pos, pos + 1)} className="grid h-9 w-9 place-items-center rounded-[2px] text-muted-foreground hover:bg-copper/15 hover:text-[#f3d3a8]" data-testid={`button-down-${pos}`} aria-label="Move down"><ArrowDown className="h-4 w-4" /></button>
          </li>
        ))}
      </ol>
      <p className="text-xs text-muted-foreground">Drag lines or use the arrows. Indentation matters.</p>
      <CastButton onClick={() => onSubmit({ kind: 'parsons', order })} label="Bind the Starchain" />
    </>
  );
}

function Trace({ c, onSubmit }: { c: Extract<Challenge, { kind: 'trace' }>; onSubmit: (a: ChallengeAnswer) => void }) {
  const [vals, setVals] = useState<string[]>(() => c.checkpoints.map(() => ''));
  const ready = vals.every((v) => v.trim());
  const submit = () => ready && onSubmit({ kind: 'trace', values: vals });
  return (
    <>
      <Prompt text={c.prompt} />
      <pre className="code-block overflow-x-auto p-3 text-sm leading-6">
        {c.code.map((l, i) => (
          <div key={i} className="flex">
            <span className="mr-4 w-6 select-none text-right text-muted-foreground/50">{i + 1}</span>
            <span className="whitespace-pre">{l}</span>
          </div>
        ))}
      </pre>
      <div className="grid gap-2 sm:grid-cols-2">
        {c.checkpoints.map((cp, i) => (
          <label key={i} className="flex items-center gap-2 rounded-[2px] border border-border bg-black/30 px-3 py-2">
            <span className="text-sm"><Rich text={cp.label} /></span>
            <input
              value={vals[i]}
              autoFocus={i === 0}
              onChange={(e) => setVals((v) => v.map((x, k) => (k === i ? e.target.value : x)))}
              onKeyDown={(e) => e.key === 'Enter' && submit()}
              className="ml-auto min-w-0 flex-1 rounded-sm border-b-2 border-star/70 bg-star/10 px-2 py-1 font-mono text-sm text-star outline-none focus:border-star"
              data-testid={`input-trace-${i}`}
            />
          </label>
        ))}
      </div>
      <CastButton disabled={!ready} onClick={submit} label="Speak the Reading" />
    </>
  );
}
