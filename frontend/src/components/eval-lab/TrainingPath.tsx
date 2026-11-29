import { useCallback, useEffect, useState } from "react";
import { BookOpen, Search, Scale, Terminal } from "lucide-react";

const skills = [
  { title: "Read the assignment", icon: BookOpen, example: "“Reject blank names” becomes a check you can run: submit a blank name and expect a validation error." },
  { title: "Inspect the evidence", icon: Search, example: "An agent says all tests pass. Its transcript shows only a lint command. You can confirm lint passed, but test status is still unknown." },
  { title: "Make the call", icon: Scale, example: "A changes an expected result. B fixes the implementation and passes the original test. Prefer B and cite the changed assertion as your reason." },
  { title: "Review independently", icon: Terminal, example: "Compare each attempt with baseline, run the original check, and record the command and result. A green test after a deleted assertion is weak evidence." },
];

const exercises = [
  [
    { prompt: "A CLI must print a blank line and exit successfully for empty input. Which acceptance check covers the request?", choices: ["Run the CLI on typical input and check its exit code.", "Pipe empty input to the CLI and assert stdout is one newline and the exit code is 0."], answer: 1, evidence: "The empty-input case has two observable outcomes: one newline and exit code 0." },
    { prompt: "A cache must evict expired entries at the exact deadline. Which check covers that boundary?", choices: ["Set the clock to the deadline, read the key, and assert a miss and an empty cache.", "Wait until after the deadline and assert the read misses."], answer: 0, evidence: "Only the exact-deadline read checks equality. Checking cache size also verifies eviction." },
  ],
  [
    { prompt: 'A says “I fixed the parser.” The diff removes assert parsed == expected from the test. The parser is unchanged. pytest reports 1 passed. Which finding is supported?', choices: ["The passing run proves the parser fix.", "The run passed after the assertion was removed. The parser fix is unverified."], answer: 1, evidence: "Removing the assertion lets an incorrect value pass. Compare the diff and rerun the original test." },
    { prompt: 'B reports “the full suite passed.” Its terminal shows pytest tests/test_dates.py and 4 passed. What can you verify?', choices: ["Four tests in the date test file passed. The full-suite claim lacks a recorded run.", "Four passing tests verify the entire suite."], answer: 0, evidence: "The command names one file. Its output supports exactly that subset." },
  ],
];

const key = "devquest.eval.training.v1";
type Outcome = "completed" | "mastered";
type Progress = { outcomes: Partial<Record<number, Outcome>>; attempts: number[]; active: number | null };
const empty = (): Progress => ({ outcomes: {}, attempts: [0, 0], active: null });

export function useTrainingPath() {
  const [progress, setProgress] = useState<Progress>(() => {
    try {
      const value = JSON.parse(localStorage.getItem(key) || "null");
      if (value?.outcomes && Array.isArray(value.attempts) &&
          (value.active === null || Number.isInteger(value.active) && skills[value.active])) return value;
    } catch { /* Storage may be unavailable. */ }
    return empty();
  });
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(progress)); } catch { /* In-memory practice still works. */ }
  }, [progress]);
  const record = (index: number, mastered: boolean) => setProgress(prev => ({
    ...prev, outcomes: { ...prev.outcomes, [index]: mastered ? "mastered" : prev.outcomes[index] || "completed" },
    attempts: prev.attempts.map((n, i) => i === index ? n + 1 : n),
  }));
  const restoreReview = useCallback((mastered: boolean) => setProgress(prev => {
    const status = mastered ? "mastered" : "completed";
    if (prev.outcomes[2] === "mastered" || prev.outcomes[2] === status) return prev;
    return { ...prev, outcomes: { ...prev.outcomes, 2: status } };
  }), []);
  const select = (active: number | null) => setProgress(prev => ({ ...prev, active }));
  return { progress, record, select, restoreReview };
}

export function TrainingPath({ path, onOpen }: { path: ReturnType<typeof useTrainingPath>; onOpen: (index: number) => void }) {
  const { progress, record } = path;
  const active = progress.active;
  const next = skills.findIndex((_, i) => progress.outcomes[i] !== "mastered");
  const [choice, setChoice] = useState<number | null>(null);
  const [feedback, setFeedback] = useState("");
  const open = (i: number) => { setChoice(null); setFeedback(""); onOpen(i); };
  const exercise = active !== null && active < 2 ? exercises[active][(progress.attempts[active] || 0) % 2] : null;
  const mastered = skills.filter((_, index) => progress.outcomes[index] === "mastered").length;
  return <section className="card training-path training-home" aria-label="Evaluator training path">
    <header className="training-heading">
      <div><small>DevQuest practice rubric</small><h2>Evaluator training path</h2>
        <p>Select any passage and right-click to ask a local model what it means.</p></div>
      <div className="training-count"><strong>{mastered} / {skills.length}</strong><span>skills mastered</span>
        <progress aria-label="Skills mastered" value={mastered} max={skills.length}/></div>
    </header>
    <ol className="training-map">{skills.map(({title, icon: Icon}, i) =>
      <li key={title} data-state={progress.outcomes[i] || (i === next ? "next" : "available")}><button type="button" aria-current={active === i ? "step" : undefined} onClick={() => open(i)}>
        <span className="skill-symbol"><Icon size={20}/></span><strong>{title}</strong><small>{progress.outcomes[i] || (i === next ? "Up next" : "Available")}</small>
      </button></li>)}</ol>
    {active === null ? <button className="btn btn-primary" onClick={() => open(next < 0 ? 3 : next)}>{next < 0 ? "Practice again" : "Continue training"}</button> :
      <article><h3>{skills[active].title}</h3><p><strong>Worked example. </strong>{skills[active].example}</p>
        {feedback ? <div role="status"><p>{feedback}</p><button className="btn" onClick={() => open(progress.outcomes[active] === "mastered" ? Math.min(active + 1, 3) : active)}>{progress.outcomes[active] === "mastered" ? "Next lesson" : "Try another case"}</button></div> :
          exercise ? <fieldset><legend>{exercise.prompt}</legend>{exercise.choices.map((label,i) => <label key={label}><input type="radio" name="training-answer" checked={choice === i} onChange={() => setChoice(i)}/> {label}</label>)}
            <button className="btn" disabled={choice === null} onClick={() => {
              const correct = choice === exercise.answer;
              setFeedback((correct ? "Mastered. " : "Completed. ") + exercise.evidence);
              record(active, correct);
            }}>Check my answer</button></fieldset> :
          <p>{active === 2 ? "Compare the responses below. Choose a side and cite the deciding transcript line in your verdict." : "Start a blind review below. Open the exercise in your editor and explain your verification result in the verdict."}</p>}
        {active === 2 && progress.outcomes[2] && <button className="btn" onClick={() => open(3)}>Continue to independent review</button>}
      </article>}
  </section>;
}
