import { useEffect, useRef, useState, type ReactNode, type MouseEvent } from "react";
import { MessageCircle, X } from "lucide-react";
import { api } from "../../api";

function selectedPassage(event: MouseEvent<HTMLDivElement>) {
  const target = event.target;
  if (target instanceof HTMLTextAreaElement || (target instanceof HTMLInputElement && target.type === "text")) {
    return target.value.slice(target.selectionStart ?? 0, target.selectionEnd ?? 0).trim();
  }
  const selection = window.getSelection();
  if (!selection?.rangeCount || !event.currentTarget.contains(selection.getRangeAt(0).commonAncestorContainer)) return "";
  return selection.toString().trim();
}

function errorMessage(error: unknown) {
  if (!(error instanceof Error)) return "Could not contact the tutor.";
  try { return JSON.parse(error.message).detail || error.message; } catch { return error.message; }
}

function Explanation({ passage, onClose }: { passage: string; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const pending = useRef<AbortController | null>(null);
  const [models, setModels] = useState<string[]>([]);
  const [model, setModel] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    dialog.current?.showModal();
    const request = new AbortController();
    api.explanationModels(request.signal).then(({models}) => {
      if (request.signal.aborted) return;
      setModels(models);
      const saved = localStorage.getItem("devquest.explanation.model");
      setModel(models.find(m => m === saved) || models[0] || "");
    }).catch(err => { if (!request.signal.aborted) setError(errorMessage(err)); })
      .finally(() => { if (!request.signal.aborted) setLoading(false); });
    return () => { request.abort(); pending.current?.abort(); };
  }, []);

  async function ask() {
    const request = new AbortController();
    pending.current = request;
    setBusy(true); setError(""); setAnswer("");
    try {
      const result = await api.explainSelection(model, passage, question, request.signal);
      if (!request.signal.aborted) setAnswer(result.answer);
    } catch (err) {
      if (!request.signal.aborted) setError(errorMessage(err));
    } finally { if (!request.signal.aborted) setBusy(false); }
  }

  return <dialog className="selection-tutor" ref={dialog} aria-labelledby="tutor-title" onClose={onClose}
    onClick={event => { if (event.target === dialog.current) dialog.current.close(); }}>
    <div className="tutor-body">
      <header><MessageCircle aria-hidden="true"/><h2 id="tutor-title">Explain this passage</h2>
        <button type="button" aria-label="Close explanation" onClick={() => dialog.current?.close()}><X/></button></header>
      <blockquote>{passage}</blockquote>
      <form onSubmit={e => { e.preventDefault(); void ask(); }}>
        <label>Local model<select value={model} disabled={busy || !models.length} onChange={e => {
          setModel(e.target.value); setAnswer(""); localStorage.setItem("devquest.explanation.model", e.target.value);
        }}>{!models.length && <option>{loading ? "Finding models…" : "No local chat models found"}</option>}
          {models.map(name => <option key={name}>{name}</option>)}</select></label>
        <label>Your question<input value={question} maxLength={500} disabled={busy} placeholder="What does this mean?" onChange={e => setQuestion(e.target.value)}/></label>
        <button className="btn btn-primary" disabled={!model || busy || passage.length > 6000}>{busy ? "Asking model…" : "Ask model"}</button>
      </form>
      {passage.length > 6000 && <p role="alert">Select up to 6,000 characters to ask about.</p>}
      {!loading && !models.length && !error && <p role="status">Start Ollama with a downloaded chat model, then reopen this panel.</p>}
      {error && <p role="alert">{error}</p>}
      <div aria-live="polite">{answer && <p className="tutor-answer">{answer}</p>}</div>
    </div>
  </dialog>;
}

export function SelectionTutor({ children }: { children: ReactNode }) {
  const [passage, setPassage] = useState("");
  return <div className="eval-lab-shell" onContextMenu={event => {
    if (passage || event.shiftKey || event.defaultPrevented) return;
    const text = selectedPassage(event);
    if (!text) return;
    event.preventDefault();
    setPassage(text);
  }}>{children}{passage && <Explanation passage={passage} onClose={() => setPassage("")}/>}</div>;
}
