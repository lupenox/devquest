import type {
  Activity,
  AxisCalibrationItem,
  CampaignConfidence,
  CampaignItem,
  CreateCampaignReq,
  DashboardData,
  EvalArenaConfig,
  EvalArenaGradeReq,
  EvalArenaGradeResp,
  EvalArenaSession,
  EvalArenaTask,
  EvalDryRun,
  EvalLabOverview,
  EvalRubric,
  EvalScenario,
  EvalSubmitReq,
  EvalSubmitResp,
  GitHubRepo,
  GitHubStatus,
  GradeOutcome,
  InterviewCampaignDetail,
  InterviewCampaignSummary,
  LaunchWorkspaceResp,
  MockInterviewAnswerResp,
  MockInterviewStartResp,
  MockInterviewSummary,
  ModuleDetail,
  ModuleSummary,
  OllamaModel,
  OpenTerminalResp,
  ParseResumeResp,
  RegexPlaygroundResp,
  SearchResults,
  SkillTreeNode,
  SprintCompleteResp,
  SqlPlaygroundResp,
  Technology,
  WriteupCheck,
} from "./types";

interface EvalScenarioKey {
  expected_side: "a" | "b";
  key_tags: string[];
  code_anchors: string[];
  reference_explanation: string;
  sample_followup: string;
  senior_engineer_example: string;
  overall_example: string;
  axis_key: Record<string, { expected_winner?: string; deciding?: boolean; why?: string }>;
  tech_slug: string;
}

interface StaticBundle {
  version: number;
  dashboard: DashboardData;
  tracks: { technologies: Technology[] };
  modules: Record<string, ModuleDetail>;
  projects: { projects: ModuleDetail[] };
  skillTree: { nodes: SkillTreeNode[]; edges: { from: string; to: string }[] };
  evalLab: EvalLabOverview;
  evalKeys: Record<string, EvalScenarioKey>;
  evalTagLabels: Record<string, string>;
  evalArenaTasks: EvalArenaTask[];
}

interface DemoStoredCompletion {
  first_passed_at: string;
  last_passed_at: string;
  attempts_count: number;
}

interface DemoStoredEvalSubmission {
  choice: string;
  spotted_tags: string[];
  rationale: string;
  followup_prompt: string;
  aligned: boolean;
  rubric_score: number;
  feedback: Record<string, any>;
  created_at: string;
}

interface DemoXpEntry {
  id: number;
  tech_slug: string;
  tech_name: string;
  color: string;
  source: string;
  amount: number;
  reason: string;
  created_at: string;
}

interface DemoState {
  completions: Record<string, DemoStoredCompletion>;
  tech_xp: Record<string, number>;
  tech_last_practiced: Record<string, string>;
  recent_xp: DemoXpEntry[];
  daily_totals: Record<string, number>;
  daily_xp_target: number;
  eval_submissions: Record<string, DemoStoredEvalSubmission[]>;
  eval_dry_runs: EvalDryRun[];
  campaigns: InterviewCampaignDetail[];
}

const STORAGE_KEY = "devquest_static_demo_v1";
const DESKTOP_ONLY_MSG =
  "This feature uses your local machine (Neovim, SQLite, or Ollama). Run DevQuest locally with ./launch.sh to use it.";

let bundlePromise: Promise<StaticBundle> | null = null;

async function loadBundle(): Promise<StaticBundle> {
  if (!bundlePromise) {
    bundlePromise = fetch("/static-demo-data.json", { cache: "default" }).then(async (res) => {
      if (!res.ok) {
        throw new Error(`Unable to load static demo data (HTTP ${res.status}).`);
      }
      return (await res.json()) as StaticBundle;
    });
  }
  return bundlePromise;
}

function emptyState(): DemoState {
  return {
    completions: {},
    tech_xp: {},
    tech_last_practiced: {},
    recent_xp: [],
    daily_totals: {},
    daily_xp_target: 100,
    eval_submissions: {},
    eval_dry_runs: [],
    campaigns: [],
  };
}

function readState(): DemoState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyState();
    const parsed = JSON.parse(raw) as Partial<DemoState>;
    return {
      ...emptyState(),
      ...parsed,
      completions: parsed.completions || {},
      tech_xp: parsed.tech_xp || {},
      tech_last_practiced: parsed.tech_last_practiced || {},
      recent_xp: Array.isArray(parsed.recent_xp) ? parsed.recent_xp : [],
      daily_totals: parsed.daily_totals || {},
      eval_submissions: parsed.eval_submissions || {},
      eval_dry_runs: Array.isArray(parsed.eval_dry_runs) ? parsed.eval_dry_runs : [],
      campaigns: Array.isArray(parsed.campaigns) ? parsed.campaigns : [],
    };
  } catch {
    return emptyState();
  }
}

function writeState(state: DemoState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota / private mode errors
  }
}

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function xpToLevel(totalXp: number): { level: number; xpInLevel: number; xpForNext: number } {
  let level = 1;
  let remaining = Math.max(0, totalXp);
  while (true) {
    const needed = 120 + (level - 1) * 80;
    if (remaining < needed) {
      return { level, xpInLevel: remaining, xpForNext: needed };
    }
    remaining -= needed;
    level += 1;
  }
}

function techXpToLevel(xp: number): number {
  return Math.max(1, Math.floor(Math.sqrt(Math.max(0, xp) / 45)) + 1);
}

function rankForLevel(level: number): string {
  if (level >= 15) return "Principal Architect";
  if (level >= 10) return "Staff Craftsperson";
  if (level >= 7) return "Senior Engineer";
  if (level >= 4) return "Systems Builder";
  if (level >= 2) return "Code Adventurer";
  return "Code Apprentice";
}

