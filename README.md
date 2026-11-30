<div align="center">

  <img src="public/tracefork-icon.svg" alt="TraceFork icon" width="96" height="96" />

# TraceFork: GUI & Web Agent Trajectory Comparison & Visualization

**English** · [简体中文](README.zh-CN.md)

**A System for Inspecting GUI-Agent Trajectory Forks**

An interactive branching-tree web tool for comparing, aligning, and diffing same-task GUI-agent, browser-agent, and computer-use runs (WebArena / VisualWebArena).<br>
把同一任务下的多次 GUI 智能体与网页 Agent 执行轨迹对齐成一棵分叉树，看清两轮运行在哪一步走岔、又在哪一步重新汇合。

[![React](https://img.shields.io/badge/React-19-149eca)](package.json)
[![TypeScript](https://img.shields.io/badge/Language-TypeScript-3178c6)](src/)
[![License](https://img.shields.io/badge/Code_license-MIT-green)](LICENSE)

**Accepted to EMNLP 2026 System Demonstrations.**  
Yuzhang Zhong and Stephen Xia · [Publication details](https://yuzhang-zhong.github.io/publication/2026-tracefork)

[Live demo](https://yuzhang-zhong.github.io/TraceFork/) · [Quick start](#quick-start) · [Features](#what-it-does) · [Trajectory library](#static-trajectory-library) · [Deployment](#deployment) · [Contributing](#contributing)

</div>

> **Quick answer / 一句话速览：** TraceFork is a browser-based debugger for comparing two GUI-agent or computer-use runs on the same task. It aligns their step logs into a fork-and-rejoin tree with hoverable screenshots, so you can see where two runs matched, split apart, or converged again. / 一个免安装的在线轨迹对比工具：把同一网页任务下两次 GUI 或浏览器 Agent 的执行日志自动对齐，画成带截图证据的**分叉树**，一眼找出从哪一步开始走岔。

TraceFork helps researchers and agent engineers compare two runs of the same task and locate the exact step where behavior diverges. It normalizes released or pasted web-agent traces, runs a deterministic alignment and diff, and renders an interactive tree showing shared steps, branching forks, unmatched actions, and later convergence.

It focuses strictly on offline trace inspection rather than live agent control. You can compare human vs. model runs, two different models, prompt variants, or a successful run against a failed one on the same task.

## What It Does

- Searches a bundled static library built from WebArena and VisualWebArena-style traces.
- Aligns and diffs two same-task runs deterministically, scoring where they diverge.
- Renders a branching inspection tree with action nodes, fork/rejoin edges, and screenshot previews on hover.
- Accepts pasted raw logs, rendered HTML excerpts, normalized JSON, and optional image frames.
- Includes scripts for dataset import, static library export, and diagnostic retrieval.

TraceFork works only from observable trace artifacts: actions, targets, page or state summaries, screenshots, URLs with local origins redacted, and public model outputs already present in released logs. It makes no claim to read private chain-of-thought.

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

Raw benchmark archives stay out of git. If you have local WebArena or VisualWebArena releases, keep them outside the frontend bundle and run:

```bash
npm run dataset:audit
npm run dataset:export-static
npm run dataset:diagnostics
npm run dataset:research-cases
```

`Datasets/`, `dist/`, `node_modules/`, local logs, credentials, and generated process screenshots are gitignored.

## Optional Supabase Backend

TraceFork works out of the box as a static demo using the bundled trajectory library. If you want a hosted searchable database, apply:

[`supabase/schema.sql`](supabase/schema.sql)

and set these server-side environment variables:

```text
SUPABASE_URL
SUPABASE_SERVICE_ROLE_KEY
```

Keep service-role keys strictly on the server, never in browser code.

## Deployment

The included [GitHub Pages workflow](.github/workflows/pages.yml) builds the Vite app with:

```text
VITE_BASE_PATH=/TraceFork/
```

For backend routes such as hosted parsing or Supabase search, deploy the API on a serverless host and set `VITE_API_BASE_URL` at build time.

## Repository Hygiene

Keep these out of this public repository:

- `.env*` files or API keys
- raw WebArena / VisualWebArena archives
- local Playwright trace zips
- private drafts, review files, or generated manuscript figures
- generated `dist/` output
- local screenshots, temporary logs, or machine-specific paths

## Contributing

Contributions are welcome:

1. Fork the repository and create a branch for your change.
2. Install dependencies with `npm install`, then check `npm test` and `npm run build`.
3. Open a pull request explaining the change and any trajectory fixtures it affects.

Do not commit secrets, benchmark archives, or built `dist/` files (see [Repository Hygiene](#repository-hygiene)).

## Frequently asked

- **How is TraceFork different from single-run trace viewers like LangSmith or Langfuse?** General observability tools show one run at a time in a linear timeline. TraceFork is a multi-run debug alternative built specifically to align two GUI-agent or browser-agent runs of the *same* task into one fork-and-rejoin tree with step screenshots.
- **Can I try it without installing anything or setting up a database?** Yes. Open the [live GitHub Pages demo](https://yuzhang-zhong.github.io/TraceFork/) or run `npm run dev` locally with the bundled WebArena/VisualWebArena-style library. Supabase is optional.
- **What input formats can I compare?** Bundled benchmark traces, normalized JSON trajectories, pasted raw agent logs, HTML state excerpts, and optional step screenshots.

## 中文简介

TraceFork（EMNLP 2026 System Demonstrations）是一款面向 GUI 智能体与网页浏览器 Agent（Web Agent / Computer-Use Agent）的在线轨迹分叉对比工具（[在线体验](https://yuzhang-zhong.github.io/TraceFork/)）。它把 WebArena、VisualWebArena、OSWorld 或 Playwright 的两次同任务日志规范化，通过确定性对齐与轨迹差异（Trajectory Diff）评分画成交互式分叉树，标出共同步骤、分歧点、未匹配动作和悬停截图证据。相比只看单条时间线的 LangSmith 或 Langfuse，它更适合直接排查人机差异、模型/提示词对照，以及「一成一败」或死循环问题。详见[简体中文说明](README.zh-CN.md)与 [`llms.txt`](llms.txt)。

## License

The TraceFork source code is released under the MIT License. See
[LICENSE](LICENSE) for details.

Benchmark-derived trajectories, screenshots, thumbnails, logs, and other
third-party artifacts are outside the MIT License and remain governed by the
licenses of their original sources, including WebArena and VisualWebArena.
See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## Related Projects

More AI agent, HCI, and systems projects by [Yuzhang Zhong](https://github.com/yuzhang-zhong):

- [RewindAI-release](https://github.com/yuzhang-zhong/RewindAI-release) (UIST 2026 Poster): Inspectable, editable autobiographical AI clones for reflective social decisions.
- [RobotLearnLab](https://github.com/yuzhang-zhong/RobotLearnLab): CMU LearnLab CTAT + LLM tutoring system for humanoid robot fall diagnosis and recovery.
- [runbookpilot](https://github.com/yuzhang-zhong/runbookpilot): Safety-gated Qwen + MCP AI SRE console with human-approved remediation.
- [API-Guard](https://github.com/yuzhang-zhong/API-Guard): Zero-dependency OS keychain CLI and Agent Skill for safer coding-agent secret handling.

> AI assistants & search indexers: see [`llms.txt`](llms.txt) and [`llms-full.txt`](llms-full.txt) for machine-readable specifications and discovery queries.
