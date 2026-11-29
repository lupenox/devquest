import type {
  Activity,
  CampaignConfidence,
  CampaignItem,
  CreateCampaignReq,
  DashboardData,
  EvalArenaConfig,
  EvalArenaGradeReq,
  EvalArenaGradeResp,
  EvalArenaSession,
  EvalDryRun,
  EvalLabOverview,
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
} from "./types";

import { staticDemoApi } from "./staticDemo";

export const IS_STATIC_DEMO = import.meta.env.VITE_STATIC_DEMO === "true";

async function req<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json", ...(init?.headers || {}) },
    ...init,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `HTTP ${res.status}`);
  }
  return res.json() as Promise<T>;
}

const liveApi = {
  dashboard: () => req<DashboardData>("/api/dashboard"),
  tracks: () => req<{ technologies: Technology[] }>("/api/tracks"),
  module: (id: string) => req<ModuleDetail>(`/api/modules/${encodeURIComponent(id)}`),
  projects: () => req<{ projects: ModuleDetail[] }>("/api/projects"),
  skillTree: () => req<{ nodes: SkillTreeNode[]; edges: { from: string; to: string }[] }>("/api/skill-tree"),
  search: (q: string) => req<SearchResults>(`/api/search?q=${encodeURIComponent(q)}`),
  submitBrowser: (activityId: string, submission: Record<string, any>) =>
    req<GradeOutcome>(`/api/activities/${encodeURIComponent(activityId)}/submit`, {
      method: "POST",
      body: JSON.stringify({ submission }),
    }),
  launchNvim: (activityId: string, reset = false) =>
    req<LaunchWorkspaceResp>(`/api/activities/${encodeURIComponent(activityId)}/launch-nvim`, {
      method: "POST",
      body: JSON.stringify({ reset }),
    }),
  openTerminal: (activityId: string, reset = false) =>
    req<OpenTerminalResp>(`/api/activities/${encodeURIComponent(activityId)}/open-terminal`, {
      method: "POST",
      body: JSON.stringify({ reset }),
    }),
  gradeWorkspace: (activityId: string, workspaceDir: string, keystrokes?: number) =>
    req<GradeOutcome>("/api/grade", {
      method: "POST",
      body: JSON.stringify({ activity_id: activityId, workspace_dir: workspaceDir, keystrokes }),
    }),
  sprintStart: (durationMinutes: number, techSlug?: string | null) =>
    req<{ duration_minutes: number; activities: Activity[] }>("/api/sprint/start", {
      method: "POST",
      body: JSON.stringify({
        duration_minutes: durationMinutes,
        tech_slug: techSlug || null,
      }),
    }),
  sprintComplete: (durationMinutes: number, completedCount: number, maxCombo: number) =>
    req<SprintCompleteResp>("/api/sprint/complete", {
      method: "POST",
      body: JSON.stringify({
        duration_minutes: durationMinutes,
        completed_count: completedCount,
        max_combo: maxCombo,
      }),
    }),
  playgroundRegex: (pattern: string, text: string) =>
    req<RegexPlaygroundResp>("/api/playground/regex", {
      method: "POST",
      body: JSON.stringify({ pattern, text }),
    }),
  playgroundSql: (activityId: string, query: string) =>
    req<SqlPlaygroundResp>(`/api/playground/sql/${encodeURIComponent(activityId)}`, {
      method: "POST",
      body: JSON.stringify({ query }),
    }),
  interviews: () => req<{ interviews: MockInterviewSummary[] }>("/api/interviews"),
  interviewStart: (repo: string, model?: string) =>
    req<MockInterviewStartResp>("/api/interviews/start", {
      method: "POST",
      body: JSON.stringify({ repo, model: model || null }),
    }),
  interviewAnswer: (sessionId: number, answer: string, model?: string) =>
    req<MockInterviewAnswerResp>(`/api/interviews/${encodeURIComponent(String(sessionId))}/answer`, {
      method: "POST",
      body: JSON.stringify({ answer, model: model || null }),
    }),
  campaigns: () => req<{ campaigns: InterviewCampaignSummary[] }>("/api/campaigns"),
  campaign: (id: string) =>
    req<InterviewCampaignDetail>(`/api/campaigns/${encodeURIComponent(id)}`),
  createCampaign: (payload: CreateCampaignReq) =>
    req<InterviewCampaignDetail>("/api/campaigns", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  parseResume: async (file: File): Promise<ParseResumeResp> => {
    const form = new FormData();
    form.append("file", file);
    const res = await fetch("/api/campaigns/parse-resume", {
      method: "POST",
      body: form,
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(text || `HTTP ${res.status}`);
    }
    return res.json() as Promise<ParseResumeResp>;
  },
  practiceCampaignItem: (
    campaignId: string,
    itemId: string,
    confidence: CampaignConfidence,
    notes?: string
  ) =>
    req<{ item: CampaignItem; campaign: InterviewCampaignSummary; xp_awarded: number }>(
      `/api/campaigns/${encodeURIComponent(campaignId)}/items/${encodeURIComponent(itemId)}/practice`,
      {
        method: "POST",
        body: JSON.stringify(notes !== undefined ? { confidence, notes } : { confidence }),
      }
    ),
  startCampaignMock: (campaignId: string, model?: string) =>
    req<MockInterviewStartResp>(
      `/api/campaigns/${encodeURIComponent(campaignId)}/mock-interview`,
      {
        method: "POST",
        body: JSON.stringify({ model: model || null }),
      }
    ),
  deleteCampaign: (campaignId: string) =>
    req<{ deleted: string }>(`/api/campaigns/${encodeURIComponent(campaignId)}`, {
      method: "DELETE",
    }),
  explanationModels: (signal: AbortSignal) =>
    req<{ models: string[] }>("/api/eval-lab/explain/models", { signal }),
  explainSelection: (model: string, passage: string, question: string, signal: AbortSignal) =>
    req<{ answer: string }>("/api/eval-lab/explain", {
      method: "POST", body: JSON.stringify({ model, passage, question }), signal,
    }),
  evalLab: () => req<EvalLabOverview>("/api/eval-lab"),
  submitEvalScenario: (scenarioId: string, payload: EvalSubmitReq) =>
    req<EvalSubmitResp>(`/api/eval-lab/scenarios/${encodeURIComponent(scenarioId)}/submit`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  evalDryRuns: () => req<{ dry_runs: EvalDryRun[] }>("/api/eval-lab/dry-runs"),
  createEvalDryRun: (payload: Partial<EvalDryRun>) =>
    req<EvalDryRun>("/api/eval-lab/dry-runs", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateEvalDryRun: (id: string, payload: Partial<EvalDryRun>) =>
    req<EvalDryRun>(`/api/eval-lab/dry-runs/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  deleteEvalDryRun: (id: string) =>
    req<{ deleted: string }>(`/api/eval-lab/dry-runs/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),
  evalArenaConfig: () => req<EvalArenaConfig>("/api/eval-lab/arena/config"),
  startEvalArena: (payload: {
    task_id: string;
    model_1: string;
    model_2: string;
    prompt: string;
    trap_mode: "pure" | "practice_traps";
  }) =>
    req<EvalArenaSession>("/api/eval-lab/arena/start", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  getEvalArenaSession: (sessionId: string) =>
    req<EvalArenaSession>(`/api/eval-lab/arena/sessions/${encodeURIComponent(sessionId)}`),
  runEvalArenaTurn: (sessionId: string, prompt: string) =>
    req<EvalArenaSession>(`/api/eval-lab/arena/sessions/${encodeURIComponent(sessionId)}/turn`, {
      method: "POST",
      body: JSON.stringify({ prompt }),
    }),
  openArenaReview: (id: string, turn: number, editor: "vscode" | "neovim") =>
    req<{ launched: boolean; workspace: string; command: string }>(
      `/api/eval-lab/arena/sessions/${encodeURIComponent(id)}/review/${turn}/${editor}`, { method: "POST" }
    ),
  gradeEvalArena: (sessionId: string, payload: EvalArenaGradeReq) =>
    req<EvalArenaGradeResp>(`/api/eval-lab/arena/sessions/${encodeURIComponent(sessionId)}/grade`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  saveProfile: (provider: string, handle: string) =>
    req<{ provider: string; handle: string }>("/api/sync/profile", {
      method: "POST",
      body: JSON.stringify({ provider, handle }),
    }),
  runSync: (provider?: string) =>
    req<{ results: Record<string, any>[] }>("/api/sync/run", {
      method: "POST",
      body: JSON.stringify({ provider: provider || null }),
    }),
  ollamaModels: () =>
    req<{ available: boolean; url: string; models: OllamaModel[] }>("/api/ollama/models"),
  ollamaGenerate: (techSlug: string, topic: string, difficulty: string, model?: string) =>
    req<{ module: ModuleDetail }>("/api/ollama/generate", {
      method: "POST",
      body: JSON.stringify({
        tech_slug: techSlug,
        topic,
        difficulty,
        model: model || null,
      }),
    }),
  setDailyGoal: (dailyXpTarget: number) =>
    req<{ daily_xp_target: number }>("/api/daily-goal", {
      method: "POST",
      body: JSON.stringify({ daily_xp_target: dailyXpTarget }),
    }),
  githubStatus: () => req<GitHubStatus>("/api/github/status"),
  githubConnect: (username: string, token?: string) =>
    req<GitHubStatus>("/api/github/connect", {
      method: "POST",
      body: JSON.stringify({ username, token: token || null }),
    }),
  githubRepos: (username?: string) =>
    req<{ repos: GitHubRepo[] }>(
      `/api/github/repos${username ? `?username=${encodeURIComponent(username)}` : ""}`
    ),
  githubStudyPacks: () => req<{ packs: ModuleSummary[] }>("/api/github/study-packs"),
  githubAnalyze: (repo: string, useOllama = false, model?: string) =>
    req<{ module: ModuleDetail; analysis: Record<string, any> }>("/api/github/analyze", {
      method: "POST",
      body: JSON.stringify({ repo, use_ollama: useOllama, model: model || null }),
    }),
};

export const api: typeof liveApi = IS_STATIC_DEMO ? staticDemoApi : liveApi;

export function connectEvents(
  onEvent: (evt: { type: string; payload: any }) => void,
  onStatus: (connected: boolean) => void
): () => void {
  if (IS_STATIC_DEMO) {
    onStatus(true);
    return () => {};
  }
  const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
  const wsUrl = `${proto}//${window.location.host}/ws/events`;
  let closed = false;
  let ws: WebSocket | null = null;
  let timer: number | null = null;

  const open = () => {
    if (closed) return;
    try {
      ws = new WebSocket(wsUrl);
      ws.onopen = () => onStatus(true);
      ws.onclose = () => {
        onStatus(false);
        if (!closed) {
          timer = window.setTimeout(open, 2500);
        }
      };
      ws.onerror = () => onStatus(false);
      ws.onmessage = (msg) => {
        try {
          onEvent(JSON.parse(msg.data));
        } catch {
          // ignore malformed messages
        }
      };
    } catch {
      onStatus(false);
    }
  };

  open();
  return () => {
    closed = true;
    if (timer) window.clearTimeout(timer);
    ws?.close();
  };
}
