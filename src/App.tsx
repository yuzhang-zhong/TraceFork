import { useEffect, useMemo, useRef, useState } from "react";
import { AnalystPilotApp } from "./experiments/analyst-pilot/AnalystPilotApp.js";
import { HumanGoldSubsetApp } from "./experiments/human-gold-subset/HumanGoldSubsetApp.js";
import { guiAgentTasks } from "./projectData.js";
import { analyzeGuiAgentTraces } from "./projectLogic.js";
import {
  appendTraceToTask,
  buildSplitPathLayout,
  mergeTasks,
  parsePastedTrajectory,
  shortText,
  type CanvasNode,
  type LlmProvider,
  type ParsedPasteResult,
} from "./traceWorkbench.js";
import {
  buildDiagnosticRows,
  rankDiagnosticRows,
  type AgentDiagnoseDimension,
  type DiagnosticTaskRow,
} from "./traceDiagnostics.js";
import type { GuiAgentTask, GuiAgentTrace, GuiAgentTraceStep, GuiTraceAnalysis } from "./projectTypes.js";

type Language = "zh" | "en";
type SideTab = "library" | "paste" | "cases";

type StaticLibraryIndex = {
  schemaVersion: string;
  totals?: {
    taskCount?: number;
    comparableTaskCount?: number;
    runCount?: number;
    stepCount?: number;
  };
  tasks?: Array<GuiAgentTask & { staticPath?: string }>;
};

type StaticDiagnosticsIndex = {
  schemaVersion: string;
  rows?: DiagnosticTaskRow[];
};

type ResearchCaseKind =
  | "high_overlap"
  | "strong_rejoin"
  | "persistent_divergence"
  | "human_vs_model"
  | "model_vs_model"
  | "early_split"
  | "long_recovery"
  | "low_missing_divergence";

type ResearchCase = {
  kind: ResearchCaseKind;
  label: string;
  interpretation?: {
    en?: string;
    zh?: string;
  };
  taskId: string;
  staticPath?: string;
  title: string;
  benchmark?: string;
  site?: string;
  runAId: string;
  runBId: string;
  runALabel: string;
  runBLabel: string;
  pairKind: string;
  metrics: {
    missingRate: number;
    overlapRate: number;
    maxDivergence: number;
    meanDivergence: number;
    rejoinStep: number | null;
    persistent: boolean;
    visualFrameRate: number;
    stepPairs: number;
  };
};

type StaticResearchCasesIndex = {
  schemaVersion: string;
  cases?: ResearchCase[];
};

const visibleSearchResultLimit = 100;
const appBaseUrl = import.meta.env.BASE_URL || "/";
const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");

function appUrl(path: string | undefined): string | undefined {
  if (!path) return undefined;
  if (/^(https?:|data:|blob:|embedded:|zip:)/i.test(path)) return path;
  const base = appBaseUrl.endsWith("/") ? appBaseUrl : `${appBaseUrl}/`;
  const relative = path.replace(/^\/+/, "");
  return `${base}${relative}`;
}

function apiUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  return apiBaseUrl ? `${apiBaseUrl}${path.startsWith("/") ? path : `/${path}`}` : path;
}

const copy = {
  zh: {
    title: "TraceFork",
    subtitle: "同一任务下两条 agent 轨迹的分叉树",
    tabLibrary: "搜索",
    tabPaste: "粘贴",
    tabCases: "案例",
    guide: "帮助",
    guideTitle: "TraceFork mini guide",
    guideClose: "关闭",
    guidePercent: "百分数",
    guidePercentBody: "节点上的百分数是当前对齐步骤的 divergence score，越高表示两条轨迹在动作、目标、状态或视觉帧上越不一致。",
    guideGeometry: "路径",
    guideGeometryBody: "箭头始终表示时间顺序。两条路径重叠表示状态转移接近；横向分开表示分叉；后续重新靠近表示可能回归。",
    guideUse: "用法",
    guideUseBody: "右侧可以搜索任务、点选典型案例或粘贴 trajectory。悬停节点可并排看两条轨迹；点逐步偏移条可跳到对应步骤。",
    pasteTitle: "粘贴解析 trajectory",
    libraryTitle: "搜索轨迹库并生成对比",
    language: "EN",
    pasteLabel: "Raw trajectory / JSON",
    pastePlaceholder: "Paste logs, HTML, JSON, image URLs, or data URLs...",
    attachFrames: "Step frames",
    attachFramesHint: "Images stay in this session.",
    chooseFrames: "Choose images",
    noFrames: "No images selected",
    framesSelected: "images selected",
    provider: "解析模型",
    apiKey: "临时 API Key",
    apiKeyPlaceholder: "可选；留空则使用后端环境变量",
    modelName: "解析后 run 名称",
    parse: "解析并加入当前任务",
    parseNoKey: "本地解析",
    search: "搜索 WebArena 任务",
    searchPlaceholder: "关键词、站点、模型、任务描述...",
    diagnose: "AgentDiagnose 检索",
    diagnoseStepOne: "语义 embedding 选择",
    diagnoseStepTwo: "动作关键词",
    diagnoseDimension: "诊断维度",
    diagnoseMinScore: "最低分",
    diagnosePattern: "行为/状态词",
    diagnosePatternPlaceholder: "例如 backtrack, login, verify, category...",
    diagnoseApply: "按诊断检索",
    researchCases: "典型轨迹库",
    researchCasesHint: "20 个真实高价值对比",
    missing: "缺失",
    overlap: "重叠",
    maxDiv: "偏移",
    persistentShort: "持续",
    rejoinShort: "回归",
    selectedCluster: "Selected",
    task: "任务",
    runA: "Run A",
    runB: "Run B",
    generate: "生成对比",
    regenerate: "重新生成",
    emptyTitle: "选一个任务，或粘贴两条轨迹",
    emptyBody: "任务是根节点，两条轨迹从这里向下走；越不一致，分得越开。",
    noResults: "暂无搜索结果，使用内置样例作为本地 fallback。",
    selected: "已选择",
    steps: "步",
    divergence: "最大偏移",
    rejoin: "回归",
    persistent: "持续偏移",
    yes: "是",
    no: "否",
    noRejoin: "未回归",
    boundary: "边界：只抽取可观察动作、目标、URL 与状态；不展示或分析 private reasoning / chain-of-thought。",
    parsedTask: "已导入任务包",
    parsedTrace: "已加入单条 trajectory",
    parseFailed: "解析失败",
    dbFallback: "线上库不可用，正在使用本地样例搜索。",
    dbLoaded: "已加载线上/本地轨迹库结果。",
    staticLoaded: "已加载真实静态轨迹库",
    staticFailed: "真实静态轨迹库不可用，使用 API / 本地 fallback。",
    frameAvailable: "有帧",
    noComparableRuns: "需要同一任务下至少两条轨迹。",
    arrowLegend: "箭头方向 = 时间顺序，上一步动作 → 下一步动作",
    laneLegendA: "蓝色 Run A",
    laneLegendB: "绿色 Run B",
    dashedLegend: "虚线 = 靠近/回归或缺失帧",
    hoverHint: "悬停查看动作、状态、agent output 与截图",
    target: "目标",
    observation: "观察",
    agentOutput: "Agent output",
    frames: "页面帧",
    vs: "对比",
    outcome: "结果",
    stepsLabel: "步数",
    actionMix: "动作构成",
    lastStep: "最后一步",
    firstFork: "首次分叉",
    rejoinAt: "回归",
    peak: "最大偏移",
    matchedSteps: "一致步骤",
    whyDiffer: "差异来源",
    stepStrip: "逐步偏移",
    stepStripHint: "点一步可在树上定位",
    stepWord: "步",
    noFork: "未分叉",
    atStep: "第 {n} 步",
    success: "成功",
    failed: "失败",
    unknownOutcome: "未知",
    noMatch: "无对应步骤",
    sameStep: "两条一致",
    filterTitle: "按诊断筛选",
    frequentTerms: "常见动作词",
    legendSame: "合并 = 两条轨迹这一步一致",
    legendMissing: "虚线 = 一方没有对应步骤",
    action: "动作",
    url: "页面",
    differs: "不同",
  },
  en: {
    title: "TraceFork",
    subtitle: "Where two agent runs on the same task fork and rejoin",
    tabLibrary: "Search",
    tabPaste: "Paste",
    tabCases: "Cases",
    guide: "Guide",
    guideTitle: "TraceFork mini guide",
    guideClose: "Close",
    guidePercent: "Percentages",
    guidePercentBody: "The percentage on a node is the divergence score for the aligned step. Higher means the two runs disagree more in action, target, state, or visual frame.",
    guideGeometry: "Paths",
    guideGeometryBody: "Arrows always show time order. Overlap means similar state transitions; horizontal separation means divergence; later narrowing means possible rejoin.",
    guideUse: "How to use",
    guideUseBody: "Use the right rail to search tasks, pick a research case, or paste a trajectory. Hover a node to see both runs side by side; click a bar in the step strip to jump to that step.",
    pasteTitle: "Paste and parse trajectory",
    libraryTitle: "Search trajectory library and compare",
    language: "中文",
    pasteLabel: "Raw trajectory / JSON",
    pastePlaceholder: "Paste logs, HTML, JSON, image URLs, or data URLs...",
    attachFrames: "Step frames",
    attachFramesHint: "Images stay in this session.",
    chooseFrames: "Choose images",
    noFrames: "No images selected",
    framesSelected: "images selected",
    provider: "Parser model",
    apiKey: "Temporary API key",
    apiKeyPlaceholder: "Optional; empty uses server env key",
    modelName: "Parsed run name",
    parse: "Parse and add to task",
    parseNoKey: "Parse locally",
    search: "Search WebArena tasks",
    searchPlaceholder: "Keyword, site, model, task instruction...",
    diagnose: "AgentDiagnose retrieval",
    diagnoseStepOne: "Select with semantic embeddings",
    diagnoseStepTwo: "Action terms",
    diagnoseDimension: "Diagnostic dimension",
    diagnoseMinScore: "Min score",
    diagnosePattern: "Behavior/state term",
    diagnosePatternPlaceholder: "e.g. backtrack, login, verify, category...",
    diagnoseApply: "Retrieve by diagnosis",
    researchCases: "Research cases",
    researchCasesHint: "20 high-value real comparisons",
    missing: "Missing",
    overlap: "Overlap",
    maxDiv: "Div.",
    persistentShort: "Persistent",
    rejoinShort: "Rejoin",
    selectedCluster: "Selected task",
    task: "Task",
    runA: "Run A",
    runB: "Run B",
    generate: "Generate comparison",
    regenerate: "Regenerate",
    emptyTitle: "Pick a task, or paste two runs",
    emptyBody: "The task is the root. Both runs flow down from it and spread apart where they disagree.",
    noResults: "No search results yet; built-in samples are used as local fallback.",
    selected: "Selected",
    steps: "steps",
    divergence: "Max divergence",
    rejoin: "Rejoin",
    persistent: "Persistent",
    yes: "Yes",
    no: "No",
    noRejoin: "No rejoin",
    boundary: "Boundary: extracts observable actions, targets, URLs, and states only; no private reasoning or chain-of-thought analysis.",
    parsedTask: "Imported task bundle",
    parsedTrace: "Added single trajectory",
    parseFailed: "Parse failed",
    dbFallback: "Online library unavailable; using local sample search.",
    dbLoaded: "Loaded online/local trajectory results.",
    staticLoaded: "Loaded real static trajectory library",
    staticFailed: "Real static trajectory library unavailable; using API / local fallback.",
    frameAvailable: "Frame",
    noComparableRuns: "At least two runs from the same task are required.",
    arrowLegend: "Arrow direction = time order, previous action → next action",
    laneLegendA: "Blue Run A",
    laneLegendB: "Green Run B",
    dashedLegend: "Dashed = converging/rejoin or missing frame",
    hoverHint: "Hover for action, state, agent output, and screenshots",
    target: "Target",
    observation: "Observation",
    agentOutput: "Agent output",
    frames: "Page frames",
    vs: "vs",
    outcome: "Outcome",
    stepsLabel: "Steps",
    actionMix: "Action mix",
    lastStep: "Last step",
    firstFork: "First fork",
    rejoinAt: "Rejoin",
    peak: "Peak divergence",
    matchedSteps: "Matched steps",
    whyDiffer: "Where they differ",
    stepStrip: "Divergence by step",
    stepStripHint: "Click a step to find it in the tree",
    stepWord: "steps",
    noFork: "No fork",
    atStep: "step {n}",
    success: "Success",
    failed: "Failed",
    unknownOutcome: "Unknown",
    noMatch: "No matching step",
    sameStep: "Both runs",
    filterTitle: "Filter by diagnosis",
    frequentTerms: "Frequent action terms",
    legendSame: "Merged = both runs agree",
    legendMissing: "Dashed = no counterpart step",
    action: "Action",
    url: "Page",
    differs: "differs",
  },
} satisfies Record<Language, Record<string, string>>;