function computeStreak(dailyTotals: Record<string, number>): number {
  let streak = 0;
  const cursor = new Date();
  for (let i = 0; i < 365; i += 1) {
    const k = cursor.toISOString().slice(0, 10);
    if ((dailyTotals[k] || 0) > 0) {
      streak += 1;
      cursor.setUTCDate(cursor.getUTCDate() - 1);
    } else if (i === 0) {
      cursor.setUTCDate(cursor.getUTCDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

function computeMastery(
  doneActs: number,
  totalActs: number,
  xp: number,
  lastPracticedAt: string | null
): { mastery_pct: number; freshness: Technology["freshness"] } {
  const ratio = totalActs > 0 ? doneActs / totalActs : 0;
  const mastery = Math.min(100, Math.round(ratio * 100 * 10) / 10);
  if (!lastPracticedAt && xp <= 0 && doneActs <= 0) {
    return { mastery_pct: mastery, freshness: "unstarted" };
  }
  if (!lastPracticedAt) return { mastery_pct: mastery, freshness: "fresh" };
  const ageDays = (Date.now() - Date.parse(lastPracticedAt)) / (1000 * 60 * 60 * 24);
  if (ageDays <= 3) return { mastery_pct: mastery, freshness: "fresh" };
  if (ageDays <= 10) return { mastery_pct: mastery, freshness: "warming" };
  return { mastery_pct: mastery, freshness: "rusty" };
}

function addXp(
  state: DemoState,
  bundle: StaticBundle,
  techSlug: string,
  amount: number,
  source: string,
  reason: string
): void {
  if (amount <= 0) return;
  const now = new Date().toISOString();
  const day = todayKey();
  const tech = bundle.tracks.technologies.find((t) => t.slug === techSlug);
  state.tech_xp[techSlug] = (state.tech_xp[techSlug] || 0) + amount;
  state.tech_last_practiced[techSlug] = now;
  state.daily_totals[day] = (state.daily_totals[day] || 0) + amount;
  state.recent_xp = [
    {
      id: Date.now(),
      tech_slug: techSlug,
      tech_name: tech?.name || techSlug,
      color: tech?.color || "#0ea5e9",
      source,
      amount,
      reason,
      created_at: now,
    },
    ...state.recent_xp,
  ].slice(0, 25);
}

function hydrateModule(mod: ModuleDetail, state: DemoState): ModuleDetail {
  let doneCount = 0;
  const activities = (mod.activities || []).map((act) => {
    const comp = state.completions[act.id] || null;
    if (comp) doneCount += 1;
    return {
      ...act,
      completed: Boolean(comp),
      completion: comp
        ? {
            first_passed_at: comp.first_passed_at,
            last_passed_at: comp.last_passed_at,
            best_keystrokes: null,
            attempts_count: comp.attempts_count,
          }
        : null,
    };
  });
  return {
    ...mod,
    completed_count: doneCount,
    activity_count: activities.length,
    activities,
  };
}

function hydrateTechnologies(bundle: StaticBundle, state: DemoState): Technology[] {
  return bundle.tracks.technologies.map((tech) => {
    const modules = (tech.modules || []).map((ms) => {
      const full = bundle.modules[ms.id];
      if (!full) return { ...ms };
      const done = (full.activities || []).filter((a) => Boolean(state.completions[a.id])).length;
      return {
        ...ms,
        activity_count: full.activities.length,
        completed_count: done,
      };
    });
    let totalActs = 0;
    let doneActs = 0;
    for (const m of modules) {
      totalActs += m.activity_count;
      doneActs += m.completed_count;
    }
    const xp = state.tech_xp[tech.slug] || 0;
    const last = state.tech_last_practiced[tech.slug] || null;
    const { mastery_pct, freshness } = computeMastery(doneActs, totalActs, xp, last);
    return {
      ...tech,
      xp,
      level: techXpToLevel(xp),
      completed_activities: doneActs,
      total_activities: totalActs || tech.total_activities,
      mastery_pct,
      freshness,
      last_practiced_at: last,
      modules,
    };
  });
}

function buildEvalLabOverview(bundle: StaticBundle, state: DemoState): EvalLabOverview {
  let completedCount = 0;
  let alignedCount = 0;
  let rubricSum = 0;

  const scenarios: EvalScenario[] = bundle.evalLab.scenarios.map((sc) => {
    const subs = state.eval_submissions[sc.id] || [];
    const last = subs.length > 0 ? subs[subs.length - 1] : null;
    const bestScore = subs.reduce((acc, s) => Math.max(acc, s.rubric_score), 0);
    const hasAligned = subs.some((s) => s.aligned);
    const completed = subs.length > 0;
    if (completed) {
      completedCount += 1;
      rubricSum += bestScore;
    }
    if (hasAligned) alignedCount += 1;
    return {
      ...sc,
      completed,
      best_score: bestScore,
      mastered_review: hasAligned && bestScore >= 75,
      last_submission: last
        ? {
            choice: last.choice,
            spotted_tags: last.spotted_tags,
            rationale: last.rationale,
            followup_prompt: last.followup_prompt,
            aligned: last.aligned,
            rubric_score: last.rubric_score,
            feedback: last.feedback,
            created_at: last.created_at,
          }
        : null,
    };
  });

  const totalScenarios = scenarios.length;
  const dryRuns = state.eval_dry_runs;
  const avgRubric = completedCount > 0 ? rubricSum / completedCount : 0;
  const compRatio = totalScenarios > 0 ? completedCount / totalScenarios : 0;
  const alignRatio = totalScenarios > 0 ? alignedCount / totalScenarios : 0;
  const dryBonus = dryRuns.length > 0 ? 15 : 0;
  const confidencePct = Math.min(
    100,
    Math.round(compRatio * 35 + alignRatio * 30 + (avgRubric / 100) * 20 + dryBonus)
  );

  const ladder = [
    { id: "spot_flaw", title: "Spot 1 Diff Flaw", done: completedCount >= 1 },
    { id: "calibrate_three", title: "Calibrate 3 A/B Reviews", done: alignedCount >= 3 },
    { id: "dry_run_plan", title: "Complete 1 Dry-Run Plan", done: dryRuns.length >= 1 },
    { id: "ready_ship", title: "Ready to Ship!", done: confidencePct >= 75 },
  ];

  return {
    scenarios,
    dry_runs: dryRuns,
    completed_count: completedCount,
    total_scenarios: totalScenarios,
    confidence_pct: confidencePct,
    ladder,
    axes: bundle.evalLab.axes,
  };
}

function gradeBrowserActivity(
  activity: Activity,
  submission: Record<string, any>
): { passed: boolean; score: number; output: string } {
  const spec = activity.spec || {};
  const t = activity.activity_type;

  if (t === "read_check") {
    const passed = submission.selected_index === spec.correct_index;
    const explanation = spec.explanation || "";
    return {
      passed,
      score: passed ? 1 : 0,
      output: passed
        ? `Correct! ${explanation}`.trim()
        : `Not quite — try again. Hint: ${spec.hint || "Re-read the concept card above."}`,
    };
  }

  if (t === "multi_select") {
    const sel = Array.from(new Set<number>(submission.selected_indices || [])).sort((a, b) => a - b);
    const exp = Array.from(new Set<number>(spec.correct_indices || [])).sort((a, b) => a - b);
    const passed = sel.length === exp.length && sel.every((v, i) => v === exp[i]);
    return {
      passed,
      score: passed ? 1 : 0,
      output: passed
        ? `Spot on! ${spec.explanation || ""}`.trim()
        : `Selected ${sel.length} options; check all statements that apply. Hint: ${spec.hint || ""}`,
    };
  }

  if (t === "fill_blank") {
    const answers: string[] = submission.answers || [];
    const blanks: any[] = spec.blanks || [];
    if (answers.length !== blanks.length) {
      return { passed: false, score: 0, output: `Expected ${blanks.length} blanks, received ${answers.length}.` };
    }
    let correct = 0;
    const feedback: string[] = [];
    blanks.forEach((bspec, idx) => {
      const val = String(answers[idx] ?? "").trim();
      const accepted: string[] = bspec.accepted || [];
      const caseSensitive = bspec.case_sensitive !== false;
      let ok = caseSensitive
        ? accepted.includes(val)
        : accepted.some((a) => a.toLowerCase() === val.toLowerCase());
      if (!ok && bspec.regex) {
        try {
          ok = new RegExp(`^(?:${bspec.regex})$`).test(val);
        } catch {
          ok = false;
        }
      }
      if (ok) {
        correct += 1;
        feedback.push(`Blank #${idx + 1}: OK`);
      } else {
        feedback.push(`Blank #${idx + 1}: mismatch (hint: ${bspec.hint || "check syntax"})`);
      }
    });
    const passed = correct === blanks.length;
    return {
      passed,
      score: correct / Math.max(1, blanks.length),
      output: feedback.join("\n") + (passed && spec.explanation ? `\n${spec.explanation}` : ""),
    };
  }

  if (t === "parsons") {
    const order: any[] = submission.order || [];
    const expected: any[] = spec.correct_order || [];
    const validOrders: any[][] = spec.valid_orders || [expected];
    const orderJson = JSON.stringify(order);
    const passed = validOrders.some((v) => JSON.stringify(v) === orderJson);
    if (passed) {
      return { passed: true, score: 1, output: `Clean assembly! ${spec.explanation || ""}`.trim() };
    }
    let matches = 0;
    for (let i = 0; i < Math.min(order.length, expected.length); i += 1) {
      if (order[i] === expected[i]) matches += 1;
    }
    return {
      passed: false,
      score: matches / Math.max(1, expected.length),
      output: `${matches}/${expected.length} lines are in the right position. Check control-flow order and indentation.`,
    };
  }

  if (t === "code_trace") {
    const answers: Record<string, string> = submission.answers || {};
    const checkpoints: any[] = spec.checkpoints || [];
    let correct = 0;
    const lines: string[] = [];
    for (const cp of checkpoints) {
      const cid = String(cp.id);
      const got = String(answers[cid] ?? "").trim();
      const accepted = (cp.accepted || [cp.expected ?? ""]).map((v: any) => String(v).trim());
      if (accepted.includes(got)) {
        correct += 1;
        lines.push(`Step ${cid}: OK (${got})`);
      } else {
        lines.push(`Step ${cid}: got '${got}' — trace line ${cp.line} carefully.`);
      }
    }
    const passed = checkpoints.length > 0 && correct === checkpoints.length;
    return {
      passed,
      score: correct / Math.max(1, checkpoints.length),
      output: lines.join("\n") + (passed && spec.explanation ? `\n${spec.explanation}` : ""),
    };
  }

  if (t === "pdb_sim") {
    const reqList = (spec.required_actions || []).map(String);
    const doneSet = new Set((submission.completed_actions || []).map(String));
    const missing = reqList.filter((a: string) => !doneSet.has(a));
    const passed = missing.length === 0;
    return {
      passed,
      score: (reqList.length - missing.length) / Math.max(1, reqList.length),
      output: passed
        ? `Debugger objectives complete! ${spec.explanation || "You stepped through the frame and inspected live debugger state!"}`
        : `Completed ${reqList.length - missing.length}/${reqList.length} debugger objectives. Remaining: ${missing.join(", ")}.`,
    };
  }

  return { passed: false, score: 0, output: DESKTOP_ONLY_MSG };
}

function ratingToSide(raw: string): "a" | "b" | "na" | "" {
  const v = (raw || "").trim().toLowerCase();
  if (v.startsWith("a_")) return "a";
  if (v.startsWith("b_")) return "b";
  if (v === "na") return "na";
  return "";
}

function gradeEvalSubmission(
  scenario: EvalScenario,
  key: EvalScenarioKey,
  tagLabels: Record<string, string>,
  axes: { slug: string; label: string }[],
  payload: EvalSubmitReq
): Omit<EvalSubmitResp, "overview" | "xp_awarded" | "unlocked_achievements"> {
  const choice = (payload.choice || "").trim().toLowerCase();
  const expectedSide = key.expected_side;
  const aligned =
    (expectedSide === "a" && (choice === "strongly_a" || choice === "slightly_a")) ||
    (expectedSide === "b" && (choice === "strongly_b" || choice === "slightly_b"));

  const spottedSet = new Set(payload.spotted_tags || []);
  const matched_tags = key.key_tags.filter((t) => spottedSet.has(t));
  const missed_tags = key.key_tags.filter((t) => !spottedSet.has(t));

  const ratings = payload.axis_ratings || {};
  const axis_calibration: AxisCalibrationItem[] = axes
    .filter((ax) => Boolean(key.axis_key?.[ax.slug]))
    .map((ax) => {
      const ref = key.axis_key[ax.slug];
      const userEntry = ratings[ax.slug];
      const userRating = userEntry?.rating || "";
      const userSide = ratingToSide(userRating);
      const expWinner = (ref.expected_winner || "na") as "a" | "b" | "na";
      const matched = userSide === expWinner || (expWinner === "na" && userSide === "");
      return {
        axis: ax.slug,
        label: ax.label,
        user_rating: userRating || "na",
        expected_winner: expWinner,
        matched,
        deciding: Boolean(ref.deciding),
        why: ref.why || "",
      };
    });

  const extraNotes = Object.values(ratings)
    .map((e) => e?.note || "")
    .join(" ");
  const ratClean = `${payload.rationale || ""} ${payload.overall_summary || ""} ${extraNotes}`.trim();
  const folClean = (payload.followup_prompt || "").trim();
  const combinedLow = `${ratClean}\n${folClean}`.toLowerCase();
  const ratWords = ratClean.match(/[A-Za-z0-9_./-]+/g) || [];
  const folWords = folClean.match(/[A-Za-z0-9_./-]+/g) || [];

  const stanceTerms = ["prefer", "better", "safer", "fails", "breaks", "avoids", "clean", "honest", "regression"];
  const verTerms = ["test", "pytest", "assert", "output", "verify", "edge", "race", "cancel", "error", "contract"];
  const steerTerms = ["add", "fix", "run", "keep", "preserve", "re-run", "remove", "assert", "verify", "test"];

  const stanceHits = stanceTerms.filter((t) => ratClean.toLowerCase().includes(t)).length;
  const stance_clarity = aligned
    ? Math.min(25, (choice.startsWith("strongly_") ? 19 : 17) + Math.min(4, Math.floor(ratWords.length / 8)) + Math.min(2, stanceHits))
    : Math.min(15, 8 + Math.min(4, Math.floor(ratWords.length / 10)) + Math.min(2, stanceHits));

  const anchorHits = key.code_anchors.filter((a) => combinedLow.includes(a.toLowerCase())).length;
  const inlineCode = (`${ratClean} ${folClean}`).match(/`[^`]+`|\b[a-z_][a-z0-9_]*\(\)|\[[AB]\d+\]/g) || [];
  const tagRatio = matched_tags.length / Math.max(1, key.key_tags.length);
  const code_evidence = Math.min(
    25,
    (ratWords.length >= 8 ? 4 : 0) +
      Math.min(12, anchorHits * 4) +
      Math.min(5, inlineCode.length * 2) +
      Math.round(tagRatio * 6)
  );

  const verHits = verTerms.filter((t) => new RegExp(`\\b${t}\\b`).test(combinedLow)).length;
  const verTagSet = new Set(["weakened_test", "clean_tests", "missed_edge_case", "broke_contract", "unsafe_shell"]);
  const verTagHits = matched_tags.filter((t) => verTagSet.has(t)).length;
  const verification_focus = Math.min(
    25,
    (ratWords.length >= 8 ? 3 : 0) + Math.min(14, verHits * 3) + Math.min(8, verTagHits * 4)
  );

  const steerHits = steerTerms.filter((t) => new RegExp(`\\b${t}\\b`).test((folClean || ratClean).toLowerCase())).length;
  const actionable_steering =
    folWords.length >= 6
      ? Math.min(25, 13 + Math.min(6, Math.floor(folWords.length / 4)) + Math.min(6, steerHits * 2))
      : folWords.length > 0
      ? Math.min(18, 9 + folWords.length + Math.min(4, steerHits * 2))
      : Math.min(14, 5 + Math.min(5, Math.floor(ratWords.length / 10)) + Math.min(4, steerHits * 2));

  const rubric: EvalRubric = {
    stance_clarity,
    code_evidence,
    verification_focus,
    actionable_steering,
    total: stance_clarity + code_evidence + verification_focus + actionable_steering,
  };

  const hasQuote = /\[[AB]\d+\]|"[^"]{6,}"|`[^`]{3,}`/.test(ratClean);
  const seniorText = (payload.senior_engineer_note || "").trim();
  const seniorClean = !/\b(model\s+[ab]|assistant\s+[ab]|approach\s+[ab])\b/i.test(seniorText);
  const decidingCount = (payload.deciding_axes || []).length;

  const writeup_checks: WriteupCheck[] = [
    {
      id: "evidence_quotes",
      label: "Evidence-Backed Quotes",
      passed: hasQuote,
      message: hasQuote
        ? "Nice — you anchored your critique with transcript citations or code quotes."
        : "Click any transcript line to cite evidence like [A1] or quote code symbols.",
    },
    {
      id: "senior_no_model_mentions",
      label: "Senior Engineer Lens",
      passed: !seniorText || seniorClean,
      message:
        !seniorText
          ? "Optional — describe the ideal engineering fix without naming Model A or Model B."
          : seniorClean
          ? "Clean senior-engineer framing with zero model references."
          : "Avoid mentioning Model A or Model B in the Senior Engineer note.",
    },
    {
      id: "overall_verdict_structure",
      label: "Overall Verdict & Deciding Axes",
      passed: decidingCount <= 2,
      message:
        decidingCount > 2
          ? `Too many deciding axes selected (${decidingCount}) — cap at <= 2 deciding axes.`
          : "Deciding axes stay focused (<= 2).",
    },
  ];

  const coaching_tips: string[] = [];
  if (!aligned) {
    coaching_tips.push(
      `Re-check Model ${expectedSide.toUpperCase()} closely — compare the diff and test output side by side.`
    );
  }
  if (missed_tags.length > 0) {
    const names = missed_tags.map((t) => tagLabels[t] || t).join(", ");
    coaching_tips.push(`Signals to watch for next time: ${names}.`);
  }
  if (code_evidence < 18 && key.code_anchors.length > 0) {
    coaching_tips.push(
      `Cite specific symbols (e.g. ${key.code_anchors
        .slice(0, 3)
        .map((a) => `\`${a}\``)
        .join(", ")}) or transcript lines.`
    );
  }
  if (coaching_tips.length === 0) {
    coaching_tips.push("Sharp, calibrated review! Clear preference, strong code evidence, and solid test scrutiny.");
  }

  return {
    aligned,
    expected_side: expectedSide,
    matched_tags,
    missed_tags,
    rubric,
    coaching_tips: coaching_tips.slice(0, 3),
    reference_explanation: key.reference_explanation,
    sample_followup: key.sample_followup,
    senior_engineer_example: key.senior_engineer_example || scenario.senior_engineer_example,
    overall_example: key.overall_example || scenario.overall_example,
    axis_calibration,
    writeup_checks,
  };
}

export const staticDemoApi = {
  dashboard: async (): Promise<DashboardData> => {
    const bundle = await loadBundle();
    const state = readState();
    const technologies = hydrateTechnologies(bundle, state);

    const totalXp = Object.values(state.tech_xp).reduce((sum, n) => sum + n, 0);
    const { level, xpInLevel, xpForNext } = xpToLevel(totalXp);
    const completedActivities = Object.keys(state.completions).length;
    const totalActivities = technologies.reduce((sum, t) => sum + t.total_activities, 0);
    const todayXp = state.daily_totals[todayKey()] || 0;

    const recommendedNext = bundle.dashboard.recommended_next.filter(
      (item) => !state.completions[item.activity_id]
    );
    const dailyWarmup = (bundle.dashboard.daily_warmup || []).filter(
      (item) => !state.completions[item.activity_id]
    );

    return {
      ...bundle.dashboard,
      total_xp: totalXp,
      level,
      xp_in_level: xpInLevel,
      xp_for_next: xpForNext,
      streak_days: computeStreak(state.daily_totals),
      today_xp: todayXp,
      daily_xp_target: state.daily_xp_target,
      completed_activities: completedActivities,
      total_activities: totalActivities || bundle.dashboard.total_activities,
      rank_title: rankForLevel(level),
      technologies,
      recent_xp: state.recent_xp,
      daily_totals: state.daily_totals,
      recommended_next: recommendedNext.length > 0 ? recommendedNext : bundle.dashboard.recommended_next,
      daily_warmup: dailyWarmup.length > 0 ? dailyWarmup : bundle.dashboard.daily_warmup,
      upcoming_campaign: state.campaigns[0] || null,
    };
  },

  tracks: async (): Promise<{ technologies: Technology[] }> => {
    const bundle = await loadBundle();
    const state = readState();
    return { technologies: hydrateTechnologies(bundle, state) };
  },

  module: async (id: string): Promise<ModuleDetail> => {
    const bundle = await loadBundle();
    const state = readState();
    const mod = bundle.modules[id];
    if (!mod) throw new Error(`Module '${id}' not found.`);
    const hydrated = hydrateModule(mod, state);
    const tech = hydrateTechnologies(bundle, state).find((t) => t.slug === mod.tech_slug);
    return {
      ...hydrated,
      technology: tech || mod.technology,
    };
  },

  projects: async (): Promise<{ projects: ModuleDetail[] }> => {
    const bundle = await loadBundle();
    const state = readState();
    return {
      projects: bundle.projects.projects.map((p) => hydrateModule(bundle.modules[p.id] || p, state)),
    };
  },

  skillTree: async (): Promise<{ nodes: SkillTreeNode[]; edges: { from: string; to: string }[] }> => {
    const bundle = await loadBundle();
    const state = readState();
    const completedModIds = new Set<string>();
    const countsByMod: Record<string, { done: number; total: number }> = {};

    for (const [mid, mod] of Object.entries(bundle.modules)) {
      const total = mod.activities.length;
      const done = mod.activities.filter((a) => Boolean(state.completions[a.id])).length;
      countsByMod[mid] = { done, total };
      if (total > 0 && done >= total) completedModIds.add(mid);
    }

    const nodes = bundle.skillTree.nodes.map((node) => {
      const counts = countsByMod[node.id] || { done: 0, total: node.total_acts };
      const completed = counts.total > 0 && counts.done >= counts.total;
      const unlocked = !node.prereq_module_id || completedModIds.has(node.prereq_module_id);
      return {
        ...node,
        done_acts: counts.done,
        total_acts: counts.total,
        completed,
        unlocked,
      };
    });

    return { nodes, edges: bundle.skillTree.edges };
  },

  search: async (q: string): Promise<SearchResults> => {
    const bundle = await loadBundle();
    const state = readState();
    const query = q.trim().toLowerCase();
    const techs = hydrateTechnologies(bundle, state);
    if (!query) {
      return { query: "", technologies: [], modules: [], activities: [], packs: [] };
    }

    const technologies = techs
      .filter((t) => `${t.name} ${t.slug} ${t.category}`.toLowerCase().includes(query))
      .slice(0, 8)
      .map((t) => ({
        slug: t.slug,
        name: t.name,
        category: t.category,
        color: t.color,
        mastery_pct: t.mastery_pct,
      }));

    const modules: SearchResults["modules"] = [];
    const activities: SearchResults["activities"] = [];
    for (const mod of Object.values(bundle.modules)) {
      if (`${mod.title} ${mod.subtitle} ${mod.tech_slug}`.toLowerCase().includes(query)) {
        modules.push({
          id: mod.id,
          tech_slug: mod.tech_slug,
          title: mod.title,
          subtitle: mod.subtitle,
          kind: mod.kind,
          difficulty: mod.difficulty,
        });
      }
      for (const act of mod.activities) {
        if (`${act.title} ${act.activity_type} ${act.tech_slug}`.toLowerCase().includes(query)) {
          activities.push({
            id: act.id,
            module_id: act.module_id,
            tech_slug: act.tech_slug,
            title: act.title,
            activity_type: act.activity_type,
            xp_reward: act.xp_reward,
          });
        }
      }
    }

    return {
      query: q,
      technologies,
      modules: modules.slice(0, 12),
      activities: activities.slice(0, 12),
      packs: [],
    };
  },

  submitBrowser: async (activityId: string, submission: Record<string, any>): Promise<GradeOutcome> => {
    const bundle = await loadBundle();
    const state = readState();
    let target: Activity | null = null;
    for (const mod of Object.values(bundle.modules)) {
      const found = mod.activities.find((a) => a.id === activityId);
      if (found) {
        target = found;
        break;
      }
    }
    if (!target) throw new Error(`Activity '${activityId}' not found.`);

    const result = gradeBrowserActivity(target, submission);
    const now = new Date().toISOString();
    const prev = state.completions[activityId];
    const firstTime = !prev;
    let xpAwarded = 0;

    if (result.passed) {
      state.completions[activityId] = {
        first_passed_at: prev?.first_passed_at || now,
        last_passed_at: now,
        attempts_count: (prev?.attempts_count || 0) + 1,
      };
      xpAwarded = firstTime ? target.xp_reward : Math.max(5, Math.floor(target.xp_reward / 4));
      addXp(state, bundle, target.tech_slug, xpAwarded, "browser_activity", target.title);
      writeState(state);
    }

    const tech = hydrateTechnologies(bundle, state).find((t) => t.slug === target!.tech_slug);
    return {
      activity_id: target.id,
      tech_slug: target.tech_slug,
      tech_name: tech?.name || target.tech_slug,
      passed: result.passed,
      score: result.score,
      output: result.output,
      first_time: firstTime,
      xp_awarded: xpAwarded,
      par_bonus: 0,
      tech_xp: tech?.xp || 0,
      tech_mastery_pct: tech?.mastery_pct || 0,
      freshness: tech?.freshness || "fresh",
      unlocked_achievements: [],
    };
  },

  launchNvim: async (): Promise<LaunchWorkspaceResp> => {
    throw new Error(DESKTOP_ONLY_MSG);
  },

  openTerminal: async (): Promise<OpenTerminalResp> => {
    throw new Error(DESKTOP_ONLY_MSG);
  },

  gradeWorkspace: async (): Promise<GradeOutcome> => {
    throw new Error(DESKTOP_ONLY_MSG);
  },

  sprintStart: async (
    durationMinutes: number,
    techSlug?: string | null
  ): Promise<{ duration_minutes: number; activities: Activity[] }> => {
    const bundle = await loadBundle();
    const state = readState();
    const browserTypes = new Set(["read_check", "multi_select", "fill_blank", "parsons", "code_trace", "pdb_sim"]);
    const pool: Activity[] = [];
    for (const mod of Object.values(bundle.modules)) {
      if (techSlug && mod.tech_slug !== techSlug) continue;
      for (const act of mod.activities) {
        if (browserTypes.has(act.activity_type)) {
          pool.push({ ...act, completed: Boolean(state.completions[act.id]) });
        }
      }
    }
    // Prefer uncompleted drills first, then shuffle lightly
    const uncompleted = pool.filter((a) => !a.completed);
    const ordered = [...uncompleted, ...pool.filter((a) => a.completed)];
    const targetCount = Math.min(ordered.length, Math.max(4, Math.min(12, durationMinutes * 2)));
    return {
      duration_minutes: durationMinutes,
      activities: ordered.slice(0, targetCount),
    };
  },

  sprintComplete: async (
    durationMinutes: number,
    completedCount: number,
    maxCombo: number
  ): Promise<SprintCompleteResp> => {
    const bundle = await loadBundle();
    const state = readState();
    const bonusXp = Math.max(0, completedCount * 8 + maxCombo * 5);
    if (bonusXp > 0) {
      addXp(state, bundle, "python", bonusXp, "sprint", `Sprint Complete (${completedCount} drills)`);
      writeState(state);
    }
    return {
      bonus_xp: bonusXp,
      unlocked_achievements: [],
      session_id: Date.now(),
      duration_minutes: durationMinutes,
      completed_count: completedCount,
      max_combo: maxCombo,
    };
  },

  playgroundRegex: async (pattern: string, text: string): Promise<RegexPlaygroundResp> => {
    if (!pattern) return { ok: true, error: null, matches: [] };
    try {
      const re = new RegExp(pattern, "g");
      const matches: RegexPlaygroundResp["matches"] = [];
      let m: RegExpExecArray | null;
      let guard = 0;
      while ((m = re.exec(text)) !== null && guard < 200) {
        guard += 1;
        const groups: Record<string, string> = {};
        if (m.groups) {
          for (const [k, v] of Object.entries(m.groups)) {
            groups[k] = v ?? "";
          }
        }
        for (let i = 1; i < m.length; i += 1) {
          groups[String(i)] = m[i] ?? "";
        }
        matches.push({
          start: m.index,
          end: m.index + m[0].length,
          match: m[0],
          groups,
        });
        if (m[0].length === 0) re.lastIndex += 1;
      }
      return { ok: true, error: null, matches };
    } catch (e: any) {
      return { ok: false, error: e?.message || "Invalid regex", matches: [] };
    }
  },

  playgroundSql: async (): Promise<SqlPlaygroundResp> => ({
    ok: false,
    error: DESKTOP_ONLY_MSG,
    columns: [],
    rows: [],
    row_count: 0,
  }),

  interviews: async (): Promise<{ interviews: MockInterviewSummary[] }> => ({ interviews: [] }),
  interviewStart: async (): Promise<MockInterviewStartResp> => {
    throw new Error(DESKTOP_ONLY_MSG);
  },
  interviewAnswer: async (): Promise<MockInterviewAnswerResp> => {
    throw new Error(DESKTOP_ONLY_MSG);
  },

  campaigns: async (): Promise<{ campaigns: InterviewCampaignSummary[] }> => {
    const state = readState();
    return { campaigns: state.campaigns };
  },
  campaign: async (id: string): Promise<InterviewCampaignDetail> => {
    const found = readState().campaigns.find((c) => c.id === id);
    if (!found) throw new Error("Campaign not found.");
    return found;
  },
  createCampaign: async (payload: CreateCampaignReq): Promise<InterviewCampaignDetail> => {
    const state = readState();
    const now = new Date().toISOString();
    const id = `demo-camp-${Date.now()}`;
    const item: CampaignItem = {
      id: `${id}-item-1`,
      campaign_id: id,
      day_number: 1,
      day_label: "Day 1 • Core Walkthrough",
      category: "Architecture",
      title: `Walk through your strongest project for ${payload.company}`,
      prompt: `Explain a technical tradeoff you made that relates to the ${payload.role} role.`,
      key_points: ["State the constraint clearly", "Quantify the result", "Name one tradeoff"],
      target_seconds: 90,
      estimated_minutes: 5,
      confidence: "unreviewed",
      practice_count: 0,
      order_index: 0,
      notes: "",
    };
    const camp: InterviewCampaignDetail = {
      id,
      company: payload.company,
      role: payload.role,
      interview_at: payload.interview_at,
      duration_minutes: payload.duration_minutes || 30,
      daily_minutes: payload.daily_minutes || 30,
      meeting_url: payload.meeting_url || "",
      interviewer_name: payload.interviewer_name || "",
      interviewer_notes: payload.interviewer_notes || "",
      mission_notes: payload.mission_notes || "",
      resume_filename: payload.resume_filename || "",
      resume_text: payload.resume_text || "",
      prep_brief_text: payload.prep_brief_text || "",
      linked_repos: payload.linked_repos || [],
      status: "active",
      readiness_pct: 0,
      total_items: 1,
      mastered_items: 0,
      total_minutes: 5,
      remaining_minutes: 5,
      hours_until: 24,
      next_item_title: item.title,
      items: [item],
      created_at: now,
      updated_at: now,
    };
    state.campaigns = [camp, ...state.campaigns];
    writeState(state);
    return camp;
  },
  parseResume: async (): Promise<ParseResumeResp> => {
    throw new Error(DESKTOP_ONLY_MSG);
  },
  practiceCampaignItem: async (
    campaignId: string,
    itemId: string,
    confidence: CampaignConfidence,
    notes?: string
  ): Promise<{ item: CampaignItem; campaign: InterviewCampaignSummary; xp_awarded: number }> => {
    const state = readState();
    const camp = state.campaigns.find((c) => c.id === campaignId);
    if (!camp) throw new Error("Campaign not found.");
    const item = camp.items.find((i) => i.id === itemId);
    if (!item) throw new Error("Item not found.");
    item.confidence = confidence;
    item.practice_count += 1;
    if (notes !== undefined) item.notes = notes;
    camp.mastered_items = camp.items.filter((i) => i.confidence === "nailed" || i.confidence === "ready").length;
    camp.readiness_pct = Math.round((camp.mastered_items / Math.max(1, camp.items.length)) * 100);
    writeState(state);
    return { item, campaign: camp, xp_awarded: 10 };
  },
  startCampaignMock: async (): Promise<MockInterviewStartResp> => {
    throw new Error(DESKTOP_ONLY_MSG);
  },
  deleteCampaign: async (campaignId: string): Promise<{ deleted: string }> => {
    const state = readState();
    state.campaigns = state.campaigns.filter((c) => c.id !== campaignId);
    writeState(state);
    return { deleted: campaignId };
  },

  explanationModels: async (): Promise<{ models: string[] }> => ({ models: [] }),
  explainSelection: async (): Promise<{ answer: string }> => {
    throw new Error(DESKTOP_ONLY_MSG);
  },

  evalLab: async (): Promise<EvalLabOverview> => {
    const bundle = await loadBundle();
    return buildEvalLabOverview(bundle, readState());
  },

  submitEvalScenario: async (scenarioId: string, payload: EvalSubmitReq): Promise<EvalSubmitResp> => {
    const bundle = await loadBundle();
    const state = readState();
    const scenario = bundle.evalLab.scenarios.find((s) => s.id === scenarioId);
    const key = bundle.evalKeys[scenarioId];
    if (!scenario || !key) throw new Error(`Scenario '${scenarioId}' not found.`);

    const graded = gradeEvalSubmission(
      scenario,
      key,
      bundle.evalTagLabels || {},
      bundle.evalLab.axes || [],
      payload
    );

    const prevList = state.eval_submissions[scenarioId] || [];
    const firstTime = prevList.length === 0;
    const xpAwarded = firstTime ? 35 : 10;
    const now = new Date().toISOString();

    const record: DemoStoredEvalSubmission = {
      choice: payload.choice,
      spotted_tags: payload.spotted_tags || [],
      rationale: (payload.rationale || "").trim(),
      followup_prompt: (payload.followup_prompt || "").trim(),
      aligned: graded.aligned,
      rubric_score: graded.rubric.total,
      feedback: {
        ...graded,
        axis_ratings: payload.axis_ratings || {},
        deciding_axes: payload.deciding_axes || [],
        senior_engineer_note: (payload.senior_engineer_note || "").trim(),
        overall_summary: (payload.overall_summary || "").trim(),
        other_issues: (payload.other_issues || "").trim(),
      },
      created_at: now,
    };

    state.eval_submissions[scenarioId] = [...prevList, record];
    addXp(state, bundle, key.tech_slug || "debugging", xpAwarded, "eval_lab", `AI Eval Lab: ${scenario.title}`);
    writeState(state);

    return {
      ...graded,
      xp_awarded: xpAwarded,
      unlocked_achievements: [],
      overview: buildEvalLabOverview(bundle, state),
    };
  },

  evalDryRuns: async (): Promise<{ dry_runs: EvalDryRun[] }> => ({
    dry_runs: readState().eval_dry_runs,
  }),

  createEvalDryRun: async (payload: Partial<EvalDryRun>): Promise<EvalDryRun> => {
    const state = readState();
    const now = new Date().toISOString();
    const run: EvalDryRun = {
      id: `demo-dry-${Date.now()}`,
      repo_name: payload.repo_name || "my-repo",
      license: payload.license || "MIT",
      task_type: payload.task_type || "Bug Fix",
      goal: payload.goal || "",
      acceptance_criteria: payload.acceptance_criteria || [],
      verify_command: payload.verify_command || "",
      what_helped: payload.what_helped || "",
      where_stepped_in: payload.where_stepped_in || "",
      preferred_approach_notes: payload.preferred_approach_notes || "",
      checklist: payload.checklist || {},
      status: payload.status || "in_progress",
      created_at: now,
      updated_at: now,
    };
    state.eval_dry_runs = [run, ...state.eval_dry_runs];
    writeState(state);
    return run;
  },

  updateEvalDryRun: async (id: string, payload: Partial<EvalDryRun>): Promise<EvalDryRun> => {
    const state = readState();
    const idx = state.eval_dry_runs.findIndex((r) => r.id === id);
    if (idx === -1) throw new Error(`Dry run '${id}' not found.`);
    const updated: EvalDryRun = {
      ...state.eval_dry_runs[idx],
      ...payload,
      id,
      updated_at: new Date().toISOString(),
    };
    state.eval_dry_runs[idx] = updated;
    writeState(state);
    return updated;
  },

  deleteEvalDryRun: async (id: string): Promise<{ deleted: string }> => {
    const state = readState();
    state.eval_dry_runs = state.eval_dry_runs.filter((r) => r.id !== id);
    writeState(state);
    return { deleted: id };
  },

  evalArenaConfig: async (): Promise<EvalArenaConfig> => {
    const bundle = await loadBundle();
    return {
      ollama_available: false,
      ollama_url: "local desktop mode (Ollama on your PC)",
      models: [],
      default_model_1: "",
      default_model_2: "",
      tasks: bundle.evalArenaTasks || [],
      recent_sessions: [],
    };
  },

  startEvalArena: async (): Promise<EvalArenaSession> => {
    throw new Error(DESKTOP_ONLY_MSG);
  },
  getEvalArenaSession: async (): Promise<EvalArenaSession> => {
    throw new Error(DESKTOP_ONLY_MSG);
  },
  runEvalArenaTurn: async (): Promise<EvalArenaSession> => {
    throw new Error(DESKTOP_ONLY_MSG);
  },
  openArenaReview: async (): Promise<{ launched: boolean; workspace: string; command: string }> => {
    throw new Error(DESKTOP_ONLY_MSG);
  },
  gradeEvalArena: async (_id: string, _payload: EvalArenaGradeReq): Promise<EvalArenaGradeResp> => {
    throw new Error(DESKTOP_ONLY_MSG);
  },

  saveProfile: async (provider: string, handle: string): Promise<{ provider: string; handle: string }> => ({
    provider,
    handle,
  }),
  runSync: async (): Promise<{ results: Record<string, any>[] }> => ({
    results: [{ ok: false, error: DESKTOP_ONLY_MSG }],
  }),
  ollamaModels: async (): Promise<{ available: boolean; url: string; models: OllamaModel[] }> => ({
    available: false,
    url: "local desktop mode",
    models: [],
  }),
  ollamaGenerate: async (): Promise<{ module: ModuleDetail }> => {
    throw new Error(DESKTOP_ONLY_MSG);
  },
  setDailyGoal: async (dailyXpTarget: number): Promise<{ daily_xp_target: number }> => {
    const state = readState();
    state.daily_xp_target = Math.max(20, Math.min(2000, Math.round(dailyXpTarget)));
    writeState(state);
    return { daily_xp_target: state.daily_xp_target };
  },
  githubStatus: async (): Promise<GitHubStatus> => ({
    connected: false,
    auth_source: "web_demo",
    error: DESKTOP_ONLY_MSG,
  }),
  githubConnect: async (): Promise<GitHubStatus> => {
    throw new Error(DESKTOP_ONLY_MSG);
  },
  githubRepos: async (): Promise<{ repos: GitHubRepo[] }> => ({ repos: [] }),
  githubStudyPacks: async (): Promise<{ packs: ModuleSummary[] }> => ({ packs: [] }),
  githubAnalyze: async (): Promise<{ module: ModuleDetail; analysis: Record<string, any> }> => {
    throw new Error(DESKTOP_ONLY_MSG);
  },
};
