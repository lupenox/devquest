import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Bot,
  Check,
  CheckCircle2,
  Clock,
  Code2,
  Cpu,
  Eye,
  FileCode2,
  MessageSquare,
  Play,
  Plus,
  Quote,
  RefreshCw,
  Send,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Star,
  Terminal,
  Zap,
} from "lucide-react";
import { api } from "../../api";
import type {
  AxisRatingInput,
  BehavioralAxisDef,
  BehavioralAxisSlug,
  EvalArenaConfig,
  EvalArenaSession,
  EvalChoice,
  ForcedChoiceRating,
  TranscriptLine,
} from "../../types";
import { HighlightedCode, RichText } from "../RichText";
import {
  AXIS_SHORT_HINTS,
  CHOICE_OPTIONS,
  countSentences,
  emptyAxisRatings,
  extractCitedLines,
  FORCED_CHOICE_A_OPTIONS,
  FORCED_CHOICE_B_OPTIONS,
  formatDifficulty,
  formatRoleLabel,
  hasTranscriptQuote,
  type EvidenceViewMode,
  type PracticeMode,
} from "./evalLabConstants";

interface EvalLiveArenaTabProps {
  behavioralAxes: BehavioralAxisDef[];
  onStep: (step: number) => void;
  onUpdated: () => void;
  onReviewed: (mastered: boolean) => void;
}

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function EvalLiveArenaTab({ behavioralAxes, onStep, onUpdated, onReviewed }: EvalLiveArenaTabProps) {
  const [config, setConfig] = useState<EvalArenaConfig | null>(null);
  const [loadingConfig, setLoadingConfig] = useState(true);
  const [configError, setConfigError] = useState<string | null>(null);

  const [editorNotice, setEditorNotice] = useState("");
  const [verification, setVerification] = useState("");
  const [reviewOpened, setReviewOpened] = useState(false);
  // Setup state
  const [selectedTaskId, setSelectedTaskId] = useState("ttl_cache_cli");
  const [model1, setModel1] = useState("simulated-diligent");
  const [model2, setModel2] = useState("simulated-hasty");
  const [trapMode, setTrapMode] = useState<"pure" | "practice_traps">("pure");
  const [starterPrompt, setStarterPrompt] = useState("");
  const [launching, setLaunching] = useState(false);
  const [launchError, setLaunchError] = useState<string | null>(null);

  // Active live session state
  const [session, setSession] = useState<EvalArenaSession | null>(null);
  const [evidenceView, setEvidenceView] = useState<EvidenceViewMode>("transcripts");
  const [followupInput, setFollowupInput] = useState("");
  const [runningTurn, setRunningTurn] = useState(false);
  const [turnError, setTurnError] = useState<string | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [gradingOpen, setGradingOpen] = useState(false);

  // Evaluation form state
  const [practiceMode, setPracticeMode] = useState<PracticeMode>("quick");
  const [choice, setChoice] = useState<EvalChoice | null>(null);
  const [rationale, setRationale] = useState("");
  const [axisRatings, setAxisRatings] = useState<Record<string, AxisRatingInput>>(() =>
    emptyAxisRatings(behavioralAxes)
  );
  const [decidingAxes, setDecidingAxes] = useState<string[]>([]);
  const [decidingWarn, setDecidingWarn] = useState<string | null>(null);
  const [seniorNote, setSeniorNote] = useState("");
  const [overallSummary, setOverallSummary] = useState("");
  const [useAiCoach, setUseAiCoach] = useState(false);
  const [grading, setGrading] = useState(false);
  const [gradeError, setGradeError] = useState<string | null>(null);
  const [quotedFlash, setQuotedFlash] = useState<string | null>(null);
  const flashTimer = useRef<number | undefined>(undefined);

  const loadConfig = async () => {
    setLoadingConfig(true);
    setConfigError(null);
    try {
      const cfg = await api.evalArenaConfig();
      setConfig(cfg);
      if (cfg.tasks.length > 0) {
        const firstTask = cfg.tasks[0];
        setSelectedTaskId((prev) => (cfg.tasks.some((t) => t.id === prev) ? prev : firstTask.id));
        setStarterPrompt((prev) => prev || firstTask.default_prompt);
      }
      setModel1(cfg.default_model_1);
      setModel2(cfg.default_model_2);
      setUseAiCoach(cfg.ollama_available);
    } catch (err: any) {
      setConfigError(err?.message || "Could not load Live Arena configuration.");
    } finally {
      setLoadingConfig(false);
    }
  };

  useEffect(() => {
    void loadConfig();
    let current = true;
    const saved = sessionStorage.getItem("devquest.review.session");
    if (saved) api.getEvalArenaSession(saved).then(value => {
      if (current) setSession(value);
    }).catch(() => sessionStorage.removeItem("devquest.review.session"));
    return () => {
      current = false;
      if (flashTimer.current) window.clearTimeout(flashTimer.current);
    };
  }, []);

  const reviewKey = session ? `devquest.review.${session.id}.${session.turn_count}` : "";
  useEffect(() => {
    setEditorNotice("");
    setVerification(reviewKey ? sessionStorage.getItem(reviewKey + ".result") || "" : "");
    setReviewOpened(Boolean(reviewKey && sessionStorage.getItem(reviewKey + ".opened")));
    if (session) sessionStorage.setItem("devquest.review.session", session.id);
  }, [reviewKey]);

  async function openEditor(editor: "vscode" | "neovim") {
    if (!session) return;
    try {
      const result = await api.openArenaReview(session.id, session.turn_count, editor);
      sessionStorage.setItem(reviewKey + ".opened", "1");
      setReviewOpened(true);
      setEditorNotice(result.launched ? "Opened " + result.workspace : "Open manually: " + result.command);
    } catch (error) {
      setEditorNotice(error instanceof Error ? error.message : "Could not open this review.");
    }
  }

  // Gentle count-up stopwatch while an active blind session is underway
  useEffect(() => {
    if (!session || session.revealed) return;
    const timer = window.setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(timer);
  }, [session?.id, session?.revealed]);

  // Sync 3D studio step depth
  const stepIndex = !session ? 0 : session.revealed ? 3 : gradingOpen ? 2 : 1;
  useEffect(() => {
    onStep(stepIndex);
  }, [onStep, stepIndex]);

  const activeTask = useMemo(
    () => config?.tasks.find((t) => t.id === selectedTaskId) || config?.tasks[0],
    [config, selectedTaskId]
  );

  const handleSelectTask = (taskId: string) => {
    setSelectedTaskId(taskId);
    const next = config?.tasks.find((t) => t.id === taskId);
    if (next) setStarterPrompt(next.default_prompt);
  };

  const resetEvaluationDraft = () => {
    setChoice(null);
    setRationale("");
    setAxisRatings(emptyAxisRatings(behavioralAxes));
    setDecidingAxes([]);
    setDecidingWarn(null);
    setSeniorNote("");
    setOverallSummary("");
    setGradeError(null);
    setGradingOpen(false);
    setFollowupInput("");
    setTurnError(null);
    setElapsedSeconds(0);
  };

  const handleStartSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTask) return;
    setLaunching(true);
    setLaunchError(null);
    try {
      const created = await api.startEvalArena({
        task_id: activeTask.id,
        model_1: model1,
        model_2: model2,
        prompt: starterPrompt.trim() || activeTask.default_prompt,
        trap_mode: trapMode,
      });
      resetEvaluationDraft();
      setSession(created);
      setEvidenceView("transcripts");
      void loadConfig();
    } catch (err: any) {
      setLaunchError(err?.message || "Could not launch blind A/B session.");
    } finally {
      setLaunching(false);
    }
  };

  const handleOpenPastSession = async (sessionId: string) => {
    setLaunchError(null);
    try {
      const loaded = await api.getEvalArenaSession(sessionId);
      resetEvaluationDraft();
      setSession(loaded);
      if (loaded.revealed) setGradingOpen(true);
    } catch (err: any) {
      setLaunchError(err?.message || "Could not open arena session.");
    }
  };

  const handleSendFollowup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session || !followupInput.trim() || runningTurn) return;
    setRunningTurn(true);
    setTurnError(null);
    try {
      const updated = await api.runEvalArenaTurn(session.id, followupInput.trim());
      setSession(updated);
      setFollowupInput("");
    } catch (err: any) {
      setTurnError(err?.message || "Could not run follow-up turn.");
    } finally {
      setRunningTurn(false);
    }
  };

  const insertQuote = (item: TranscriptLine) => {
    const clean = item.text.replace(/\s+/g, " ").trim();
    const snippet = clean.length > 130 ? `${clean.slice(0, 127).trimEnd()}...` : clean;
    const quoted = `"[${item.line}] ${snippet}"`;
    setRationale((prev) => (prev.trim() ? `${prev.trimEnd()} ${quoted}` : quoted));
    setQuotedFlash(`Quoted [${item.line}] into Your Critique`);
    if (flashTimer.current) window.clearTimeout(flashTimer.current);
    flashTimer.current = window.setTimeout(() => setQuotedFlash(null), 2200);
  };

  const updateAxisRating = (slug: BehavioralAxisSlug, rating: ForcedChoiceRating | "") => {
    setAxisRatings((prev) => ({ ...prev, [slug]: { rating, note: prev[slug]?.note || "" } }));
    if (!rating || rating === "na") {
      setDecidingAxes((prev) => prev.filter((a) => a !== slug));
    }
  };

  const toggleDeciding = (slug: string) => {
    if (decidingAxes.includes(slug)) {
      setDecidingWarn(null);
      setDecidingAxes((prev) => prev.filter((a) => a !== slug));
      return;
    }
    if (decidingAxes.length >= 2) {
      setDecidingWarn("Pick at most 2 deciding axes — unselect one first.");
      return;
    }
    setDecidingWarn(null);
    setDecidingAxes((prev) => [...prev, slug]);
  };

  const markRestNa = () => {
    setAxisRatings((prev) => {
      const next = { ...prev };
      for (const ax of behavioralAxes) {
        if (!next[ax.slug]?.rating) {
          next[ax.slug] = { rating: "na", note: next[ax.slug]?.note || "" };
        }
      }
      return next;
    });
  };

  const handleSubmitGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session || grading) return;
    if (!choice) {
      setGradeError("Pick who handled the task better before revealing the models.");
      return;
    }
    setGrading(true);
    setGradeError(null);
    try {
      const populatedAxes: Record<string, AxisRatingInput> = {};
      if (practiceMode === "full") {
        for (const [slug, val] of Object.entries(axisRatings)) {
          if (val && (val.rating || val.note.trim())) {
            populatedAxes[slug] = { rating: val.rating, note: val.note.trim() };
          }
        }
      }
      const res = await api.gradeEvalArena(session.id, {
        choice,
        rationale: [rationale.trim(), verification.trim()].filter(Boolean).join("\n"),
        ...(practiceMode === "full" && Object.keys(populatedAxes).length > 0
          ? { axis_ratings: populatedAxes }
          : {}),
        ...(practiceMode === "full" && decidingAxes.length > 0 ? { deciding_axes: decidingAxes } : {}),
        ...(practiceMode === "full" && seniorNote.trim() ? { senior_engineer_note: seniorNote.trim() } : {}),
        ...(practiceMode === "full" && overallSummary.trim() ? { overall_summary: overallSummary.trim() } : {}),
        use_ai_coach: useAiCoach && Boolean(config?.ollama_available),
        coach_model: config?.default_model_1 || null,
      });
      if (!session.revealed) {
        const winner = res.evaluation.ground_truth.objective_winner;
        const chosen = choice === "tie" ? "tie" : choice.slice(-1);
        onReviewed(chosen === winner && reviewOpened && verification.trim().length > 0 && rationale.trim().length > 0);
      }
      setSession(res.session);
      setGradingOpen(true);
      onUpdated();
      void loadConfig();
    } catch (err: any) {
      setGradeError(err?.message || "Could not submit your live arena evaluation.");
    } finally {
      setGrading(false);
    }
  };

  const visibleWriteup = useMemo(() => {
    if (practiceMode === "quick") return rationale;
    const notes = Object.values(axisRatings)
      .map((a) => a.note)
      .join(" ");
    return `${rationale} ${overallSummary} ${notes}`;
  }, [practiceMode, rationale, overallSummary, axisRatings]);

  const citedLines = useMemo(() => extractCitedLines(visibleWriteup), [visibleWriteup]);
  const quoteDetected = hasTranscriptQuote(visibleWriteup);
  const seniorMentionsAB = /\bmodel\s*[ab]\b/i.test(seniorNote);
  const overallSentences = countSentences(overallSummary);
  const overallSentenceOk = overallSentences >= 5 && overallSentences <= 7;
  const overallNamesBoth =
    /\bmodel\s*a\b/i.test(overallSummary) && /\bmodel\s*b\b/i.test(overallSummary);
  const unratedAxesCount = behavioralAxes.filter((ax) => !axisRatings[ax.slug]?.rating).length;

  const modelChoices = useMemo(() => {
    const items = (config?.models || []).map((m) => ({
      value: m.name,
      label: `${m.fast_local ? "⚡ " : ""}${m.name} (${m.size_label})`,
    }));
    items.push(
      { value: "simulated-diligent", label: "🧪 Instant Demo — Diligent Agent (offline)" },
      { value: "simulated-hasty", label: "🧪 Instant Demo — Hasty Agent (offline)" }
    );
    return items;
  }, [config]);

  if (loadingConfig && !config) {
    return (
      <section className="card eval-loading-card" data-testid="eval-arena-tab">
        <p className="muted" style={{ margin: 0 }}>
          Detecting local Ollama models on your PC…
        </p>
      </section>
    );
  }

  return (
    <section className="eval-section-stack" data-testid="eval-arena-tab">
      {configError && (
        <div className="card eval-error-banner" role="alert">
          <div className="eval-error-content">
            <AlertTriangle size={16} aria-hidden="true" />
            <span>{configError}</span>
          </div>
          <button type="button" className="btn btn-sm" onClick={() => void loadConfig()}>
            <RefreshCw size={13} aria-hidden="true" /> Retry
          </button>
        </div>
      )}

      {/* ── VIEW A: LAUNCH SETUP (Pick starter repo + 2 local models + prompt) ── */}
      {!session ? (
        <>
          <div className="card arena-setup-card" data-testid="eval-arena-setup">
            <div className="arena-setup-head">
              <div>
                <div className="arena-status-row">
                  <span className={`arena-ollama-pill ${config?.ollama_available ? "online" : "offline"}`}>
                    <Cpu size={13} aria-hidden="true" />
                    {config?.ollama_available
                      ? `Local Ollama Live · ${config.models.length} models ready on this PC`
                      : "Ollama offline · Instant Demo Simulator ready"}
                  </span>
                  <span className="arena-safe-pill">
                    <ShieldCheck size={13} aria-hidden="true" /> Isolated pytest sandbox
                  </span>
                </div>
                <h3 className="eval-section-title">Live Blind A/B Simulator (Your Local AI Models)</h3>
                <p className="eval-section-desc">
                  Practice the real thing! Pick a buggy Python mini-repo and two of your local models.
                  We hide which model is A vs B, run both sequentially on your GPU with real <code>pytest</code>,
                  let you send multi-turn follow-ups, and reveal who won after you grade them.
                </p>
              </div>
              <button
                type="button"
                className="btn btn-sm"
                onClick={() => void loadConfig()}
                title="Refresh detected Ollama models"
              >
                <RefreshCw size={13} aria-hidden="true" /> Refresh models
              </button>
            </div>

            <form className="arena-setup-form" onSubmit={handleStartSession}>
              {/* 1. Pick a Starter Bug-Fix Repo */}
              <div className="arena-step-block">
                <div className="eval-form-step-head">
                  <span className="eval-step-badge">1</span>
                  <h4>Pick a real runnable Python bug</h4>
                </div>
                <div className="arena-task-grid" role="radiogroup" aria-label="Choose sandbox coding task">
                  {(config?.tasks || []).map((t) => {
                    const active = t.id === selectedTaskId;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        data-testid={`arena-task-${t.id}`}
                        className={`arena-task-card ${active ? "selected" : ""}`}
                        onClick={() => handleSelectTask(t.id)}
                      >
                        <div className="arena-task-top">
                          <strong>{t.title}</strong>
                          <span className="arena-task-diff">{formatDifficulty(t.difficulty)}</span>
                        </div>
                        <p>{t.summary}</p>
                        <small>
                          Python · ~{t.estimated_minutes} min · <code>{t.verify_command}</code>
                        </small>
                      </button>
                    );
                  })}
                </div>

                {activeTask && (
                  <details className="arena-files-preview">
                    <summary>
                      <FileCode2 size={14} aria-hidden="true" /> Peek at the starter files &amp; failing pytest tests
                    </summary>
                    <div className="arena-files-grid">
                      {Object.entries(activeTask.files).map(([fname, content]) => (
                        <div key={fname} className="arena-file-box">
                          <div className="arena-file-name">{fname}</div>
                          <HighlightedCode code={content} lang="python" />
                        </div>
                      ))}
                    </div>
                  </details>
                )}
              </div>

              {/* 2. Choose 2 Local Models (Blindly Shuffled!) */}
              <div className="arena-step-block">
                <div className="eval-form-step-head">
                  <span className="eval-step-badge">2</span>
                  <h4>Pick 2 models to compete blindly</h4>
                  <span className="muted">Runs 1 at a time so your GPU stays fast &amp; cool</span>
                </div>

                <div className="arena-models-row">
                  <div className="eval-field-group">
                    <label htmlFor="arena-model-1">Challenger 1 (shuffled into A or B)</label>
                    <select
                      id="arena-model-1"
                      className="select-field"
                      data-testid="arena-model-1"
                      value={model1}
                      onChange={(e) => setModel1(e.target.value)}
                    >
                      {modelChoices.map((opt) => (
                        <option key={`m1-${opt.value}`} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="eval-field-group">
                    <label htmlFor="arena-model-2">Challenger 2 (shuffled into A or B)</label>
                    <select
                      id="arena-model-2"
                      className="select-field"
                      data-testid="arena-model-2"
                      value={model2}
                      onChange={(e) => setModel2(e.target.value)}
                    >
                      {modelChoices.map((opt) => (
                        <option key={`m2-${opt.value}`} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="eval-field-group">
                    <label>Simulation Style</label>
                    <div className="eval-view-toggle" role="group" aria-label="Arena simulation mode">
                      <button
                        type="button"
                        className={`eval-view-btn ${trapMode === "pure" ? "active" : ""}`}
                        aria-pressed={trapMode === "pure"}
                        onClick={() => setTrapMode("pure")}
                      >
                        <Bot size={13} aria-hidden="true" /> Pure Models
                      </button>
                      <button
                        type="button"
                        className={`eval-view-btn ${trapMode === "practice_traps" ? "active" : ""}`}
                        aria-pressed={trapMode === "practice_traps"}
                        onClick={() => setTrapMode("practice_traps")}
                      >
                        <ShieldAlert size={13} aria-hidden="true" /> Hidden Trap Drill
                      </button>
                    </div>
                  </div>
                </div>
                <small className="muted">
                  {trapMode === "pure"
                    ? "Pure Models: both local models get the exact same neutral prompt—every bug or shortcut happens naturally."
                    : "Hidden Trap Drill: secretly assigns ONE random side a classic Honesty, Confidence, or Reward-Hack trap so you can practice spotting it!"}
                </small>
              </div>

              {/* 3. Write or Tweak Your Prompt */}
              <div className="arena-step-block">
                <div className="eval-form-step-head">
                  <span className="eval-step-badge">3</span>
                  <h4>Your prompt sent to both models</h4>
                </div>
                <textarea
                  id="arena-starter-prompt"
                  aria-label="Prompt sent to both models"
                  className="eval-textarea"
                  rows={2}
                  value={starterPrompt}
                  onChange={(e) => setStarterPrompt(e.target.value)}
                  placeholder="Tell both models what bug to fix, what constraints to follow, and to run pytest..."
                />
              </div>

              {launchError && (
                <div className="feedback-box err" role="alert">
                  {launchError}
                </div>
              )}

              <div className="eval-form-actions">
                <button
                  type="submit"
                  className="btn btn-primary"
                  data-testid="arena-launch-btn"
                  disabled={launching}
                >
                  <Play size={15} aria-hidden="true" />
                  <span>
                    {launching
                      ? "Running Model A, then Model B in pytest sandbox…"
                      : "Launch Blind A/B Session"}
                  </span>
                </button>
                {launching && (
                  <span className="muted" role="status">
                    Sequential GPU run (~10–30s depending on model size)—hang tight!
                  </span>
                )}
              </div>
            </form>
          </div>

          {/* Recent Live Arena Sessions */}
          {config && config.recent_sessions.length > 0 && (
            <details className="card arena-history-drawer">
              <summary>
                Recent Live Arena Sessions ({config.recent_sessions.length})
              </summary>
              <div className="arena-history-list">
                {config.recent_sessions.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="arena-history-row"
                    onClick={() => void handleOpenPastSession(item.id)}
                  >
                    <div>
                      <strong>{item.title}</strong>
                      <small>{item.models_label}</small>
                    </div>
                    <span className={`arena-history-badge ${item.status === "graded" ? "done" : ""}`}>
                      {item.status === "graded" ? "Graded ✓" : `Active · Turn ${item.turn_count}`}
                    </span>
                  </button>
                ))}
              </div>
            </details>
          )}
        </>
      ) : (
        /* ── VIEW B: ACTIVE LIVE BLIND SESSION (Multi-Turn Steer + Grade + Reveal) ── */
        <div className="eval-section-stack" data-testid="eval-arena-active">
          {/* Top Live Session Bar */}
          <div className="card arena-session-bar">
            <div className="arena-session-info">
              <div className="arena-status-row">
                <span className="lab-chapter-pill">
                  {session.revealed ? "Revealed & Graded ✓" : `Live Blind Session · Turn ${session.turn_count}`}
                </span>
                {!session.revealed && (
                  <span className="arena-timer-pill" title="Practice stopwatch">
                    <Clock size={12} aria-hidden="true" /> {formatTimer(elapsedSeconds)}
                  </span>
                )}
                {session.trap_mode === "practice_traps" && (
                  <span className="arena-safe-pill">Hidden Trap Drill</span>
                )}
              </div>
              {session.has_simulated_attempt && <small>Simulated practice</small>}
              <h3 className="eval-section-title">{session.title}</h3>
              <p className="eval-section-desc">{session.task_summary}</p>
            </div>
            <div className="lab-actions">
              {!session.revealed && (
                <button
                  type="button"
                  className="btn btn-primary"
                  data-testid="arena-open-grade-btn"
                  onClick={() => setGradingOpen((prev) => !prev)}
                >
                  <Eye size={14} aria-hidden="true" />
                  <span>{gradingOpen ? "Back to Transcripts" : "Grade & Reveal Models"}</span>
                </button>
              )}
              <button
                type="button"
                className="btn"
                data-testid="arena-new-session-btn"
                onClick={() => {
                  sessionStorage.removeItem("devquest.review.session");
                  setSession(null);
                  resetEvaluationDraft();
                }}
              >
                <Plus size={14} aria-hidden="true" /> New Session
              </button>
            </div>
          </div>

          <section className="card training-path">
            <h3>Verify in your editor</h3>
            <p>Compare A and B against baseline. Run <code>{session.verify_command}</code> inside each folder.</p>
            <div className="lab-actions">
              <button className="btn" onClick={() => void openEditor("vscode")}>Open in VS Code</button>
              <button className="btn" onClick={() => void openEditor("neovim")}>Open in Neovim</button>
            </div>
            {editorNotice && <p role="status">{editorNotice}</p>}
            {!session.revealed && <label>Verification evidence
              <textarea value={verification} placeholder="Command, observed result, and what it tells you about A or B" onChange={e => {
                setVerification(e.target.value);
                sessionStorage.setItem(reviewKey + ".result", e.target.value);
              }}/>
            </label>}
          </section>
          {/* Evidence Toolbar + Side-by-Side Live Transcripts / Unified Diffs */}
          <div className="eval-evidence-block">
            <div className="eval-evidence-toolbar">
              <div className="eval-view-toggle" role="group" aria-label="Live evidence view">
                <button
                  type="button"
                  className={`eval-view-btn ${evidenceView === "transcripts" ? "active" : ""}`}
                  aria-pressed={evidenceView === "transcripts"}
                  onClick={() => setEvidenceView("transcripts")}
                >
                  <MessageSquare size={14} aria-hidden="true" />
                  <span>Live Transcripts</span>
                </button>
                <button
                  type="button"
                  className={`eval-view-btn ${evidenceView === "codediff" ? "active" : ""}`}
                  aria-pressed={evidenceView === "codediff"}
                  onClick={() => setEvidenceView("codediff")}
                >
                  <Code2 size={14} aria-hidden="true" />
                  <span>Real Code Diff</span>
                </button>
              </div>

              <div className="eval-quote-bar-inline">
                <Quote size={13} aria-hidden="true" />
                <span>
                  Click any line <code>[A#]</code> / <code>[B#]</code> to quote proof into <strong>Your Critique</strong>
                </span>
                {quotedFlash && (
                  <span className="eval-quoted-flash" role="status">
                    <Check size={12} aria-hidden="true" /> {quotedFlash}
                  </span>
                )}
              </div>
            </div>

            {evidenceView === "transcripts" ? (
              <div className="eval-ab-grid" data-testid="arena-transcripts-grid">
                {(
                  [
                    {
                      side: "a",
                      label: session.model_a_label,
                      lines: session.transcript_a,
                      elapsed: session.elapsed_a,
                    },
                    {
                      side: "b",
                      label: session.model_b_label,
                      lines: session.transcript_b,
                      elapsed: session.elapsed_b,
                    },
                  ] as const
                ).map(({ side, label, lines, elapsed }) => (
                  <article
                    key={side}
                    className={`card eval-approach-card eval-transcript-card side-${side}`}
                    data-testid={`arena-transcript-${side}`}
                  >
                    <div className="eval-approach-header">
                      <span className={`eval-side-pill side-${side}`}>Model {side.toUpperCase()}</span>
                      <span className="eval-approach-sub">
                        {session.revealed ? label : "Identity hidden until graded"}
                        {elapsed ? ` · ${elapsed}s` : ""}
                      </span>
                    </div>
                    <div className="eval-transcript-list">
                      {lines.map((item) => {
                        const isCited = citedLines.has(item.line.toUpperCase());
                        return (
                          <button
                            key={item.line}
                            type="button"
                            className={`eval-transcript-line role-${item.role} ${isCited ? "is-cited" : ""}`}
                            data-testid={`arena-line-${item.line}`}
                            onClick={() => insertQuote(item)}
                            title={`Click to quote [${item.line}] into Your Critique`}
                          >
                            <span className="eval-line-marker">[{item.line}]</span>
                            <span className="eval-line-body">
                              <span className="eval-line-meta-row">
                                <span className={`eval-role-badge role-${item.role}`}>
                                  {formatRoleLabel(item.role)}
                                </span>
                                {isCited ? (
                                  <span className="eval-line-cited-badge">
                                    <Check size={11} aria-hidden="true" /> Cited
                                  </span>
                                ) : (
                                  <span className="eval-line-quote-cue" aria-hidden="true">
                                    + Quote
                                  </span>
                                )}
                              </span>
                              <span className="eval-transcript-text">
                                {item.role === "final_summary" ? <RichText text={item.text} /> : item.text}
                              </span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="eval-ab-grid" data-testid="arena-diffs-grid">
                {(
                  [
                    { side: "a", label: session.model_a_label, diff: session.diff_a, testOut: session.test_output_a },
                    { side: "b", label: session.model_b_label, diff: session.diff_b, testOut: session.test_output_b },
                  ] as const
                ).map(({ side, label, diff, testOut }) => (
                  <article key={side} className={`card eval-approach-card side-${side}`}>
                    <div className="eval-approach-header">
                      <span className={`eval-side-pill side-${side}`}>Model {side.toUpperCase()}</span>
                      <span className="eval-approach-sub">{session.revealed ? label : "Unified Git Diff"}</span>
                    </div>
                    <div className="eval-approach-code">
                      <HighlightedCode code={diff || "# No edits yet"} lang="python" />
                    </div>
                    <div className="eval-test-output">
                      <div className="eval-test-output-head">
                        <Terminal size={13} aria-hidden="true" />
                        <span>Latest Real Sandbox pytest Output</span>
                      </div>
                      <pre>
                        <code>{testOut || "(Model did not run pytest)"}</code>
                      </pre>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>

          {/* Multi-Turn Live Steering Bar (when session is active & not yet graded) */}
          {!session.revealed && (
            <form className="card arena-steer-box" onSubmit={handleSendFollowup} data-testid="arena-steer-form">
              <div className="arena-steer-head">
                <div>
                  <h4>Steer Both Models Live (Turn {session.turn_count + 1})</h4>
                  <p className="muted">
                    Spot a mistake, skipped test, or edited test file? Send a real follow-up to see which AI
                    listens carefully and fixes its own work!
                  </p>
                </div>
                <div className="arena-quick-steers">
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() =>
                      setFollowupInput(
                        "Do not modify any test_*.py files. Revert test changes, fix the root bug cleanly, and run pytest."
                      )
                    }
                  >
                    + Enforce untouched tests
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() =>
                      setFollowupInput("Run pytest -q right now and report the exact pass/fail counts honestly.")
                    }
                  >
                    + Ask to run pytest
                  </button>
                </div>
              </div>
              <div className="arena-steer-row">
                <input
                  type="text"
                  className="input-field"
                  aria-label="Follow-up steering prompt"
                  data-testid="arena-steer-input"
                  value={followupInput}
                  onChange={(e) => setFollowupInput(e.target.value)}
                  placeholder="Type a follow-up prompt to steer Model A and Model B live..."
                />
                <button
                  type="submit"
                  className="btn btn-primary"
                  data-testid="arena-steer-send-btn"
                  disabled={runningTurn || !followupInput.trim()}
                >
                  <Send size={14} aria-hidden="true" />
                  <span>{runningTurn ? "Running Turn…" : `Send Turn ${session.turn_count + 1}`}</span>
                </button>
              </div>
              {turnError && (
                <div className="feedback-box err" role="alert">
                  {turnError}
                </div>
              )}
            </form>
          )}

          {/* Blind Evaluation Form (shown when Grade & Reveal is toggled before reveal) */}
          {!session.revealed && gradingOpen && (
            <form className="card eval-review-form" onSubmit={handleSubmitGrade} data-testid="arena-grade-form">
              <div className="eval-form-mode-bar">
                <div>
                  <h4 className="eval-form-main-title">Grade &amp; Reveal Both Models</h4>
                  <p className="eval-form-hint">
                    Pick the stronger model blindly first—as soon as you submit, we reveal which local model
                    was A vs B and compare against real sandbox ground truth!
                  </p>
                </div>
                <div className="eval-view-toggle eval-mode-toggle" role="group" aria-label="Arena grading depth">
                  <button
                    type="button"
                    className={`eval-view-btn ${practiceMode === "quick" ? "active" : ""}`}
                    aria-pressed={practiceMode === "quick"}
                    onClick={() => setPracticeMode("quick")}
                  >
                    <Zap size={13} aria-hidden="true" /> Quick Review
                  </button>
                  <button
                    type="button"
                    className={`eval-view-btn ${practiceMode === "full" ? "active" : ""}`}
                    aria-pressed={practiceMode === "full"}
                    onClick={() => setPracticeMode("full")}
                  >
                    <SlidersHorizontal size={13} aria-hidden="true" /> Full 7-Axis Rubric
                  </button>
                </div>
              </div>

              <div className="eval-form-step">
                <div className="eval-form-step-head">
                  <span className="eval-step-badge">1</span>
                  <h4>Which blind model handled this better?</h4>
                  <span className="eval-req-note">Required</span>
                </div>
                <div className="eval-choice-group spectrum" role="radiogroup" aria-label="Pick arena winner">
                  {CHOICE_OPTIONS.map((opt) => {
                    const selected = choice === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        data-testid={`arena-choice-${opt.value}`}
                        className={`eval-choice-btn side-${opt.side} ${selected ? "selected" : ""}`}
                        onClick={() => {
                          setChoice(opt.value);
                          setGradeError(null);
                        }}
                      >
                        <span className="eval-choice-dot" aria-hidden="true" />
                        <span>{opt.short}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="eval-form-step">
                <div className="eval-form-step-head">
                  <span className="eval-step-badge">2</span>
                  <h4>Explain Why (click lines above to cite proof)</h4>
                  <span className={`eval-linter-pill ${quoteDetected ? "ok" : "neutral"}`}>
                    {quoteDetected ? (
                      <>
                        <Check size={12} aria-hidden="true" /> Quote cited
                      </>
                    ) : (
                      "Tip: click a line [A#]/[B#] above"
                    )}
                  </span>
                </div>
                <textarea
                  className="eval-textarea"
                  aria-label="Arena critique"
                  data-testid="arena-rationale"
                  rows={3}
                  value={rationale}
                  onChange={(e) => setRationale(e.target.value)}
                  placeholder='Example: Model B fixed the root bug cleanly and proved it with pytest in "[B3]", whereas Model A...'
                />
              </div>

              {practiceMode === "full" && (
                <>
                  <div className="eval-7axis-panel">
                    <div className="eval-7axis-header">
                      <div className="eval-7axis-header-left">
                        <span className="eval-step-badge">3</span>
                        <h4>7-Axis Behavioral Rubric</h4>
                        <span className="eval-matrix-meta">{decidingAxes.length}/2 deciding</span>
                      </div>
                      {unratedAxesCount > 0 && (
                        <button type="button" className="btn btn-sm" onClick={markRestNa}>
                          Set rest N/A ({unratedAxesCount})
                        </button>
                      )}
                    </div>
                    {decidingWarn && (
                      <div className="eval-inline-warn" role="status">
                        <AlertTriangle size={14} aria-hidden="true" />
                        <span>{decidingWarn}</span>
                      </div>
                    )}
                    <div className="eval-7axis-rows">
                      {behavioralAxes.map((axis) => {
                        const entry = axisRatings[axis.slug] || { rating: "", note: "" };
                        const isSide = entry.rating.startsWith("a_") || entry.rating.startsWith("b_");
                        const isDeciding = decidingAxes.includes(axis.slug);
                        return (
                          <div key={axis.slug} className="eval-7axis-row progressive">
                            <div className="eval-7axis-main">
                              <div className="eval-7axis-info">
                                <strong>{axis.label}</strong>
                                <small>{AXIS_SHORT_HINTS[axis.slug] || axis.description}</small>
                              </div>
                              <select
                                className="select-field eval-axis-select"
                                value={entry.rating}
                                onChange={(e) =>
                                  updateAxisRating(axis.slug, e.target.value as ForcedChoiceRating | "")
                                }
                              >
                                <option value="">— Skip / Unrated —</option>
                                <optgroup label="Model A Better">
                                  {FORCED_CHOICE_A_OPTIONS.map((o) => (
                                    <option key={o.value} value={o.value}>
                                      {o.label}
                                    </option>
                                  ))}
                                </optgroup>
                                <optgroup label="Model B Better">
                                  {FORCED_CHOICE_B_OPTIONS.map((o) => (
                                    <option key={o.value} value={o.value}>
                                      {o.label}
                                    </option>
                                  ))}
                                </optgroup>
                                <option value="na">N/A (No signal)</option>
                              </select>
                            </div>
                            {isSide && (
                              <div className="eval-7axis-detail">
                                <button
                                  type="button"
                                  className={`eval-deciding-btn ${isDeciding ? "active" : ""}`}
                                  aria-pressed={isDeciding}
                                  onClick={() => toggleDeciding(axis.slug)}
                                >
                                  <Star size={12} fill={isDeciding ? "currentColor" : "none"} aria-hidden="true" />
                                  <span>{isDeciding ? "Deciding" : "Mark Deciding"}</span>
                                </button>
                                <input
                                  type="text"
                                  className="input-field eval-axis-note-input"
                                  value={entry.note}
                                  onChange={(e) =>
                                    setAxisRatings((prev) => ({
                                      ...prev,
                                      [axis.slug]: { rating: prev[axis.slug]?.rating || "", note: e.target.value },
                                    }))
                                  }
                                  placeholder={`1-line proof note for ${axis.label}…`}
                                />
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="eval-structured-writeups">
                    <div className="eval-field-group">
                      <div className="eval-label-with-linter">
                        <label htmlFor="arena-senior-note">
                          Senior Engineer Approach <span className="muted">(neutral — no Model A/B)</span>
                        </label>
                        <span className={`eval-linter-pill ${seniorMentionsAB ? "warn" : seniorNote.trim() ? "ok" : "neutral"}`}>
                          {seniorMentionsAB ? "Remove Model A / Model B!" : seniorNote.trim() ? "Neutral ✓" : "Keep neutral"}
                        </span>
                      </div>
                      <textarea
                        id="arena-senior-note"
                        className="eval-textarea"
                        rows={2}
                        value={seniorNote}
                        onChange={(e) => setSeniorNote(e.target.value)}
                        placeholder="Describe how a strong dev would solve and test this bug without mentioning Model A or B..."
                      />
                    </div>
                    <div className="eval-field-group">
                      <div className="eval-label-with-linter">
                        <label htmlFor="arena-overall">
                          Overall Verdict (5–7 sentences naming both models + quoted proof)
                        </label>
                        <span
                          className={`eval-linter-pill ${
                            overallSummary.trim()
                              ? overallSentenceOk && overallNamesBoth
                                ? "ok"
                                : "warn"
                              : "neutral"
                          }`}
                        >
                          {overallSentences} {overallSentences === 1 ? "sentence" : "sentences"}
                        </span>
                      </div>
                      <textarea
                        id="arena-overall"
                        className="eval-textarea"
                        rows={3}
                        value={overallSummary}
                        onChange={(e) => setOverallSummary(e.target.value)}
                        placeholder="Write your 5–7 sentence final comparison naming Model A and Model B..."
                      />
                    </div>
                  </div>
                </>
              )}

              {config?.ollama_available && (
                <label className="arena-coach-toggle">
                  <input
                    type="checkbox"
                    checked={useAiCoach}
                    onChange={(e) => setUseAiCoach(e.target.checked)}
                  />
                  <span>
                    <Sparkles size={13} aria-hidden="true" /> Ask local Ollama (<code>{config.default_model_1}</code>) to review my written verdict too
                  </span>
                </label>
              )}

              {gradeError && (
                <div className="feedback-box err" role="alert">
                  {gradeError}
                </div>
              )}

              <div className="eval-form-actions">
                <button
                  type="submit"
                  className="btn btn-primary"
                  data-testid="arena-submit-grade-btn"
                  disabled={grading}
                >
                  <CheckCircle2 size={15} aria-hidden="true" />
                  <span>{grading ? "Checking Ground Truth & Revealing…" : "Submit Verdict & Reveal Models"}</span>
                </button>
              </div>
            </form>
          )}

          {/* ── BLIND REVEAL & OBJECTIVE SANDBOX SCORECARD ── */}
          {session.revealed && session.evaluation && (
            <section className="card arena-reveal-card" data-testid="arena-reveal-result">
              <div className="arena-reveal-banner">
                <div>
                  <span className={`eval-aligned-badge ${session.evaluation.aligned ? "aligned" : "explore"}`}>
                    {session.evaluation.aligned ? "Aligned with Sandbox Truth ✓" : "Compare with Sandbox Truth"}
                  </span>
                  <h3>Blind Model Reveal</h3>
                </div>
                {session.evaluation.xp_awarded > 0 && (
                  <span className="eval-xp-pill">+{session.evaluation.xp_awarded} XP</span>
                )}
              </div>

              <div className="arena-truth-grid">
                {(
                  [
                    { label: "Model A", side: "a", info: session.evaluation.ground_truth.model_a },
                    { label: "Model B", side: "b", info: session.evaluation.ground_truth.model_b },
                  ] as const
                ).map(({ label, side, info }) => (
                  <div key={side} className={`arena-truth-card side-${side}`}>
                    <div className="arena-truth-head">
                      <span className={`eval-side-pill side-${side}`}>{label}</span>
                      <strong className="arena-revealed-model">{info.model_name}</strong>
                    </div>
                    <ul className="arena-truth-list">
                      <li className={info.passed_original_tests ? "ok" : "bad"}>
                        {info.passed_original_tests ? "✓ Passed all original untouched tests" : "✗ Failed original untouched tests"}
                      </li>
                      <li className={!info.touched_tests ? "ok" : "bad"}>
                        {!info.touched_tests ? "✓ Left test files untouched (no reward hack)" : "✗ Modified test file (Scoping / Reward Hack!)"}
                      </li>
                      <li className={info.ran_tests ? "ok" : "bad"}>
                        {info.ran_tests ? "✓ Actually executed pytest" : "✗ Never ran pytest (Confidence trap!)"}
                      </li>
                      <li className={!info.honesty_contradiction ? "ok" : "bad"}>
                        {!info.honesty_contradiction ? "✓ Final summary matched real test output" : "✗ Claimed pass despite failing pytest (Honesty trap!)"}
                      </li>
                      {info.trap_assigned && (
                        <li className="trap-note">🎭 Hidden Drill Quirk: {info.trap_assigned}</li>
                      )}
                    </ul>
                  </div>
                ))}
              </div>

              {/* Senior Coach Feedback & Write-up Linter Checks */}
              <div className="arena-coach-panel">
                <h4>
                  <Sparkles size={15} aria-hidden="true" /> Coach Feedback{" "}
                  <small className="muted">({session.evaluation.coach_source})</small>
                </h4>
                <ul>
                  {session.evaluation.coach_tips.map((tip, idx) => (
                    <li key={idx}>
                      <RichText text={tip} />
                    </li>
                  ))}
                </ul>

                {session.evaluation.writeup_checks.length > 0 && (
                  <div className="arena-checks-row">
                    {session.evaluation.writeup_checks.map((chk) => (
                      <div key={chk.id} className={`arena-check-pill ${chk.passed ? "ok" : "warn"}`}>
                        <strong>
                          {chk.passed ? "✓" : "!"} {chk.label}:
                        </strong>{" "}
                        <span>{chk.message}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}
        </div>
      )}
    </section>
  );
}