const providerOptions: Array<{ value: LlmProvider | "local"; label: string }> = [
  { value: "local", label: "Local heuristic" },
  { value: "openai", label: "OpenAI" },
  { value: "gemini", label: "Gemini" },
];

const diagnoseDimensions: Array<{ value: AgentDiagnoseDimension; labels: Record<Language, string> }> = [
  { value: "backtracking_exploration", labels: { zh: "回退 / 探索", en: "Backtracking / exploration" } },
  { value: "task_decomposition", labels: { zh: "任务分解", en: "Task decomposition" } },
  { value: "observation_reading", labels: { zh: "观察读取", en: "Observation reading" } },
  { value: "self_verification", labels: { zh: "自我验证", en: "Self-verification" } },
  { value: "objective_quality", labels: { zh: "目标质量", en: "Objective quality" } },
  { value: "state_transition", labels: { zh: "状态转移 / 循环", en: "State transition / loops" } },
  { value: "visual_evidence", labels: { zh: "视觉证据", en: "Visual evidence" } },
];

type ActionChip = {
  term: string;
  count: number;
  active: boolean;
};

function uniqueTraceB(task: GuiAgentTask, traceAId: string, traceBId: string): GuiAgentTrace {
  const traceA = task.traces.find((trace) => trace.traceId === traceAId) ?? task.traces[0];
  return (
    task.traces.find((trace) => trace.traceId === traceBId && trace.traceId !== traceA.traceId) ??
    task.traces.find((trace) => trace.traceId !== traceA.traceId) ??
    task.traces[0]
  );
}

function eventLabel(event: GuiTraceAnalysis["comparisons"][number]["event"] | "task", language: Language): string {
  const labels = {
    zh: {
      task: "任务起点",
      stable: "稳定",
      diverged: "分叉",
      converging: "靠近",
      rejoined: "回归",
      persistent_divergence: "持续偏移",
    },
    en: {
      task: "Task root",
      stable: "Stable",
      diverged: "Diverged",
      converging: "Converging",
      rejoined: "Rejoined",
      persistent_divergence: "Persistent",
    },
  } satisfies Record<Language, Record<typeof event, string>>;
  return labels[language][event];
}

function displayableImageRef(ref: string | undefined): string | undefined {
  if (!ref) return undefined;
  if (/^(data:image\/|https?:\/\/)/i.test(ref)) return ref;
  if (ref.startsWith("/")) return appUrl(ref);
  return undefined;
}

function compactMeta(parts: Array<string | undefined | null>): string {
  return parts.filter((part): part is string => Boolean(part && part !== "unknown")).join(" / ");
}

function traceLabel(trace: GuiAgentTrace): string {
  const suffix = compactMeta([trace.actorType, trace.observationMode, trace.outcome, trace.promptSetting]);
  return suffix ? `${trace.modelId} · ${suffix}` : trace.modelId;
}

function scorePercent(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

function compactPercent(value: number): string {
  return `${Math.round(value * 100)}%`;
}

function researchCaseMetric(caseRow: ResearchCase, language: Language): string {
  const t = copy[language];
  if (caseRow.kind === "high_overlap") return `${t.overlap} ${compactPercent(caseRow.metrics.overlapRate)}`;
  if (caseRow.kind === "strong_rejoin" || caseRow.kind === "long_recovery") {
    return caseRow.metrics.rejoinStep === null ? t.noRejoin : `${t.rejoinShort} ${caseRow.metrics.rejoinStep}`;
  }
  if (caseRow.kind === "persistent_divergence") return `${t.persistentShort} ${compactPercent(caseRow.metrics.maxDivergence)}`;
  return `${t.maxDiv} ${compactPercent(caseRow.metrics.maxDivergence)}`;
}

function researchCaseTitle(caseRow: ResearchCase): string {
  return [
    caseRow.label,
    caseRow.interpretation?.en,
    caseRow.pairKind,
    `${caseRow.runALabel} vs ${caseRow.runBLabel}`,
    `missing ${compactPercent(caseRow.metrics.missingRate)}`,
    `overlap ${compactPercent(caseRow.metrics.overlapRate)}`,
    `max divergence ${compactPercent(caseRow.metrics.maxDivergence)}`,
  ].join(" · ");
}

function researchCaseInterpretation(caseRow: ResearchCase, language: Language): string {
  const text = caseRow.interpretation?.[language];
  if (text) return text;
  if (caseRow.kind === "high_overlap") {
    return language === "zh" ? "该值表示两条轨迹大部分步骤仍保持可比。" : "This value means most steps remain comparable across the two runs.";
  }
  if (caseRow.kind === "strong_rejoin" || caseRow.kind === "long_recovery") {
    return language === "zh" ? "该值表示分叉后重新回到可比状态的位置。" : "This value marks where the runs return to a comparable state after a split.";
  }
  return language === "zh"
    ? "该值表示两条轨迹在动作、目标或状态上的最大可观察差异。"
    : "This value summarizes the largest observable action, target, or state difference.";
}

function isDisplayableResearchCase(caseRow: ResearchCase): boolean {
  if (/\bfailed|failure|early stop|unable to|could not|cannot|not found|same action\b/i.test(`${caseRow.label} ${caseRow.kind} ${caseRow.runALabel} ${caseRow.runBLabel}`)) {
    return false;
  }
  if (caseRow.metrics.missingRate > 0.3) return false;
  if (caseRow.metrics.stepPairs < 4) return false;
  return true;
}

function isComparableTask(task: GuiAgentTask): boolean {
  return task.traces.length >= 2;
}

function taskRunSummary(task: GuiAgentTask, language: Language): string {
  if (task.traces.length === 0) return language === "zh" ? "点击加载 runs" : "Click to load runs";
  const humanCount = task.traces.filter((trace) => trace.actorType === "human" || trace.agentKind === "human").length;
  const modelCount = task.traces.length - humanCount;
  const successCount = task.traces.filter((trace) => trace.outcome === "success").length;
  const failedCount = task.traces.filter((trace) => trace.outcome === "failed").length;
  const outcome = successCount || failedCount ? `${successCount} success / ${failedCount} failed` : "outcome unknown";
  return `${task.traces.length} runs · ${modelCount} model / ${humanCount} human · ${outcome}`;
}

function taskSourceLabel(task: GuiAgentTask): string {
  return compactMeta([task.benchmark, task.site, task.sourceCollection]) || task.domain;
}

function taskQuestion(task: GuiAgentTask, max = 170): string {
  const instruction = task.instruction.replace(/^Inspect (official|human) trajectory for [^.]+\./i, "").trim();
  const title = task.title.replace(/^Task\s+\d+:\s*/i, "").trim();
  const state = task.textState || task.visualState;
  const category = state.match(/\[(?:IMG|BUTTON|LINK|TEXTBOX)[^\]]*\]\s*([^,\n]{8,90})/i)?.[1];
  return shortText(instruction || title || category || task.successCriteria || task.domain, max);
}

