/**
 * Builds public/trajectory-library/insights.json: a few corpus-level findings
 * from running analyzeGuiAgentTraces over every comparable task, each backed
 * by counts and one example pair that opens in the compare view.
 *
 * Usage: npx tsx scripts/build-static-insights.ts [--library=public/trajectory-library]
 */
import fs from "node:fs/promises";
import path from "node:path";
import { analyzeGuiAgentTraces } from "../src/projectLogic.js";
import type { GuiAgentTask, GuiAgentTrace, GuiTraceStepComparison } from "../src/projectTypes.js";

type Bi = { zh: string; en: string };
type Bar = { label: Bi; value: number; text: string; lane?: "a" | "b" };
type Example = { taskId: string; staticPath: string; title: string; runAId: string; runBId: string; note: Bi };
type Insight = { id: string; title: Bi; body: Bi; bars: Bar[]; source: Bi; example?: Example };

const libArg = process.argv.find((arg) => arg.startsWith("--library="));
const lib = libArg ? libArg.slice("--library=".length) : "public/trajectory-library";

const isHuman = (t: GuiAgentTrace) => t.actorType === "human" || t.agentKind === "human";
const pct = (n: number, d: number) => (d ? n / d : 0);
const fmt = (x: number) => (x > 0 && x < 0.01 ? "<1%" : `${Math.round(x * 100)}%`);
const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  if (!s.length) return 0;
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

type Row = {
  task: GuiAgentTask & { staticPath?: string };
  a: GuiAgentTrace;
  b: GuiAgentTrace;
  group: "vwa_model_human" | "wa_gpt35_gpt4" | "other";
  firstFork: number | null;
  rejoin: number | null;
  peak: GuiTraceStepComparison | null;
  peakMissing: boolean;
  peakTarget: boolean;
};

function longestRepeat(trace: GuiAgentTrace) {
  let best = 1;
  let run = 1;
  for (let i = 1; i < trace.steps.length; i += 1) {
    const p = trace.steps[i - 1];
    const c = trace.steps[i];
    const same = p.actionType === c.actionType && (p.target?.label ?? "") === (c.target?.label ?? "") && (p.inputText ?? "") === (c.inputText ?? "");
    run = same ? run + 1 : 1;
    best = Math.max(best, run);
  }
  return trace.steps.length ? best : 0;
}

const share = (traces: GuiAgentTrace[], action: string) => {
  let hit = 0;
  let all = 0;
  for (const t of traces) for (const s of t.steps) {
    all += 1;
    if (s.actionType === action) hit += 1;
  }
  return pct(hit, all);
};

const files = (await fs.readdir(path.join(lib, "tasks"))).filter((f) => f.endsWith(".json")).sort();
const rows: Row[] = [];
for (const file of files) {
  const task = JSON.parse(await fs.readFile(path.join(lib, "tasks", file), "utf8")) as GuiAgentTask;
  const traces = task.traces.filter((t) => t.steps.length > 0);
  if (traces.length < 2) continue;
  const sorted = [...traces].sort((x, y) => Number(isHuman(x)) - Number(isHuman(y)) || (x.modelId ?? "").localeCompare(y.modelId ?? ""));
  const [a, b] = sorted;
  const analysis = analyzeGuiAgentTraces(task, a, b);
  const peak = analysis.comparisons.reduce<GuiTraceStepComparison | null>((best, c) => (!best || c.divergenceScore > best.divergenceScore ? c : best), null);
  const group =
    task.benchmark === "visualwebarena" && !isHuman(a) && isHuman(b)
      ? "vwa_model_human"
      : task.benchmark === "webarena" && /gpt3\.5/.test(a.modelId ?? "") && /gpt4/.test(b.modelId ?? "")
        ? "wa_gpt35_gpt4"
        : "other";
  rows.push({
    task: { ...task, staticPath: `/trajectory-library/tasks/${file}` },
    a,
    b,
    group,
    firstFork: analysis.metrics?.firstDivergenceStep ?? null,
    rejoin: analysis.rejoinStep,
    peak,
    peakMissing: Boolean(peak && (!peak.textStep || !peak.visionStep)),
    peakTarget: peak?.divergenceType === "target_mismatch",
  });
}

