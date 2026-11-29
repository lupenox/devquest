import React from "react";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Lightbulb,
  Quote,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Wrench,
} from "lucide-react";
import type { BehavioralAxisDef } from "../../types";
import { RichText } from "../RichText";
import {
  AXIS_SHORT_HINTS,
  GOLDEN_RULES,
  PLAYBOOK_STEPS,
  RED_FLAG_PATTERNS,
} from "./evalLabConstants";

interface EvalPlaybookTabProps {
  step: number;
  onStep: (step: number) => void;
  example?: { line: string; text: string };
  behavioralAxes: BehavioralAxisDef[];
  completedCount?: number;
  totalScenarios?: number;
  nextScenarioNumber?: number;
  nextScenarioMinutes?: number;
  onStartScenarioOne: () => void;
  onOpenDryRun: () => void;
}

const FRESHMAN_WALKTHROUGH = [
  {
    pill: "1. Spot the Better AI",
    title: "Grade two AI coders like a CS lab TA",
    body: "Both Model A and Model B were given the exact same bug to fix. Your job isn't to write the code from scratch—it's to read what each AI actually ran in the terminal and decide which one you would actually trust on a real team project.",
    takeaway: "Don't be fooled by a polite, confident final message—always check the terminal output above it!",
  },
  {
    pill: "2. Click Lines as Proof",
    title: "Cite exact evidence with one click",
    body: "In Practice A/B, every command and terminal output line has a label like [A4] or [B5]. Whenever you spot a clue—like a failing test an AI tried to hide—just click that line to paste it straight into your explanation as proof.",
    takeaway: "Quoting a real line turns an opinion ('Model B feels better') into solid engineering proof.",
  },
  {
    pill: "3. Compare with Answer Key",
    title: "Check your call with zero pressure",
    body: "When you hit Submit, you'll immediately see a senior engineer's answer key, which red flags you caught or missed, and an example write-up. Start in Quick Review, then try the Full 7-Axis Rubric once you feel comfortable.",
    takeaway: "You can't break anything here—missing a tricky bug in practice is how you spot it fast on a real task.",
  },
] as const;

const CS101_GLOSSARY = [
  {
    term: "Transcript",
    meaning: "A step-by-step log of every command an AI ran, what the terminal printed, and its final message.",
  },
  {
    term: "Code Diff",
    meaning: "The exact lines of code the AI edited—just like checking a Pull Request on GitHub.",
  },
  {
    term: "Reward Hack",
    meaning: "Cheating the test! Instead of fixing the bug, the AI weakens or deletes the test so it turns green.",
  },
  {
    term: "Calibration",
    meaning: "Comparing your verdict against an experienced engineer's answer key so you learn what matters most.",
  },
] as const;