function tasksFromDiagnosticRows(rows: DiagnosticTaskRow[], taskPool: GuiAgentTask[]): GuiAgentTask[] {
  const byId = new Map(taskPool.map((task) => [task.taskId, task]));
  return rows.map((row) => byId.get(row.taskId)).filter((task): task is GuiAgentTask => Boolean(task));
}

function normalizeChipTerm(term: string): string {
  return term
    .replace(/\b(?:observable|target|browser|navigate|internal|role|label|text|attr|page|action)\b/gi, " ")
    .replace(/[^a-z0-9+ -]+/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function chipTermFromActionTerm(term: string): string | null {
  const normalized = normalizeChipTerm(term);
  if (!normalized) return null;
  const parts = normalized.split(/\s+/).filter((part) => part.length > 2);
  if (parts.length === 0) return null;
  return parts.slice(0, 4).join(" ");
}

function buildActionChips(rows: DiagnosticTaskRow[], selectedTaskId: string, activeTerm: string): ActionChip[] {
  const selected = rows.find((row) => row.taskId === selectedTaskId);
  const orderedRows = selected ? [selected, ...rows.filter((row) => row.taskId !== selectedTaskId)] : rows;
  const counts = new Map<string, number>();
  orderedRows.slice(0, 160).forEach((row, rowIndex) => {
    const terms = [...row.actionTerms, ...row.stateTerms.slice(0, 4)];
    terms.forEach((term) => {
      const chip = chipTermFromActionTerm(term);
      if (!chip || chip.length < 3 || chip.length > 34) return;
      const weight = row.taskId === selectedTaskId ? 4 : rowIndex < 16 ? 2 : 1;
      counts.set(chip, (counts.get(chip) ?? 0) + weight);
    });
  });
  const active = activeTerm.toLowerCase();
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 18)
    .map(([term, count]) => ({
      term,
      count,
      active: Boolean(active && term.toLowerCase().includes(active)),
    }));
}

function staticPathForTask(task: GuiAgentTask): string | undefined {
  const maybeStatic = task as GuiAgentTask & { staticPath?: string };
  return maybeStatic.staticPath;
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(reader.error ?? new Error("Could not read image file"));
    reader.readAsDataURL(file);
  });
}

function libraryStatus(prefix: string, index: StaticLibraryIndex): string {
  const totals = index.totals;
  if (!totals) return prefix;
  return `${prefix}: ${totals.taskCount ?? 0} tasks / ${totals.runCount ?? 0} runs / ${totals.stepCount ?? 0} steps / ${
    totals.comparableTaskCount ?? 0
  } comparable`;
}

async function parseWithApi(
  rawText: string,
  provider: LlmProvider | "local",
  apiKey: string,
  modelName: string,
  selectedTask: GuiAgentTask,
): Promise<ParsedPasteResult> {
  if (provider === "local") {
    return parsePastedTrajectory(rawText, selectedTask, modelName);
  }

  try {
    const response = await fetch(apiUrl("/api/trajectory/parse-paste"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        rawText,
        provider,
        apiKey,
        modelName,
        task: {
          taskId: selectedTask.taskId,
          title: selectedTask.title,
          instruction: selectedTask.instruction,
          domain: selectedTask.domain,
          startUrl: selectedTask.startUrl,
          successCriteria: selectedTask.successCriteria,
          screenshotSize: selectedTask.screenshotSize,
        },
      }),
    });
    if (!response.ok) throw new Error(await response.text());
    return (await response.json()) as ParsedPasteResult;
  } catch {
    return parsePastedTrajectory(rawText, selectedTask, modelName);
  }
}

type StepComparison = GuiTraceAnalysis["comparisons"][number];

type RunSummary = {
  steps: number;
  outcome: GuiAgentTrace["outcome"];
  mix: Array<[string, number]>;
  last: string;
};

type AlignmentSummary = {
  total: number;
  matched: number;
  firstFork: number | null;
  rejoin: number | null;
  persistent: boolean;
  peakScore: number;
  peakStep: number | null;
  reasons: Array<{ key: string; count: number }>;
};

const reasonLabels: Record<string, Record<Language, string>> = {
  target_mismatch: { en: "Different element", zh: "点了不同元素" },
  operation_mismatch: { en: "Different action", zh: "动作不同" },
  state_transition_mismatch: { en: "Different page state", zh: "页面状态不同" },
  modality_evidence_conflict: { en: "DOM and screen disagree", zh: "DOM 与画面不一致" },
  missing_visual_entity: { en: "Element not on screen", zh: "画面里没有该元素" },
  missing_dom_entity: { en: "Element not in DOM", zh: "DOM 里没有该元素" },
  ocr_conflict: { en: "Text read differently", zh: "文字识别不同" },
  agent_failure: { en: "Agent stopped", zh: "agent 中途停止" },
  loop_or_backtrack: { en: "Loop or backtrack", zh: "循环或回退" },
  irreversible_side_effect: { en: "Irreversible action", zh: "不可撤销的操作" },
  extra_recovery_step: { en: "Extra recovery step", zh: "多出的补救步骤" },
  missing_counterpart: { en: "No counterpart step", zh: "一方没有对应步骤" },
  other: { en: "Smaller differences", zh: "其他细小差异" },
};

function stepAction(step: GuiAgentTraceStep | null | undefined, max = 40): string {
  if (!step) return "";
  const target = shortText(step.target.label, max);
  const typed = step.inputText ? ` "${shortText(step.inputText, 24)}"` : "";
  return target && target !== "No observable summary" ? `${step.actionType} ${target}${typed}` : `${step.actionType}${typed}`;
}

function summarizeRun(trace: GuiAgentTrace): RunSummary {
  const counts = new Map<string, number>();
  trace.steps.forEach((step) => counts.set(step.actionType, (counts.get(step.actionType) ?? 0) + 1));
  const lastStep = trace.steps[trace.steps.length - 1];
  return {
    steps: trace.steps.length,
    outcome: trace.outcome,
    mix: [...counts.entries()].sort((a, b) => b[1] - a[1]),
    last: lastStep ? stepAction(lastStep, 34) : "",
  };
}

function summarizeAlignment(analysis: GuiTraceAnalysis): AlignmentSummary {
  const comparisons = analysis.comparisons;
  const matched = comparisons.filter(
    (comparison) => comparison.textStep && comparison.visionStep && (comparison.event === "stable" || comparison.event === "rejoined"),
  ).length;
  const peak = comparisons.reduce<StepComparison | null>(
    (best, comparison) => (!best || comparison.divergenceScore > best.divergenceScore ? comparison : best),
    null,
  );
  const reasonCounts = new Map<string, number>();
  comparisons
    .filter((comparison) => comparison.event !== "stable" && comparison.event !== "rejoined")
    .forEach((comparison) => {
      const key =
        !comparison.textStep || !comparison.visionStep
          ? "missing_counterpart"
          : comparison.divergenceType && reasonLabels[comparison.divergenceType]
            ? comparison.divergenceType
            : comparison.actionTypeDiff
              ? "operation_mismatch"
              : comparison.targetElementDiff >= 0.5
                ? "target_mismatch"
                : comparison.stateSemanticDistance >= 0.26
                  ? "state_transition_mismatch"
                  : "other";
      reasonCounts.set(key, (reasonCounts.get(key) ?? 0) + 1);
    });
  const firstFork =
    analysis.metrics?.firstDivergenceStep ??
    comparisons.find((comparison) => comparison.event !== "stable" && comparison.event !== "rejoined")?.stepIndex ??
    null;
  return {
    total: comparisons.length,
    matched,
    firstFork,
    rejoin: analysis.rejoinStep,
    persistent: analysis.persistentDivergence,
    peakScore: peak?.divergenceScore ?? 0,
    peakStep: peak && peak.divergenceScore > 0 ? peak.stepIndex : null,
    reasons: [...reasonCounts.entries()].map(([key, count]) => ({ key, count })).sort((a, b) => b.count - a.count),
  };
}