const vwa = rows.filter((r) => r.group === "vwa_model_human");
const wa = rows.filter((r) => r.group === "wa_gpt35_gpt4");
const short = (r: Row, max = 10) => r.a.steps.length <= max && r.b.steps.length <= max && r.a.steps.length >= 3 && r.b.steps.length >= 3;
const used = new Set<string>();
const pickFirst = (list: Row[], score: (r: Row) => number) => [...list].filter((r) => !used.has(r.task.taskId)).sort((x, y) => score(y) - score(x) || x.task.taskId.localeCompare(y.task.taskId))[0];
const example = (r: Row | undefined, note: Bi): Example | undefined => {
  if (!r) return undefined;
  used.add(r.task.taskId);
  return {
    taskId: r.task.taskId,
    staticPath: r.task.staticPath ?? "",
    title: r.task.instruction || r.task.title || r.task.taskId,
    runAId: r.a.traceId,
    runBId: r.b.traceId,
    note,
  };
};

const insights: Insight[] = [];
const vwaLabel: Bi = { zh: "GPT-4V 对人（看图任务）", en: "GPT-4V vs human (visual tasks)" };
const waLabel: Bi = { zh: "GPT-3.5 对 GPT-4（文本任务）", en: "GPT-3.5 vs GPT-4 (text tasks)" };
const vwaSource: Bi = { zh: `VisualWebArena ${vwa.length} 对`, en: `${vwa.length} VisualWebArena pairs` };
const waSource: Bi = { zh: `WebArena ${wa.length} 对`, en: `${wa.length} WebArena pairs` };
const bothSource: Bi = { zh: `${vwa.length + wa.length} 对轨迹`, en: `${vwa.length + wa.length} run pairs` };

// 1. Splits start at step one.
{
  const vwaFirst = pct(vwa.filter((r) => r.firstFork === 1).length, vwa.length);
  const waFirst = pct(wa.filter((r) => r.firstFork === 1).length, wa.length);
  const waTwo = pct(wa.filter((r) => r.firstFork !== null && r.firstFork <= 2).length, wa.length);
  insights.push({
    id: "split_early",
    title: { zh: "大多在第 1 步就走岔", en: "Most pairs split at step 1" },
    body: {
      zh: `文本任务里，${fmt(waTwo)} 在前两步内就分开。差别从怎么理解任务开始，先看开头那一步。`,
      en: `In text tasks, ${fmt(waTwo)} split within the first two steps. The gap starts with how the task is read, so look at the opening step first.`,
    },
    bars: [
      { label: vwaLabel, value: vwaFirst, text: fmt(vwaFirst) },
      { label: waLabel, value: waFirst, text: fmt(waFirst) },
    ],
    source: bothSource,
    example: example(
      pickFirst(vwa.filter((r) => r.firstFork === 1 && short(r, 8)), (r) => (r.peak?.divergenceScore ?? 0) - Math.abs(r.a.steps.length - r.b.steps.length) * 0.05),
      { zh: "第 1 步就各走各的", en: "Different from the first step" },
    ),
  });
}

// 2. Rejoining tracks agreement on outcome.
{
  const bucket = (pred: (r: Row) => boolean) => {
    const list = wa.filter(pred);
    return { n: list.length, rate: pct(list.filter((r) => r.rejoin !== null).length, list.length) };
  };
  const bothOk = bucket((r) => r.a.outcome === "success" && r.b.outcome === "success");
  const bothBad = bucket((r) => r.a.outcome === "failed" && r.b.outcome === "failed");
  const mixed = bucket((r) => (r.a.outcome === "success") !== (r.b.outcome === "success") && r.a.outcome !== "unknown" && r.b.outcome !== "unknown");
  const gpt4Ok = pct(wa.filter((r) => r.b.outcome === "success").length, wa.length);
  const gpt35Ok = pct(wa.filter((r) => r.a.outcome === "success").length, wa.length);
  insights.push({
    id: "rejoin_outcome",
    title: { zh: "分开后没合回来，结果也就分了", en: "Pairs that never rejoin end differently" },
    body: {
      zh: `一个成功一个失败的对比，只有 ${fmt(mixed.rate)} 中途合回同一条路。这批任务成功本来就少：GPT-4 成功 ${fmt(gpt4Ok)}，GPT-3.5 只有 ${fmt(gpt35Ok)}。`,
      en: `When one run succeeds and the other fails, only ${fmt(mixed.rate)} rejoin the same path. Success is rare here: GPT-4 succeeds on ${fmt(gpt4Ok)} of tasks, GPT-3.5 on ${fmt(gpt35Ok)}.`,
    },
    bars: [
      { label: { zh: `两边都成功（${bothOk.n} 对）`, en: `Both succeed (${bothOk.n})` }, value: bothOk.rate, text: fmt(bothOk.rate) },
      { label: { zh: `两边都失败（${bothBad.n} 对）`, en: `Both fail (${bothBad.n})` }, value: bothBad.rate, text: fmt(bothBad.rate) },
      { label: { zh: `一成一败（${mixed.n} 对）`, en: `One succeeds (${mixed.n})` }, value: mixed.rate, text: fmt(mixed.rate) },
    ],
    source: { zh: `${waSource.zh}，合回来的比例`, en: `${waSource.en}, share that rejoin` },
    example: example(
      pickFirst(
        wa.filter((r) => r.b.outcome === "success" && r.a.outcome === "failed" && r.rejoin === null && short(r)),
        (r) => -(r.firstFork ?? 9) - r.a.steps.length * 0.01,
      ),
      { zh: "GPT-4 成功、GPT-3.5 失败，分开后没回来", en: "GPT-4 succeeds, GPT-3.5 fails, never rejoins" },
    ),
  });
}

