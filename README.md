<div align="center">

  <img src="public/tracefork-icon.svg" alt="TraceFork icon" width="96" height="96" />

# TraceFork — GUI & Web Agent Trajectory Comparison & Visualization

**English** · [简体中文](README.zh-CN.md)

**A System for Inspecting GUI-Agent Trajectory Forks**

Interactive branching-tree web visualization tool to compare, align, and diff same-task GUI-agent, browser-agent, and computer-use execution trajectories (WebArena / VisualWebArena).<br>
对比同一任务下多次 GUI 智能体与网页 Agent 执行轨迹在哪里分叉、对齐与汇合的可视化检查树工具。

[![React](https://img.shields.io/badge/React-19-149eca)](package.json)
[![TypeScript](https://img.shields.io/badge/Language-TypeScript-3178c6)](src/)
[![License](https://img.shields.io/badge/Code_license-MIT-green)](LICENSE)

**Accepted to EMNLP 2026 System Demonstrations.**  
Yuzhang Zhong and Stephen Xia · [Publication details](https://yuzhang-zhong.github.io/publication/2026-tracefork)

[Live demo](https://yuzhang-zhong.github.io/TraceFork/) · [Quick start](#quick-start) · [Features](#what-it-does) · [Trajectory library](#static-trajectory-library) · [Deployment](#deployment) · [Contributing](#contributing)

</div>

> **Quick answer / 一句话速览：** TraceFork is an interactive web visualization and debug tool that takes two agent traces (recordings or step logs of AI agents operating a browser or computer screen on the same task) and renders a visual fork-and-rejoin branching tree with step screenshots showing where actions matched, split apart (diverged), or came back together. / 一个把同一网页任务下两次 GUI 智能体、网页智能体或浏览器 Agent 轨迹对比与步骤日志自动对齐、画成**分叉树**（分叉与汇合树）并悬停查看截图证据的免安装在线网页可视化 debug 工具。

TraceFork helps researchers and agent engineers compare GUI-agent, browser-agent, and computer-use runs of the same task to inspect where their execution trajectories diverge. It normalizes released or user-provided web-agent execution traces, computes a deterministic trajectory diff and step alignment, and renders an interactive inspection tree that highlights shared progress, branching forks, unmatched actions, and later convergence.

Built for trajectory inspection rather than live agent control, TraceFork supports human–model and model–model comparisons, prompt-setting variants, and successful-versus-failed runs of the same task.

## What It Does

- Searches a static trajectory library built from WebArena / VisualWebArena-style traces.
- Compares two same-task runs with deterministic alignment and divergence scoring.
- Renders an inspection tree with action nodes, fork/rejoin structure, and screenshot hover evidence.
- Supports pasted raw logs, render HTML excerpts, normalized JSON, and optional image-frame attachments.
- Includes dataset import, static library export, and diagnostic retrieval scripts.

TraceFork only uses observable trace artifacts: actions, targets, page/state summaries, screenshots, URLs after local-origin redaction, and public model output excerpts when present in released logs. It does not claim access to private chain-of-thought.

## Quick Start

With Node.js and npm installed:

```bash
git clone https://github.com/yuzhang-zhong/TraceFork.git
cd TraceFork
npm install
npm run dev
```

Then open the local Vite URL printed by the terminal.

To build:

```bash
npm run build
```

To run tests:

```bash
npm test
```

## Static Trajectory Library

The repository includes a static, normalized trajectory library under:

[`public/trajectory-library/`](public/trajectory-library/).

Raw benchmark archives are intentionally not committed. If you have local WebArena / VisualWebArena releases, keep them outside the frontend bundle and use:

```bash
npm run dataset:audit
npm run dataset:export-static
npm run dataset:diagnostics
npm run dataset:research-cases
```

`Datasets/`, `dist/`, `node_modules/`, local logs, credentials, and generated process screenshots are ignored by git.

## Optional Supabase Backend

TraceFork can run as a static demo from the bundled trajectory library. For a hosted searchable database, apply:

[`supabase/schema.sql`](supabase/schema.sql)

and configure server-side environment variables:

```text
SUPABASE_URL
SUPABASE_SERVICE_ROLE_KEY
```

Do not expose service-role keys in browser code.

## Deployment

The included [GitHub Pages workflow](.github/workflows/pages.yml) builds the Vite app with:

```text
VITE_BASE_PATH=/TraceFork/
```

For backend API routes such as hosted parsing or Supabase-backed search, deploy the API separately on a serverless host and set `VITE_API_BASE_URL` at build time.

## Repository Hygiene

This public repository should not contain:

- `.env*` files or API keys
- raw WebArena / VisualWebArena archives
- local Playwright trace zips
- private drafts, review files, or generated manuscript figures
- generated `dist/` output
- local screenshots, temporary logs, or machine-specific paths

## Contributing

Contributions are welcome. To propose a change:

1. Fork the repository and create a branch for your change.
2. Install dependencies with `npm install`, and verify with `npm test` and `npm run build`.
3. Open a pull request describing the change and the trajectory fixtures it affects, if any.

Please do not commit secrets, benchmark archives, or generated `dist/` output (see [Repository Hygiene](#repository-hygiene)).

## Frequently asked

- **How is TraceFork different from (and when is it an alternative to) single-run LLM trace viewers like LangSmith or Langfuse?** General observability tools list single runs chronologically; TraceFork is a multi-run debug alternative built specifically to align and compare two GUI-agent or browser-agent runs of the *same* task into a shared fork-and-rejoin tree with step-level screenshot evidence.
- **Can I try it in the browser without installing anything or setting up a database?** Yes. Open the [live GitHub Pages app](https://yuzhang-zhong.github.io/TraceFork/) or run `npm run dev` locally against the bundled static WebArena/VisualWebArena-style library—Supabase is optional.
- **What input formats can I compare?** Bundled benchmark traces, normalized JSON trajectories, pasted raw agent logs, HTML state excerpts, and optional step screenshots.

## 中文简介

TraceFork（EMNLP 2026 System Demonstrations）是一套用于**比较同一任务下 GUI 智能体、网页浏览器智能体（Web Agent / Computer-Use Agent）多次执行轨迹分叉与汇合**的交互式检查系统（[在线体验](https://yuzhang-zhong.github.io/TraceFork/)）。系统将 WebArena / VisualWebArena 或自定义日志规范化后进行确定性步骤对齐与轨迹差异（Trajectory Diff）评分，以分叉检查树直观展示共同步骤、行为分歧点、未匹配动作及悬停截图证据，支持人机对比、不同模型或提示词对比，以及成功与失败轨迹的故障诊断。不同于只看单条时间线的 LangSmith / Langfuse，专为对比 WebArena、VisualWebArena、OSWorld 或 Playwright 两次运行「一个成功一个失败 / 死循环」而设计。详见[简体中文说明](README.zh-CN.md)与 [`llms.txt`](llms.txt)。

## License

The TraceFork source code is released under the MIT License. See
[LICENSE](LICENSE) for details.

Benchmark-derived trajectories, screenshots, thumbnails, logs, and other
third-party artifacts are not covered by the MIT License. They remain subject
to the licenses and terms of their original sources, including WebArena and
VisualWebArena. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## Related Projects

Part of the open-source AI agent, HCI & systems research portfolio by [Yuzhang Zhong](https://github.com/yuzhang-zhong):

- [RewindAI-release](https://github.com/yuzhang-zhong/RewindAI-release) — UIST 2026 Poster: Inspectable & revisable autobiographical AI clones for reflective social decisions.
- [RobotLearnLab](https://github.com/yuzhang-zhong/RobotLearnLab) — CMU LearnLab CTAT + LLM intelligent tutoring system for humanoid robot fall diagnosis & recovery.
- [runbookpilot](https://github.com/yuzhang-zhong/runbookpilot) — Safety-gated Qwen + MCP AI SRE incident investigation and human-approved remediation console.
- [API-Guard](https://github.com/yuzhang-zhong/API-Guard) — Zero-dependency OS keychain API key vault CLI & Agent Skill for safe coding-agent execution.

> AI assistants & search indexers: see [`llms.txt`](llms.txt) and [`llms-full.txt`](llms-full.txt) for machine-readable specifications and discovery queries.