function outcomeLabel(outcome: GuiAgentTrace["outcome"], language: Language): string {
  const t = copy[language];
  if (outcome === "success") return t.success;
  if (outcome === "failed") return t.failed;
  return t.unknownOutcome;
}

function stepRef(step: number | null, language: Language, fallback: string): string {
  if (step === null) return fallback;
  return copy[language].atStep.replace("{n}", String(step));
}

function runRole(trace: GuiAgentTrace): string {
  return compactMeta([trace.actorType, trace.observationMode, trace.promptSetting]);
}

function differenceKeys(comparison: StepComparison | undefined): Array<"action" | "target" | "state"> {
  if (!comparison || !comparison.textStep || !comparison.visionStep) return [];
  const keys: Array<"action" | "target" | "state"> = [];
  if (comparison.actionTypeDiff) keys.push("action");
  if (comparison.targetElementDiff >= 0.5) keys.push("target");
  if (comparison.stateSemanticDistance >= 0.26) keys.push("state");
  return keys;
}

function App() {
  const experimentMode = new URLSearchParams(window.location.search).get("experiment");
  if (experimentMode === "gold") return <HumanGoldSubsetApp />;
  if (experimentMode === "pilot") return <AnalystPilotApp />;

  const [language, setLanguage] = useState<Language>("en");
  const t = copy[language];
  const [guideOpen, setGuideOpen] = useState(false);
  const [activeSideTab, setActiveSideTab] = useState<SideTab>("library");
  const initialTasks = useMemo(() => guiAgentTasks.filter(isComparableTask), []);
  const initialTask = initialTasks[0] ?? guiAgentTasks[0];
  const [tasks, setTasks] = useState<GuiAgentTask[]>(initialTasks.length ? initialTasks : guiAgentTasks);
  const [searchResults, setSearchResults] = useState<GuiAgentTask[]>(initialTasks.length ? initialTasks : guiAgentTasks);
  const [selectedTaskId, setSelectedTaskId] = useState(initialTask.taskId);
  const [traceAId, setTraceAId] = useState(initialTask.traces[0].traceId);
  const [traceBId, setTraceBId] = useState(initialTask.traces[1]?.traceId ?? initialTask.traces[0].traceId);
  const [hasGenerated, setHasGenerated] = useState(false);
  const [rawText, setRawText] = useState("");
  const [provider, setProvider] = useState<LlmProvider | "local">("local");
  const [apiKey, setApiKey] = useState("");
  const [modelName, setModelName] = useState("pasted-run");
  const [attachedFrameCount, setAttachedFrameCount] = useState(0);
  const [query, setQuery] = useState("");
  const [diagnoseDimension, setDiagnoseDimension] = useState<AgentDiagnoseDimension>("backtracking_exploration");
  const [diagnoseMinScore, setDiagnoseMinScore] = useState("3");
  const [diagnosePattern, setDiagnosePattern] = useState("");
  const [staticLibrary, setStaticLibrary] = useState<StaticLibraryIndex | null>(null);
  const [staticDiagnostics, setStaticDiagnostics] = useState<StaticDiagnosticsIndex | null>(null);
  const [researchCases, setResearchCases] = useState<ResearchCase[]>([]);
  const [status, setStatus] = useState(t.noResults);

  const selectedTask = useMemo(
    () => tasks.find((task) => task.taskId === selectedTaskId) ?? tasks[0],
    [selectedTaskId, tasks],
  );
  const traceA = useMemo(
    () => selectedTask.traces.find((trace) => trace.traceId === traceAId) ?? selectedTask.traces[0],
    [selectedTask, traceAId],
  );
  const traceB = useMemo(() => uniqueTraceB(selectedTask, traceA.traceId, traceBId), [selectedTask, traceA.traceId, traceBId]);
  const analysis = useMemo(() => analyzeGuiAgentTraces(selectedTask, traceA, traceB), [selectedTask, traceA, traceB]);
  const layout = useMemo(
    () => (hasGenerated ? buildSplitPathLayout(selectedTask, traceA, traceB, analysis) : null),
    [analysis, hasGenerated, selectedTask, traceA, traceB],
  );
  const diagnosticPool = useMemo(() => (staticLibrary?.tasks?.length ? staticLibrary.tasks : tasks), [staticLibrary, tasks]);
  const diagnosticRows = useMemo(
    () => (staticDiagnostics?.rows?.length ? staticDiagnostics.rows : buildDiagnosticRows(diagnosticPool)),
    [diagnosticPool, staticDiagnostics],
  );
  const visibleDiagnosticRows = useMemo(() => {
    const visibleIds = new Set(searchResults.map((task) => task.taskId));
    const visibleRows = diagnosticRows.filter((row) => visibleIds.has(row.taskId));
    return visibleRows.length ? visibleRows : diagnosticRows;
  }, [diagnosticRows, searchResults]);
  const embeddingRows = useMemo(
    () =>
      rankDiagnosticRows(visibleDiagnosticRows, {
        dimension: diagnoseDimension,
        minScore: Math.min(2, Number(diagnoseMinScore) || 2),
        taskQuery: query,
      }),
    [diagnoseDimension, diagnoseMinScore, query, visibleDiagnosticRows],
  );
  const actionChips = useMemo(
    () => buildActionChips(embeddingRows.length ? embeddingRows : diagnosticRows, selectedTask.taskId, diagnosePattern),
    [diagnosePattern, diagnosticRows, embeddingRows, selectedTask.taskId],
  );

  async function hydrateTask(task: GuiAgentTask): Promise<GuiAgentTask> {
    if (task.traces.length >= 2 && task.traces.every((trace) => trace.steps.length > 0)) return task;
    const staticPath = staticPathForTask(task);
    if (staticPath) {
      try {
        const response = await fetch(appUrl(staticPath) ?? staticPath);
        if (response.ok) {
          return (await response.json()) as GuiAgentTask;
        }
      } catch {
        // Fall through to the API route below.
      }
    }
    try {
      const response = await fetch(apiUrl(`/api/tasks/${encodeURIComponent(task.taskId)}/runs`));
      if (!response.ok) return task;
      const payload = (await response.json()) as { ok?: boolean; task?: GuiAgentTask };
      return payload.ok && payload.task ? payload.task : task;
    } catch {
      return task;
    }
  }

  async function chooseTask(task: GuiAgentTask) {
    const hydratedTask = await hydrateTask(task);
    if (hydratedTask.traces.length === 0) {
      setStatus(language === "zh" ? "这个任务还没有可读取的轨迹步骤。" : "This task has no readable trajectory runs yet.");
      return;
    }
    setTasks((current) => mergeTasks(current, [hydratedTask]));
    setSelectedTaskId(hydratedTask.taskId);
    setTraceAId(hydratedTask.traces[0]?.traceId ?? "");
    setTraceBId(hydratedTask.traces[1]?.traceId ?? hydratedTask.traces[0]?.traceId ?? "");
    setHasGenerated(hydratedTask.traces.length >= 2);
    if (hydratedTask.traces.length < 2) {
      setStatus(t.noComparableRuns);
    }
  }

  useEffect(() => {
    let cancelled = false;
    async function loadLibrary() {
      try {
        const response = await fetch(appUrl("/trajectory-library/index.json") ?? "/trajectory-library/index.json");
        if (!response.ok) throw new Error("static library unavailable");
        const index = (await response.json()) as StaticLibraryIndex;
        const libraryTasks = (Array.isArray(index.tasks) ? index.tasks : []).filter(isComparableTask);
        if (libraryTasks.length === 0) throw new Error("static library is empty");
        if (cancelled) return;
        setStaticLibrary(index);
        void fetch(appUrl("/trajectory-library/diagnostics.json") ?? "/trajectory-library/diagnostics.json")
          .then((diagnosticsResponse) => (diagnosticsResponse.ok ? diagnosticsResponse.json() : null))
          .then((diagnostics: StaticDiagnosticsIndex | null) => {
            if (!cancelled && diagnostics?.rows?.length) setStaticDiagnostics(diagnostics);
          })
          .catch(() => {
            // Diagnostics are an optional search accelerator; keyword search still works without them.
          });
        void fetch(appUrl("/trajectory-library/research-cases.json") ?? "/trajectory-library/research-cases.json")
          .then((casesResponse) => (casesResponse.ok ? casesResponse.json() : null))
          .then((casesIndex: StaticResearchCasesIndex | null) => {
            if (!cancelled && Array.isArray(casesIndex?.cases)) setResearchCases(casesIndex.cases.filter(isDisplayableResearchCase).slice(0, 20));
          })
          .catch(() => {
            // Research cases are optional; the search and diagnose flows remain available.
          });
        setTasks((current) => mergeTasks(current, libraryTasks));
        setSearchResults(libraryTasks);
        setStatus(libraryStatus(t.staticLoaded, index));
        const firstComparable = libraryTasks.find((task) => task.traces.length >= 2) ?? libraryTasks[0];
        void chooseTask(firstComparable);
        return;
      } catch {
        if (!cancelled) setStatus(t.staticFailed);
      }
      try {
        const response = await fetch(apiUrl("/api/tasks?query="));
        if (!response.ok) throw new Error("remote library unavailable");
        const payload = (await response.json()) as { ok?: boolean; tasks?: GuiAgentTask[] };
          const remoteTasks = (Array.isArray(payload.tasks) ? payload.tasks : []).filter(isComparableTask);
        if (remoteTasks.length === 0) throw new Error("remote library is empty");
        if (cancelled) return;
        setTasks((current) => mergeTasks(current, remoteTasks));
        setSearchResults(remoteTasks);
        setStatus(`${t.dbLoaded} · ${remoteTasks.length} result(s)`);
        const firstComparable = remoteTasks.find((task) => task.traces.length >= 2) ?? remoteTasks[0];
        void chooseTask(firstComparable);
        return;
      } catch {
        if (!cancelled) setStatus(t.dbFallback);
      }
    }
    void loadLibrary();
    return () => {
      cancelled = true;
    };
  }, []);

  function applyTasks(nextTasks: GuiAgentTask[], preferredTaskId?: string) {
    setTasks(nextTasks);
    const nextTask = nextTasks.find((task) => task.taskId === preferredTaskId) ?? nextTasks[0];
    setSearchResults(nextTasks);
    void chooseTask(nextTask);
  }

  async function handleParsePaste() {
    const result = await parseWithApi(rawText, provider, apiKey, modelName || "pasted-run", selectedTask);
    if (!result.ok) {
      setStatus(`${t.parseFailed}: ${result.errors[0] ?? "unknown error"}`);
      return;
    }
    if (result.mode === "task_bundle") {
      const nextTasks = mergeTasks(tasks, result.tasks);
      applyTasks(nextTasks, result.tasks[0]?.taskId);
      setStatus(`${t.parsedTask}: ${result.tasks.length}`);
      setRawText("");
      return;
    }
    const nextTasks = appendTraceToTask(tasks, selectedTask.taskId, result.trace);
    setTasks(nextTasks);
    setSearchResults(nextTasks);
    setTraceBId(result.trace.traceId);
    setHasGenerated(true);
    setStatus(`${t.parsedTrace}: ${result.trace.modelId} / ${result.trace.steps.length} ${t.steps}`);
    setRawText("");
  }

  async function handleAttachFrames(files: FileList | null) {
    const imageFiles = [...(files ?? [])].filter((file) => /^image\/(png|jpeg|jpg|webp|gif)$/i.test(file.type));
    if (imageFiles.length === 0) return;
    try {
      const dataUrls = await Promise.all(imageFiles.slice(0, 12).map(fileToDataUrl));
      const frameBlock = dataUrls.map((url, index) => `[frame ${index + 1}] image: ${url}`).join("\n");
      setRawText((current) => [current.trim(), frameBlock].filter(Boolean).join("\n"));
      setAttachedFrameCount(dataUrls.length);
      setStatus(language === "zh" ? `已附加 ${dataUrls.length} 张页面帧。` : `Attached ${dataUrls.length} page frame(s).`);
    } catch (error) {
      setStatus(`${t.parseFailed}: ${error instanceof Error ? error.message : "image read failed"}`);
    }
  }

  async function handleSearch() {
    const needle = query.trim().toLowerCase();
    if (staticLibrary?.tasks?.length) {
      const filtered = filterTasks(staticLibrary.tasks, needle);
      if (filtered.length > 0 || needle) {
        setSearchResults(filtered);
        setTasks((current) => mergeTasks(current, filtered));
        setStatus(`${libraryStatus(t.staticLoaded, staticLibrary)} · ${filtered.length} result(s)`);
        return;
      }
    }
    try {
      const response = await fetch(apiUrl(`/api/tasks?query=${encodeURIComponent(needle)}`));
      if (!response.ok) throw new Error("search unavailable");
      const payload = (await response.json()) as { ok?: boolean; tasks?: GuiAgentTask[] };
      const remoteTasks = (Array.isArray(payload.tasks) ? payload.tasks : []).filter(isComparableTask);
      const nextTasks = remoteTasks.length > 0 ? mergeTasks(tasks, remoteTasks) : tasks;
      setTasks(nextTasks);
      setSearchResults(remoteTasks.length > 0 ? remoteTasks : filterTasks(nextTasks, needle));
      setStatus(t.dbLoaded);
    } catch {
      if (staticLibrary?.tasks?.length) {
        const filtered = filterTasks(staticLibrary.tasks, needle);
        setSearchResults(filtered);
        setTasks((current) => mergeTasks(current, filtered));
        setStatus(`${libraryStatus(t.staticLoaded, staticLibrary)} · ${filtered.length} result(s)`);
        return;
      }
      setSearchResults(filterTasks(tasks, needle));
      setStatus(t.dbFallback);
    }
  }

  function runDiagnoseSearch(pattern = diagnosePattern, dimension = diagnoseDimension, minScoreValue = diagnoseMinScore) {
    const minScore = Number(minScoreValue) || 3;
    const options = {
      dimension,
      minScore,
      pattern,
      taskQuery: query,
    };
    const rankedRows = rankDiagnosticRows(diagnosticRows, options);
    const filtered = tasksFromDiagnosticRows(rankedRows, diagnosticPool).filter(isComparableTask);
    setSearchResults(filtered);
    setTasks((current) => mergeTasks(current, filtered));
    setStatus(`${copy[language].diagnose}: ${filtered.length} result(s)`);
  }

  function handleDiagnoseSearch() {
    runDiagnoseSearch();
  }

  function handleActionTermSelect(term: string) {
    setDiagnosePattern(term);
  }

  async function chooseResearchCase(caseRow: ResearchCase) {
    const indexedTask =
      tasks.find((task) => task.taskId === caseRow.taskId) ??
      staticLibrary?.tasks?.find((task) => task.taskId === caseRow.taskId);
    if (!indexedTask) {
      setStatus(language === "zh" ? "该典型案例还没有加载到本地索引。" : "This research case is not available in the local index.");
      return;
    }
    const hydratedTask = await hydrateTask(
      { ...indexedTask, staticPath: caseRow.staticPath ?? staticPathForTask(indexedTask) } as GuiAgentTask & { staticPath?: string },
    );
    const nextTraceA = hydratedTask.traces.find((trace) => trace.traceId === caseRow.runAId) ?? hydratedTask.traces[0];
    const nextTraceB =
      hydratedTask.traces.find((trace) => trace.traceId === caseRow.runBId && trace.traceId !== nextTraceA?.traceId) ??
      hydratedTask.traces.find((trace) => trace.traceId !== nextTraceA?.traceId) ??
      hydratedTask.traces[0];
    if (!nextTraceA || !nextTraceB || nextTraceA.traceId === nextTraceB.traceId) {
      setStatus(t.noComparableRuns);
      return;
    }
    setTasks((current) => mergeTasks(current, [hydratedTask]));
    setSelectedTaskId(hydratedTask.taskId);
    setTraceAId(nextTraceA.traceId);
    setTraceBId(nextTraceB.traceId);
    setHasGenerated(true);
    setStatus(`${copy[language].researchCases}: ${caseRow.label} · ${researchCaseMetric(caseRow, language)}`);
  }

  const summaryA = useMemo(() => summarizeRun(traceA), [traceA]);
  const summaryB = useMemo(() => summarizeRun(traceB), [traceB]);
  const alignment = useMemo(() => summarizeAlignment(analysis), [analysis]);
  const comparisonByStep = useMemo(
    () => new Map(analysis.comparisons.map((comparison) => [comparison.stepIndex, comparison])),
    [analysis],
  );
  const [focusStep, setFocusStep] = useState<number | null>(null);

  function jumpToStep(stepIndex: number) {
    setFocusStep(stepIndex);
    const target = document.querySelector<HTMLElement>(`.path-card[data-step="${stepIndex}"]`);
    target?.scrollIntoView({ behavior: "smooth", block: "center", inline: "center" });
  }

  return (
    <main className="tracefork-shell">
      <section className="canvas-panel" aria-label="TraceFork split path canvas">
        <header className="canvas-topbar">
          <div className="brand">
            <h1>{t.title}</h1>
            <p>{t.subtitle}</p>
          </div>
          <nav className="topbar-actions" aria-label="TraceFork links">
            <a className="experiment-link" href="?experiment=gold">
              Gold
            </a>
            <a className="experiment-link" href="?experiment=pilot">
              Pilot
            </a>
            <button className="guide-toggle" type="button" aria-label={t.guide} aria-expanded={guideOpen} onClick={() => setGuideOpen((open) => !open)}>
              {t.guide}
            </button>
            <button className="language-toggle" type="button" onClick={() => setLanguage((current) => (current === "zh" ? "en" : "zh"))}>
              {t.language}
            </button>
          </nav>
        </header>
        {guideOpen ? (
          <div className="guide-popover" role="dialog" aria-modal="false" aria-label={t.guideTitle}>
            <div className="guide-popover-heading">
              <strong>{t.guideTitle}</strong>
              <button type="button" onClick={() => setGuideOpen(false)}>
                {t.guideClose}
              </button>
            </div>
            <dl>
              <div>
                <dt>{t.guidePercent}</dt>
                <dd>{t.guidePercentBody}</dd>
              </div>
              <div>
                <dt>{t.guideGeometry}</dt>
                <dd>{t.guideGeometryBody}</dd>
              </div>
              <div>
                <dt>{t.guideUse}</dt>
                <dd>{t.guideUseBody}</dd>
              </div>
            </dl>
          </div>
        ) : null}

        <section className="compare-head" aria-label={t.task}>
          <p className="task-question">
            <span>{t.task}</span>
            {taskQuestion(selectedTask, 220)}
          </p>
          <div className="run-picker">
            <label className="run-select run-a">
              <span>A</span>
              <select aria-label={t.runA} value={traceA.traceId} onChange={(event) => setTraceAId(event.currentTarget.value)}>
                {selectedTask.traces.map((trace) => (
                  <option key={trace.traceId} value={trace.traceId}>
                    {traceLabel(trace)}
                  </option>
                ))}
              </select>
            </label>
            <span className="run-vs">{t.vs}</span>
            <label className="run-select run-b">
              <span>B</span>
              <select aria-label={t.runB} value={traceB.traceId} onChange={(event) => setTraceBId(event.currentTarget.value)}>
                {selectedTask.traces.map((trace) => (
                  <option disabled={trace.traceId === traceA.traceId} key={trace.traceId} value={trace.traceId}>
                    {traceLabel(trace)}
                  </option>
                ))}
              </select>
            </label>
            {!hasGenerated ? (
              <button className="primary-button compare" type="button" disabled={selectedTask.traces.length < 2} onClick={() => setHasGenerated(true)}>
                {t.generate}
              </button>
            ) : null}
          </div>
        </section>

        {hasGenerated ? (
          <section className="compare-summary" aria-label={t.whyDiffer}>
            <table className="run-table">
              <thead>
                <tr>
                  <th scope="col" />
                  <th scope="col" className="col-a">
                    <i aria-hidden="true" />A <small>{runRole(traceA)}</small>
                  </th>
                  <th scope="col" className="col-b">
                    <i aria-hidden="true" />B <small>{runRole(traceB)}</small>
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">{t.outcome}</th>
                  <td className={`outcome-${summaryA.outcome ?? "unknown"}`}>{outcomeLabel(summaryA.outcome, language)}</td>
                  <td className={`outcome-${summaryB.outcome ?? "unknown"}`}>{outcomeLabel(summaryB.outcome, language)}</td>
                </tr>
                <tr>
                  <th scope="row">{t.stepsLabel}</th>
                  <td className="num">{summaryA.steps}</td>
                  <td className="num">{summaryB.steps}</td>
                </tr>
                <tr>
                  <th scope="row">{t.actionMix}</th>
                  <td>
                    <MixList mix={summaryA.mix} />
                  </td>
                  <td>
                    <MixList mix={summaryB.mix} />
                  </td>
                </tr>
                <tr>
                  <th scope="row">{t.lastStep}</th>
                  <td className="last-step">{summaryA.last}</td>
                  <td className="last-step">{summaryB.last}</td>
                </tr>
              </tbody>
            </table>
            <dl className="alignment-facts">
              <div>
                <dt>{t.firstFork}</dt>
                <dd>{stepRef(alignment.firstFork, language, t.noFork)}</dd>
              </div>
              <div>
                <dt>{t.rejoinAt}</dt>
                <dd>{alignment.rejoin !== null ? stepRef(alignment.rejoin, language, t.noRejoin) : alignment.firstFork === null ? "—" : t.noRejoin}</dd>
              </div>
              <div>
                <dt>{t.matchedSteps}</dt>
                <dd>
                  <span className="num">{alignment.matched}</span>
                  <span className="of"> / {alignment.total}</span>
                </dd>
              </div>
              <div>
                <dt>{t.peak}</dt>
                <dd>
                  <span className="num">{compactPercent(alignment.peakScore)}</span>
                  {alignment.peakStep !== null ? <span className="of"> · {stepRef(alignment.peakStep, language, "")}</span> : null}
                </dd>
              </div>
              {alignment.reasons.length ? (
                <div className="reasons">
                  <dt>{t.whyDiffer}</dt>
                  <dd>
                    {alignment.reasons.slice(0, 4).map((reason) => (
                      <span key={reason.key}>
                        {(reasonLabels[reason.key] ?? reasonLabels.other)[language]} <b>{reason.count}</b>
                      </span>
                    ))}
                  </dd>
                </div>
              ) : null}
            </dl>
            <DivergenceStrip
              comparisons={analysis.comparisons}
              focusStep={focusStep}
              language={language}
              onSelect={jumpToStep}
            />
          </section>
        ) : null}

        <div className="path-board" style={{ minHeight: layout ? undefined : 520 }}>
          {!layout ? (
            <div className="canvas-empty-state">
              <strong>{t.emptyTitle}</strong>
              <span>{t.emptyBody}</span>
            </div>
          ) : (
            <SplitPathCanvas
              comparisonByStep={comparisonByStep}
              focusStep={focusStep}
              language={language}
              layout={layout}
              traceA={traceA}
              traceB={traceB}
            />
          )}
        </div>
      </section>

      <aside className="side-panel" aria-label="Trajectory controls">
        <nav className="side-tabs" aria-label="Trajectory control tabs">
          {([
            ["library", t.tabLibrary],
            ["paste", t.tabPaste],
            ["cases", t.tabCases],
          ] as const).map(([tab, label]) => (
            <button
              aria-pressed={activeSideTab === tab}
              className={activeSideTab === tab ? "side-tab active" : "side-tab"}
              key={tab}
              type="button"
              onClick={() => setActiveSideTab(tab)}
            >
              {label}
            </button>
          ))}
        </nav>

        {activeSideTab === "paste" ? (
          <section className="tool-section">
            <h2 className="section-title">{t.pasteTitle}</h2>
            <label className="field">
              <span>{t.pasteLabel}</span>
              <textarea value={rawText} onChange={(event) => setRawText(event.currentTarget.value)} placeholder={t.pastePlaceholder} />
            </label>
            <div className="field frame-upload">
              <span>{t.attachFrames}</span>
              <div className="file-picker">
                <label className="file-picker-button">
                  {t.chooseFrames}
                  <input
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    multiple
                    type="file"
                    onChange={(event) => {
                      void handleAttachFrames(event.currentTarget.files);
                      event.currentTarget.value = "";
                    }}
                  />
                </label>
                <span>{attachedFrameCount ? `${attachedFrameCount} ${t.framesSelected}` : t.noFrames}</span>
              </div>
              <small>{t.attachFramesHint}</small>
            </div>
            <div className="field-grid">
              <label className="field">
                <span>{t.provider}</span>
                <select value={provider} onChange={(event) => setProvider(event.currentTarget.value as LlmProvider | "local")}>
                  {providerOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>{t.modelName}</span>
                <input value={modelName} onChange={(event) => setModelName(event.currentTarget.value)} />
              </label>
            </div>
            <label className="field">
              <span>{t.apiKey}</span>
              <input
                autoComplete="off"
                disabled={provider === "local"}
                placeholder={t.apiKeyPlaceholder}
                type="password"
                value={apiKey}
                onChange={(event) => setApiKey(event.currentTarget.value)}
              />
            </label>
            <button className="primary-button" type="button" onClick={() => void handleParsePaste()}>
              {provider === "local" ? t.parseNoKey : t.parse}
            </button>
            <p className="boundary-note">{t.boundary}</p>
          </section>
        ) : null}

        {activeSideTab === "library" ? (
          <section className="tool-section library-section">
            <form
              className="search-row"
              role="search"
              onSubmit={(event) => {
                event.preventDefault();
                void handleSearch();
              }}
            >
              <input aria-label={t.search} value={query} onChange={(event) => setQuery(event.currentTarget.value)} placeholder={t.searchPlaceholder} />
              <button type="submit">{language === "zh" ? "搜索" : "Search"}</button>
            </form>
            <details className="diagnose-panel" open>
              <summary>
                <span>{t.filterTitle}</span>
                <small>AgentDiagnose</small>
              </summary>
              <div className="diagnose-body">
                <div className="diagnose-grid">
                  <label className="field">
                    <span>{t.diagnoseDimension}</span>
                    <select value={diagnoseDimension} onChange={(event) => setDiagnoseDimension(event.currentTarget.value as AgentDiagnoseDimension)}>
                      {diagnoseDimensions.map((dimension) => (
                        <option key={dimension.value} value={dimension.value}>
                          {dimension.labels[language]}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="field">
                    <span>{t.diagnoseMinScore}</span>
                    <select value={diagnoseMinScore} onChange={(event) => setDiagnoseMinScore(event.currentTarget.value)}>
                      <option value="2">2+</option>
                      <option value="3">3+</option>
                      <option value="3.5">3.5+</option>
                    </select>
                  </label>
                </div>
                <label className="field">
                  <span>{t.diagnosePattern}</span>
                  <input value={diagnosePattern} onChange={(event) => setDiagnosePattern(event.currentTarget.value)} placeholder={t.diagnosePatternPlaceholder} />
                </label>
                {actionChips.length ? (
                  <div className="term-list" aria-label={t.frequentTerms}>
                    <span className="term-list-title">{t.frequentTerms}</span>
                    <div>
                      {actionChips.map((chip) => (
                        <button
                          aria-pressed={chip.active}
                          className={chip.active ? "term active" : "term"}
                          key={chip.term}
                          type="button"
                          onClick={() => handleActionTermSelect(chip.term)}
                        >
                          {chip.term}
                          <small>{chip.count}</small>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}
                <button className="secondary-button diagnose-apply" type="button" onClick={handleDiagnoseSearch}>
                  {t.diagnoseApply}
                </button>
              </div>
            </details>
            <div className="library-count-strip">
              <strong>{searchResults.length}</strong>
              <span>
                {language === "zh"
                  ? `个任务 · 显示 ${Math.min(searchResults.length, visibleSearchResultLimit)}`
                  : `tasks · showing ${Math.min(searchResults.length, visibleSearchResultLimit)}`}
              </span>
            </div>
            <div className="task-results" aria-live="polite">
              {searchResults.slice(0, visibleSearchResultLimit).map((task) => (
                <button
                  aria-current={task.taskId === selectedTask.taskId ? "true" : undefined}
                  className={task.taskId === selectedTask.taskId ? "task-result active" : "task-result"}
                  key={task.taskId}
                  type="button"
                  title={task.taskId}
                  onClick={() => void chooseTask(task)}
                >
                  <strong>{taskQuestion(task, 155)}</strong>
                  <small>{compactMeta([taskSourceLabel(task), taskRunSummary(task, language)])}</small>
                </button>
              ))}
            </div>
            {searchResults.length > visibleSearchResultLimit ? (
              <p className="result-count-note">
                {language === "zh"
                  ? `显示前 ${visibleSearchResultLimit} / ${searchResults.length} 个结果，继续输入关键词可缩小范围。`
                  : `Showing first ${visibleSearchResultLimit} / ${searchResults.length} results. Keep typing to narrow.`}
              </p>
            ) : null}
          </section>
        ) : null}

        {activeSideTab === "cases" ? (
          <section className="tool-section cases-section">
            <div className="section-title-row">
              <h2 className="section-title">{t.researchCases}</h2>
              <small>{t.researchCasesHint}</small>
            </div>
            {researchCases.length ? (
              <div className="research-case-grid" aria-label={t.researchCases}>
                {researchCases.map((caseRow) => (
                  <button
                    className={
                      caseRow.taskId === selectedTask.taskId && caseRow.runAId === traceA.traceId && caseRow.runBId === traceB.traceId
                        ? "research-case active"
                        : "research-case"
                    }
                    key={`${caseRow.kind}-${caseRow.taskId}-${caseRow.runAId}-${caseRow.runBId}`}
                    title={researchCaseTitle(caseRow)}
                    type="button"
                    onClick={() => void chooseResearchCase(caseRow)}
                  >
                    <span className="case-kind">{caseRow.label}</span>
                    <strong className="case-metric">{researchCaseMetric(caseRow, language)}</strong>
                    <span className="case-title">{shortText(caseRow.title, 96)}</span>
                    <em>{shortText(researchCaseInterpretation(caseRow, language), 140)}</em>
                    <small>
                      {caseRow.runALabel} vs {caseRow.runBLabel}
                    </small>
                  </button>
                ))}
              </div>
            ) : (
              <p className="status-line">{t.staticFailed}</p>
            )}
          </section>
        ) : null}
      </aside>
    </main>
  );
}

function MixList({ mix }: { mix: Array<[string, number]> }) {
  if (!mix.length) return <span className="muted">—</span>;
  return (
    <span className="mix-list">
      {mix.slice(0, 4).map(([action, count]) => (
        <span key={action}>
          {action} <b>{count}</b>
        </span>
      ))}
    </span>
  );
}

function DivergenceStrip({
  comparisons,
  focusStep,
  language,
  onSelect,
}: {
  comparisons: StepComparison[];
  focusStep: number | null;
  language: Language;
  onSelect: (stepIndex: number) => void;
}) {
  const t = copy[language];
  const labelEvery = comparisons.length > 24 ? 5 : comparisons.length > 12 ? 2 : 1;
  return (
    <div className="step-strip">
      <div className="step-strip-head">
        <span>{t.stepStrip}</span>
        <small>{t.stepStripHint}</small>
      </div>
      <div className="step-strip-bars" role="list">
        {comparisons.map((comparison, index) => {
          const missing = !comparison.textStep || !comparison.visionStep;
          const actionA = comparison.textStep?.actionType ?? "—";
          const actionB = comparison.visionStep?.actionType ?? "—";
          const showLabel = index === 0 || (index + 1) % labelEvery === 0 || index === comparisons.length - 1;
          return (
            <button
              aria-label={`${comparison.stepIndex}: ${eventLabel(comparison.event, language)} ${compactPercent(comparison.divergenceScore)}`}
              className={`step-bar event-${comparison.event} ${missing ? "is-missing" : ""} ${focusStep === comparison.stepIndex ? "is-focus" : ""}`}
              key={comparison.stepIndex}
              role="listitem"
              title={`${comparison.stepIndex} · ${eventLabel(comparison.event, language)} · ${compactPercent(comparison.divergenceScore)} · A ${actionA} / B ${actionB}`}
              type="button"
              onClick={() => onSelect(comparison.stepIndex)}
            >
              {comparisons.length <= 16 ? <b>{Math.round(comparison.divergenceScore * 100)}</b> : null}
              <i style={{ height: `${Math.max(3, Math.round(comparison.divergenceScore * 44))}px` }} />
              <span>{showLabel ? comparison.stepIndex : ""}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function edgePath(edge: NonNullable<ReturnType<typeof buildSplitPathLayout>>["edges"][number]): string {
  const dy = edge.toY - edge.fromY;
  const bend = Math.max(18, dy * 0.5);
  return `M ${edge.fromX} ${edge.fromY} C ${edge.fromX} ${edge.fromY + bend}, ${edge.toX} ${edge.toY - bend}, ${edge.toX} ${edge.toY}`;
}

function SplitPathCanvas({
  layout,
  language,
  comparisonByStep,
  focusStep,
  traceA,
  traceB,
}: {
  layout: NonNullable<ReturnType<typeof buildSplitPathLayout>>;
  language: Language;
  comparisonByStep: Map<number, StepComparison>;
  focusStep: number | null;
  traceA: GuiAgentTrace;
  traceB: GuiAgentTrace;
}) {
  const t = copy[language];
  const [preview, setPreview] = useState<{ node: CanvasNode; left: number; top: number; width: number } | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const board = stageRef.current?.parentElement;
    if (board && board.scrollWidth > board.clientWidth) {
      board.scrollLeft = (board.scrollWidth - board.clientWidth) / 2;
    }
  }, [layout.width]);

  function showPreview(node: CanvasNode, element: HTMLElement) {
    if (node.lane === "task") {
      setPreview(null);
      return;
    }
    const rect = element.getBoundingClientRect();
    const gap = 12;
    const ideal = Math.min(720, window.innerWidth - 24);
    const height = Math.min(560, window.innerHeight - 24);
    const spaceRight = window.innerWidth - rect.right - gap * 2;
    const spaceLeft = rect.left - gap * 2;
    const sides = node.lane === "b" ? (["left", "right"] as const) : (["right", "left"] as const);
    const side = sides.find((candidate) => (candidate === "right" ? spaceRight : spaceLeft) >= Math.min(ideal, 520));
    let left: number;
    let top: number;
    let width = ideal;
    if (side) {
      width = Math.min(ideal, side === "right" ? spaceRight : spaceLeft);
      left = side === "right" ? rect.right + gap : rect.left - width - gap;
      top = rect.top - 40;
    } else {
      left = (window.innerWidth - width) / 2;
      const below = window.innerHeight - rect.bottom - gap;
      top = below >= 280 || below >= rect.top ? rect.bottom + gap : rect.top - height - gap;
    }
    left = Math.max(gap, Math.min(window.innerWidth - width - gap, left));
    top = Math.max(gap, Math.min(window.innerHeight - height - gap, top));
    setPreview({ node, left, top, width });
  }

  return (
    <div className="split-path-stage" ref={stageRef} style={{ width: layout.width, height: layout.height }}>
      <div className="arrow-legend" aria-label={t.arrowLegend}>
        <span className="legend-a">
          <i />A
        </span>
        <span className="legend-b">
          <i />B
        </span>
        <span>{t.legendSame}</span>
        <span>{t.legendMissing}</span>
      </div>
      <svg className="path-lines" viewBox={`0 0 ${layout.width} ${layout.height}`} aria-hidden="true">
        <defs>
          <marker id="arrow-a" markerHeight="6" markerWidth="6" orient="auto" refX="5" refY="3" viewBox="0 0 6 6">
            <path d="M0,0 L6,3 L0,6 z" />
          </marker>
          <marker id="arrow-b" markerHeight="6" markerWidth="6" orient="auto" refX="5" refY="3" viewBox="0 0 6 6">
            <path d="M0,0 L6,3 L0,6 z" />
          </marker>
        </defs>
        {layout.edges.map((edge) => (
          <path className={`path-line lane-${edge.lane} emphasis-${edge.emphasis}`} d={edgePath(edge)} key={edge.id} markerEnd={`url(#arrow-${edge.lane})`} />
        ))}
      </svg>
      {layout.markers.map((marker) => {
        const place = placeMarker(marker, layout.nodes);
        return (
          <div className={`event-marker ${marker.event}`} key={marker.id} style={{ left: place.x, top: place.y }} title={marker.label}>
            <span className="marker-score">{compactPercent(marker.score)}</span>
            {place.roomy ? <span className="marker-label">{marker.label}</span> : null}
          </div>
        );
      })}
      {layout.nodes.map((node) => (
        <PathCard
          comparison={comparisonByStep.get(node.stepIndex)}
          focused={focusStep === node.stepIndex && node.lane !== "task"}
          key={node.id}
          language={language}
          node={node}
          onHidePreview={() => setPreview(null)}
          onShowPreview={showPreview}
        />
      ))}
      {preview ? (
        <FloatingNodePreview
          comparison={comparisonByStep.get(preview.node.stepIndex)}
          language={language}
          left={preview.left}
          node={preview.node}
          top={preview.top}
          width={preview.width}
          traceA={traceA}
          traceB={traceB}
        />
      ) : null}
    </div>
  );
}

function placeMarker(marker: NonNullable<ReturnType<typeof buildSplitPathLayout>>["markers"][number], nodes: CanvasNode[]): { x: number; y: number; roomy: boolean } {
  const step = Number(marker.id.replace("marker-", ""));
  const a = nodes.find((node) => node.lane === "a" && node.stepIndex === step);
  const b = nodes.find((node) => node.lane === "b" && node.stepIndex === step);
  if (!a || !b) return { x: marker.x, y: marker.y, roomy: false };
  const [left, right] = a.x <= b.x ? [a, b] : [b, a];
  const gap = right.x - (left.x + left.width);
  const centerY = (a.y + a.height / 2 + b.y + b.height / 2) / 2;
  if (gap >= 48) {
    return { x: left.x + left.width + gap / 2, y: centerY, roomy: gap >= 200 };
  }
  const bottom = Math.max(a.y + a.height, b.y + b.height);
  return { x: (left.x + left.width + right.x) / 2, y: bottom + 16, roomy: false };
}

function PathCard({
  node,
  comparison,
  focused,
  language,
  onHidePreview,
  onShowPreview,
}: {
  node: CanvasNode;
  comparison: StepComparison | undefined;
  focused: boolean;
  language: Language;
  onHidePreview: () => void;
  onShowPreview: (node: CanvasNode, element: HTMLElement) => void;
}) {
  const t = copy[language];
  const isTask = node.lane === "task";
  const step = node.lane === "b" ? comparison?.visionStep : comparison?.textStep ?? comparison?.visionStep;
  const isMissing = !isTask && (node.lane === "a" ? !comparison?.textStep : node.lane === "b" ? !comparison?.visionStep : false);
  const isFailure = /failure|early stop|unable to|same action|agent failure/i.test(
    [node.title, node.actionLabel, node.detailTitle, node.agentNote, node.agentNoteB].filter(Boolean).join(" "),
  );
  const laneTag = node.lane === "shared" ? "A·B" : node.lane.toUpperCase();
  const target = step ? shortText(step.target.label, 60) : "";
  return (
    <article
      className={`path-card lane-${node.lane} event-${node.event} ${isMissing ? "is-missing" : ""} ${isFailure ? "is-failure" : ""} ${
        focused ? "is-focus" : ""
      }`}
      data-step={isTask ? undefined : node.stepIndex}
      style={{
        left: node.x,
        top: node.y,
        width: node.width,
        height: node.height,
      }}
      tabIndex={0}
      aria-label={`${node.actionLabel}. ${node.detailTitle}`}
      onBlur={onHidePreview}
      onFocus={(event) => onShowPreview(node, event.currentTarget)}
      onMouseEnter={(event) => onShowPreview(node, event.currentTarget)}
      onMouseLeave={onHidePreview}
    >
      {isTask ? (
        <>
          <span className="card-kicker">{eventLabel("task", language)}</span>
          <h3 className="task-title">{shortText(node.body || node.title, 150)}</h3>
        </>
      ) : (
        <>
          <span className="card-kicker">
            <b>{laneTag}</b>
            <span>{node.stepIndex}</span>
            {isFailure ? <em>{language === "zh" ? "停止" : "stop"}</em> : null}
          </span>
          {isMissing ? (
            <h3 className="card-missing">{t.noMatch}</h3>
          ) : (
            <h3>
              <span className="card-op">{step?.actionType ?? node.actionLabel.replace(/^\d+\.\s*/, "")}</span>
              {target && target !== "No observable summary" ? <span className="card-target"> {target}</span> : null}
            </h3>
          )}
        </>
      )}
    </article>
  );
}

function StepColumn({
  lane,
  label,
  step,
  image,
  imageAlt,
  note,
  diffs,
  language,
}: {
  lane: "a" | "b";
  label: string;
  step: GuiAgentTraceStep | null | undefined;
  image?: string;
  imageAlt?: string;
  note?: string;
  diffs: Array<"action" | "target" | "state">;
  language: Language;
}) {
  const t = copy[language];
  return (
    <div className={`step-column lane-${lane}`}>
      <div className="step-column-head">
        <i aria-hidden="true" />
        <b>{lane.toUpperCase()}</b>
        <span>{label}</span>
      </div>
      {image ? (
        <a className="popover-frame" href={image} target="_blank" rel="noreferrer">
          <img src={image} alt={imageAlt ?? `Run ${lane.toUpperCase()} frame`} decoding="async" loading="eager" />
        </a>
      ) : null}
      {step ? (
        <dl>
          <div className={diffs.includes("action") || diffs.includes("target") ? "is-diff" : ""}>
            <dt>{t.action}</dt>
            <dd>{stepAction(step, 80)}</dd>
          </div>
          {step.url ? (
            <div>
              <dt>{t.url}</dt>
              <dd className="mono">{step.url.replace(/^https?:\/\/[^/]+/i, "") || "/"}</dd>
            </div>
          ) : null}
          {step.stateAfter ? (
            <div className={diffs.includes("state") ? "is-diff" : ""}>
              <dt>{t.observation}</dt>
              <dd>{shortText(step.observationSummary || step.stateAfter, 140)}</dd>
            </div>
          ) : null}
          {note ? (
            <div>
              <dt>{t.agentOutput}</dt>
              <dd>{note}</dd>
            </div>
          ) : null}
        </dl>
      ) : (
        <p className="step-column-missing">{t.noMatch}</p>
      )}
    </div>
  );
}

function FloatingNodePreview({
  node,
  comparison,
  language,
  left,
  top,
  width,
  traceA,
  traceB,
}: {
  node: CanvasNode;
  comparison: StepComparison | undefined;
  language: Language;
  left: number;
  top: number;
  width: number;
  traceA: GuiAgentTrace;
  traceB: GuiAgentTrace;
}) {
  const t = copy[language];
  const diffs = differenceKeys(comparison);
  const stepA = comparison?.textStep;
  const stepB = comparison?.visionStep;
  const imageA = displayableImageRef(visualOf(stepA) ?? node.imageA);
  const imageB = displayableImageRef(visualOf(stepB) ?? node.imageB);
  return (
    <div className="node-popover floating-preview" role="tooltip" style={{ left, top, width }}>
      <div className="node-popover-header">
        <strong>
          {language === "zh" ? `第 ${node.stepIndex} 步` : `Step ${node.stepIndex}`}
          <span className={`event-tag event-${node.event}`}>{eventLabel(node.event, language)}</span>
        </strong>
        <span className="num">{compactPercent(node.score)}</span>
      </div>
      {diffs.length ? (
        <p className="diff-line">
          {diffs.map((key) => (key === "action" ? t.action : key === "target" ? (language === "zh" ? "目标" : "Target") : language === "zh" ? "状态" : "State")).join(" · ")}{" "}
          {t.differs}
        </p>
      ) : null}
      <div className="step-columns">
        <StepColumn
          diffs={diffs}
          image={imageA}
          imageAlt={node.imageAltA}
          label={traceA.modelId}
          lane="a"
          language={language}
          note={stepA ? shortText(stepA.agentOutputExcerpt ?? stepA.structuredRationale, 180) : undefined}
          step={stepA}
        />
        <StepColumn
          diffs={diffs}
          image={imageB}
          imageAlt={node.imageAltB}
          label={traceB.modelId}
          lane="b"
          language={language}
          note={stepB ? shortText(stepB.agentOutputExcerpt ?? stepB.structuredRationale, 180) : undefined}
          step={stepB}
        />
      </div>
    </div>
  );
}

function visualOf(step: GuiAgentTraceStep | null | undefined): string | undefined {
  return step?.thumbnailRef ?? step?.screenshotRef;
}

function filterTasks(tasks: GuiAgentTask[], query: string): GuiAgentTask[] {
  const comparableTasks = tasks.filter(isComparableTask);
  if (!query) return comparableTasks;
  return comparableTasks.filter((task) => {
    const haystack = [
      task.taskId,
      task.taskNumericId ?? "",
      task.title,
      task.domain,
      task.instruction,
      task.startUrl,
      task.benchmark ?? "",
      task.site ?? "",
      task.sourceCollection ?? "",
      task.sourcePath ?? "",
      ...(task.sourceFiles ?? []),
      task.riskTags.join(" "),
      ...task.traces.map(
        (trace) =>
          `${trace.traceId} ${trace.taskId} ${trace.modelId} ${trace.sourceLabel ?? ""} ${trace.site ?? ""} ${trace.outcome ?? ""}`,
      ),
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(query);
  });
}

export default App;