// 3. Humans jump by URL; GPT-4V clicks.
{
  const humanNav = share(vwa.map((r) => r.b), "navigate");
  const modelNav = share(vwa.map((r) => r.a), "navigate");
  const modelClick = share(vwa.map((r) => r.a), "click");
  insights.push({
    id: "human_url",
    title: { zh: "人直接改网址，模型只会一路点", en: "Humans jump by URL, the model clicks" },
    body: {
      zh: `GPT-4V 的动作 ${fmt(modelClick)} 是点击。人跳过的中间页面，模型要一页页点过去，所以两条路长短不一。`,
      en: `${fmt(modelClick)} of GPT-4V actions are clicks. Pages a human skips, the model clicks through one by one, so the paths differ in length.`,
    },
    bars: [
      { label: { zh: "人：直接打开网址", en: "Human: open a URL" }, value: humanNav, text: fmt(humanNav), lane: "b" },
      { label: { zh: "GPT-4V：直接打开网址", en: "GPT-4V: open a URL" }, value: modelNav, text: fmt(modelNav), lane: "a" },
    ],
    source: { zh: `${vwaSource.zh}，所有动作里的占比`, en: `${vwaSource.en}, share of all actions` },
    example: example(
      pickFirst(
        vwa.filter((r) => short(r) && r.a.steps.every((s) => s.actionType !== "navigate")),
        (r) => r.b.steps.filter((s) => s.actionType === "navigate").length / r.b.steps.length,
      ),
      { zh: "人用网址跳，模型靠点击", en: "Human jumps by URL, model clicks" },
    ),
  });
}

// 4. The biggest gap is usually a missing step.
{
  const vwaMiss = pct(vwa.filter((r) => r.peakMissing).length, vwa.length);
  const waMiss = pct(wa.filter((r) => r.peakMissing).length, wa.length);
  const target = pct([...vwa, ...wa].filter((r) => r.peakTarget).length, vwa.length + wa.length);
  insights.push({
    id: "peak_missing",
    title: { zh: "差别最大的一步，多半是一边根本没有", en: "The biggest gap is usually a step one run never takes" },
    body: {
      zh: `点错元素只占 ${fmt(target)}。看对比时先找谁多走了、谁少走了，再看点了什么。`,
      en: `Clicking a different element accounts for only ${fmt(target)}. Look first at who took extra or fewer steps, then at what was clicked.`,
    },
    bars: [
      { label: vwaLabel, value: vwaMiss, text: fmt(vwaMiss) },
      { label: waLabel, value: waMiss, text: fmt(waMiss) },
    ],
    source: { zh: `${bothSource.zh}，差别最大那一步缺一边的比例`, en: `${bothSource.en}, peak step missing on one side` },
    example: example(
      pickFirst(wa.filter((r) => r.peakMissing && short(r, 8) && r.rejoin !== null), (r) => (r.peak?.divergenceScore ?? 0)),
      { zh: "一边多走了几步，后来又合回来", en: "One run takes extra steps, then rejoins" },
    ),
  });
}