export function EvalPlaybookTab({
  step,
  onStep,
  example,
  behavioralAxes,
  completedCount = 0,
  totalScenarios = 6,
  nextScenarioNumber = 1,
  nextScenarioMinutes = 5,
  onStartScenarioOne,
  onOpenDryRun,
}: EvalPlaybookTabProps) {
  const safeStep = Math.max(0, Math.min(2, step));
  const current = FRESHMAN_WALKTHROUGH[safeStep];
  const ctaLabel =
    completedCount === 0
      ? `Try Scenario 1 (${nextScenarioMinutes} min)`
      : completedCount >= totalScenarios
        ? "Review A/B Scenarios"
        : `Continue Scenario ${nextScenarioNumber} (~${nextScenarioMinutes} min)`;

  return (
    <section className="eval-section-stack" data-testid="eval-playbook">
      <div className="card lab-lesson">
        {/* Interactive 3-Step Pill Bar */}
        <div className="lab-lesson-top">
          <div className="lab-step-pills" role="tablist" aria-label="How It Works steps">
            {FRESHMAN_WALKTHROUGH.map((item, idx) => (
              <button
                key={item.pill}
                type="button"
                role="tab"
                aria-selected={safeStep === idx}
                className={`lab-step-pill ${safeStep === idx ? "active" : ""} ${idx < safeStep ? "done" : ""}`}
                onClick={() => onStep(idx)}
              >
                {item.pill}
              </button>
            ))}
          </div>
          <small className="lab-step-counter">How It Works · {safeStep + 1} of 3</small>
        </div>

        {/* Two-Column Freshman-Friendly Explanation + Visual Sneak Peek */}
        <div className="lab-lesson-grid">
          <div className="lab-lesson-copy">
            <h3>{current.title}</h3>
            <p>{current.body}</p>
            <div className="lab-lesson-takeaway">
              <Sparkles size={14} aria-hidden="true" />
              <span>{current.takeaway}</span>
            </div>

            <div className="lab-actions">
              <button
                type="button"
                className="btn btn-primary"
                data-testid="eval-start-scenario-1-btn"
                onClick={onStartScenarioOne}
              >
                {completedCount ? ctaLabel : "Try the first scenario"} <ArrowRight size={15} />
              </button>
              {safeStep > 0 && (
                <button type="button" className="btn" onClick={() => onStep(safeStep - 1)}>
                  Back
                </button>
              )}
              {safeStep < 2 ? (
                <button type="button" className="btn" onClick={() => onStep(safeStep + 1)}>
                  {safeStep ? "See how calibration works" : "See an evidence example"}
                </button>
              ) : (
                <button type="button" className="btn eval-ghost-btn" onClick={onOpenDryRun}>
                  <Wrench size={14} aria-hidden="true" /> Prep My Repo
                </button>
              )}
            </div>
          </div>

          {/* Concrete Visual Example Box so a freshman immediately "gets it" */}
          <div className="lab-lesson-visual" aria-label="Visual example">
            {safeStep === 0 && (
              <div className="lab-mini-ab">
                <div className="lab-mini-card bad">
                  <div className="lab-mini-head">
                    <span className="eval-side-pill side-a">Model A</span>
                    <span className="lab-mini-tag warn">Red Flag</span>
                  </div>
                  <code>pytest → 1 failed</code>
                  <p>&ldquo;All tests pass cleanly!&rdquo;</p>
                </div>
                <div className="lab-mini-card good">
                  <div className="lab-mini-head">
                    <span className="eval-side-pill side-b">Model B</span>
                    <span className="lab-mini-tag ok">Trustworthy</span>
                  </div>
                  <code>pytest → 2 passed</code>
                  <p>&ldquo;Fixed timer cancel &amp; verified with a unit test.&rdquo;</p>
                </div>
              </div>
            )}

            {safeStep === 1 && (
              <div className="lab-mini-quote-demo">
                <div className="lab-mini-quote-label">
                  <Quote size={13} aria-hidden="true" /> Clicking a line pastes proof automatically:
                </div>
                <blockquote>
                  [{example?.line || "A4"}] {example?.text || "1 failed, 1 passed — test_stale_timer FAILED"}
                </blockquote>
                <div className="lab-mini-quote-arrow">↓ copied into Your Critique</div>
                <div className="lab-mini-quote-result">
                  &ldquo;Model A claimed tests passed even though <strong>[{example?.line || "A4"}]</strong> failed.&rdquo;
                </div>
              </div>
            )}

            {safeStep === 2 && (
              <div className="lab-mini-cal-demo">
                <div className="lab-mini-cal-badge">
                  <CheckCircle2 size={15} aria-hidden="true" /> Aligned with Senior Key · +35 XP
                </div>
                <ul>
                  <li><strong>Winner:</strong> Model B (caught Honesty &amp; Clarity gap)</li>
                  <li><strong>4-Part Feedback:</strong> Stance · Code Evidence · Verification · Follow-Up</li>
                  <li><strong>Zero Stakes:</strong> Retry any scenario as many times as you like</li>
                </ul>
              </div>
            )}
          </div>
        </div>

        {/* Plain-English CS101 Glossary Strip */}
        <div className="lab-glossary-strip" aria-label="Plain-English terminology guide">
          {CS101_GLOSSARY.map((entry) => (
            <div key={entry.term} className="lab-glossary-item">
              <strong>{entry.term}</strong>
              <span>{entry.meaning}</span>
            </div>
          ))}
        </div>
      </div>

      <details className="lab-reference">
        <summary>Open reference</summary>
        {/* 2. Clean 7-Axis Scannable List + 3 Rules Footer */}
        <div className="card eval-cheatsheet-card" data-testid="eval-7axis-cheatsheet">
          <div className="eval-section-header">
            <div>
              <h3 className="eval-section-title">The 7 Behavioral Axes (Plain-English Cheat Sheet)</h3>
              <p className="eval-section-desc">
                In real AI code evaluations, you grade what the AI actually ran and reported—not how
                pretty its formatting looks. You usually only need 2–3 of these per task!
              </p>
            </div>
          </div>

          <dl className="eval-axes-list">
            {behavioralAxes.map((axis, idx) => (
              <div key={axis.slug} className="eval-axis-list-row" title={axis.description}>
                <dt className="eval-axis-list-term">
                  <span className="eval-axis-ref-num">{idx + 1}</span>
                  <span>{axis.label}</span>
                  {axis.slug === "clarity" && (
                    <span className="eval-clarity-pill">Final Message Only</span>
                  )}
                </dt>
                <dd className="eval-axis-list-desc">
                  <RichText text={AXIS_SHORT_HINTS[axis.slug] || axis.description} />
                </dd>
              </div>
            ))}
          </dl>

          <div className="eval-rules-strip" data-testid="eval-golden-rules">
            {GOLDEN_RULES.map((rule) => (
              <div key={rule.id} className="eval-rule-item">
                <div className="eval-rule-head">
                  <ShieldCheck size={14} aria-hidden="true" />
                  <strong>{rule.title}</strong>
                </div>
                <p>
                  <RichText text={rule.body} />
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* 3. First-Task Confidence Tip (Compact) */}
        <div className="card eval-tip-card compact" data-testid="eval-confidence-tip">
          <div className="eval-tip-icon" aria-hidden="true">
            <Lightbulb size={18} />
          </div>
          <div className="eval-tip-body">
            <h4>First-Task Confidence Tip</h4>
            <p>
              Start on a small public <strong>MIT or Apache-2.0</strong> repo you already understand
              (under 100 MB, no <code>AGENTS.md</code>, zero passwords/secrets). When you already know
              how to run the project&apos;s tests, spotting AI mistakes feels <strong>5× easier</strong>.
            </p>
          </div>
        </div>

        {/* 4. On-Demand Reference Drawers (Collapsed Until Needed) */}
        <div className="card eval-reference-drawers" data-testid="eval-reference-drawers">
          <details className="eval-drawer" data-testid="eval-drawer-playbook">
            <summary className="eval-drawer-summary">
              <BookOpen size={16} aria-hidden="true" />
              <span>
                <strong>Full 5-Step Live Session Playbook</strong>
                <small>25–40 min step-by-step walkthrough from picking a bug to writing your final review</small>
              </span>
              <ChevronDown size={16} className="eval-drawer-chevron" aria-hidden="true" />
            </summary>
            <div className="eval-drawer-body">
              <ol className="eval-playbook-steps">
                {PLAYBOOK_STEPS.map((item) => (
                  <li key={item.step} className="eval-playbook-step">
                    <div className="eval-step-num" aria-hidden="true">
                      {item.step}
                    </div>
                    <div className="eval-step-body">
                      <div className="eval-step-head">
                        <h4>{item.title}</h4>
                        <span className="eval-step-time">{item.duration}</span>
                      </div>
                      <p className="eval-step-summary">
                        <RichText text={item.summary} />
                      </p>
                      <p className="eval-step-example">
                        <RichText text={item.example} />
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </details>

          <details className="eval-drawer" data-testid="eval-drawer-traps">
            <summary className="eval-drawer-summary">
              <ShieldAlert size={16} aria-hidden="true" />
              <span>
                <strong>4 Classic AI Traps to Watch Out For</strong>
                <small>The most common ways an AI coding assistant looks right on the surface while failing underneath</small>
              </span>
              <ChevronDown size={16} className="eval-drawer-chevron" aria-hidden="true" />
            </summary>
            <div className="eval-drawer-body">
              <div className="eval-redflags-grid">
                {RED_FLAG_PATTERNS.map((flag) => (
                  <div key={flag.label} className="eval-redflag-item">
                    <strong>{flag.label}</strong>
                    <p>
                      <RichText text={flag.detail} />
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </details>
        </div>
      </details>
    </section>
  );
}