// 5. Failed runs are longer and repeat themselves.
{
  const stat = (side: "a" | "b", outcome: "success" | "failed") => {
    const traces = wa.map((r) => r[side]).filter((t) => t.outcome === outcome);
    return { n: traces.length, steps: median(traces.map((t) => t.steps.length)), repeat: pct(traces.filter((t) => longestRepeat(t) >= 3).length, traces.length) };
  };
  const g4ok = stat("b", "success");
  const g4bad = stat("b", "failed");
  const g35ok = stat("a", "success");
  const g35bad = stat("a", "failed");
  insights.push({
    id: "fail_repeat",
    title: { zh: "失败的轨迹更长，也更常原地重复", en: "Failed runs are longer and repeat themselves" },
    body: {
      zh: `GPT-4 成功时中位 ${g4ok.steps} 步，失败时 ${g4bad.steps} 步。下面是同一个动作连做 3 次以上的比例，常见于反复点同一个按钮或重复输入。`,
      en: `GPT-4 takes a median of ${g4ok.steps} steps when it succeeds and ${g4bad.steps} when it fails. Below: share of runs that repeat the same action 3+ times in a row, usually the same button or the same input.`,
    },
    bars: [
      { label: { zh: "GPT-4 成功", en: "GPT-4 success" }, value: g4ok.repeat, text: fmt(g4ok.repeat), lane: "b" },
      { label: { zh: "GPT-4 失败", en: "GPT-4 failed" }, value: g4bad.repeat, text: fmt(g4bad.repeat), lane: "b" },
      { label: { zh: "GPT-3.5 成功", en: "GPT-3.5 success" }, value: g35ok.repeat, text: fmt(g35ok.repeat), lane: "a" },
      { label: { zh: "GPT-3.5 失败", en: "GPT-3.5 failed" }, value: g35bad.repeat, text: fmt(g35bad.repeat), lane: "a" },
    ],
    source: waSource,
    example: example(
      pickFirst(
        wa.filter((r) => r.a.outcome === "failed" && r.b.outcome === "success" && longestRepeat(r.a) >= 3 && r.a.steps.length <= 14 && r.b.steps.length <= 10),
        (r) => longestRepeat(r.a) - r.a.steps.length * 0.05,
      ),
      { zh: "GPT-3.5 在同一处反复点，GPT-4 做完了", en: "GPT-3.5 repeats itself, GPT-4 finishes" },
    ),
  });
}

// 6. GPT-4 types more and takes fewer steps.
{
  const g4type = share(wa.map((r) => r.b), "type");
  const g35type = share(wa.map((r) => r.a), "type");
  const g4steps = median(wa.map((r) => r.b.steps.length));
  const g35steps = median(wa.map((r) => r.a.steps.length));
  const longer = pct(wa.filter((r) => r.a.steps.length > r.b.steps.length).length, wa.length);
  insights.push({
    id: "gpt4_types",
    title: { zh: "GPT-4 更常直接输入，路更短", en: "GPT-4 types more and takes shorter paths" },
    body: {
      zh: `GPT-4 中位 ${g4steps} 步，GPT-3.5 ${g35steps} 步；${fmt(longer)} 的任务里 GPT-3.5 走得更长。GPT-4 更常直接搜索或填表，GPT-3.5 更多是一层层点进去。`,
      en: `GPT-4 takes a median of ${g4steps} steps, GPT-3.5 ${g35steps}; GPT-3.5 takes the longer path in ${fmt(longer)} of tasks. GPT-4 searches or fills forms directly more often, GPT-3.5 clicks down level by level.`,
    },
    bars: [
      { label: { zh: "GPT-4：输入", en: "GPT-4: type" }, value: g4type, text: fmt(g4type), lane: "b" },
      { label: { zh: "GPT-3.5：输入", en: "GPT-3.5: type" }, value: g35type, text: fmt(g35type), lane: "a" },
    ],
    source: { zh: `${waSource.zh}，所有动作里的占比`, en: `${waSource.en}, share of all actions` },
    example: example(
      pickFirst(
        wa.filter(
          (r) =>
            r.b.steps.some((s) => s.actionType === "type") &&
            r.a.steps.every((s) => s.actionType !== "type") &&
            r.a.steps.length > r.b.steps.length &&
            short(r, 10),
        ),
        (r) => (r.b.outcome === "success" ? 1 : 0) + (r.a.steps.length - r.b.steps.length) * 0.05,
      ),
      { zh: "GPT-4 直接搜索，GPT-3.5 一层层点", en: "GPT-4 searches, GPT-3.5 clicks through" },
    ),
  });
}

const output = {
  schemaVersion: "tracefork.insights.v1",
  generatedAt: new Date().toISOString(),
  pairs: { visualwebarena: vwa.length, webarena: wa.length, other: rows.length - vwa.length - wa.length },
  method: {
    zh: "每个任务取一对轨迹（模型在前，人或另一个模型在后），用页面同一套逐步对齐算出分岔、合回和差别最大的一步。看图任务没有成败标签。",
    en: "One run pair per task (model first, human or other model second), aligned with the same step-by-step method as the compare view. Visual tasks have no success labels.",
  },
  insights,
};
await fs.writeFile(path.join(lib, "insights.json"), `${JSON.stringify(output, null, 2)}\n`);
console.log(`insights ${insights.length} from ${rows.length} pairs (vwa ${vwa.length}, webarena ${wa.length})`);
for (const i of insights) console.log(i.id, i.bars.map((b) => `${b.label.zh}=${b.text}`).join(" | "), "->", i.example?.taskId);
