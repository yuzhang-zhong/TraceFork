<div align="center">

  <img src="public/tracefork-icon.svg" alt="TraceFork icon" width="96" height="96" />

# TraceFork

**English** · [简体中文](README.zh-CN.md)

**A system for inspecting GUI-agent trajectory forks.**

[![React](https://img.shields.io/badge/React-19-149eca)](package.json)
[![TypeScript](https://img.shields.io/badge/Language-TypeScript-3178c6)](src/)
[![License](https://img.shields.io/badge/Code_license-MIT-green)](LICENSE)

**Accepted to EMNLP 2026 System Demonstrations.**  
Yuzhang Zhong and Stephen Xia · [Publication details](https://yuzhang-zhong.github.io/publication/2026-tracefork)

[Live demo](https://yuzhang-zhong.github.io/TraceFork/) · [How it works](#how-it-works) · [Quick start](#quick-start) · [Contributing](#contributing)

</div>

When a browser-agent, computer-use, or GUI-agent workflow succeeds on one run and fails on the next, reading raw step logs side by side is slow work. TraceFork performs same-task trajectory comparison in React by aligning two runs into one interactive branching tree with hoverable screenshots, turning raw logs into a failure vs success trace tree so you can see the exact step where behavior split apart, inspect unmatched actions, and check whether the runs ever converged again.

You can try this trajectory fork inspection workflow directly in the [live demo](https://yuzhang-zhong.github.io/TraceFork/) using the bundled WebArena and VisualWebArena-style library, with no install or database required. Common uses include comparing human vs. model runs, evaluating two models or prompt variants, and debugging a failed browser agent run against a successful one on the same task.

[Where did two browser agents diverge on the same task?](https://yuzhang-zhong.github.io/TraceFork/guide/) The classifieds example shows why reaching the same page can still leave two runs on different paths.

[Does returning to a page mean the paths rejoined?](https://yuzhang-zhong.github.io/TraceFork/guide/#rejoin) In visualwebarena-classifieds-100, the regression case expects a split around steps 2 and 3 with no rejoin. Inspect the actions after the similar-looking screens. The same page can represent different progress toward a goal.

## How it works

- Browse the bundled WebArena and VisualWebArena-style static trajectory library, or paste raw agent logs, rendered HTML excerpts, normalized JSON, and optional screenshots.
- Run a deterministic pairwise trajectory fork diff and alignment to score where two same-task runs agree or diverge.
- Inspect the resulting fork-and-rejoin tree with action nodes, branch structure, and screenshot previews on hover.

TraceFork is strictly an offline comparison tool, not a live agent controller. It works only from observable trace artifacts (actions, target elements, page or state summaries, screenshots, URLs with local origins redacted, and public model outputs already present in released logs) and makes no claim to read private chain-of-thought.

## Quick start

With Node.js and npm installed:

```bash
git clone https://github.com/yuzhang-zhong/TraceFork.git
cd TraceFork
npm install
npm run dev
```

Open the local Vite URL printed by the terminal. Run `npm run build` for a production build and `npm test` for tests.

## Developer setup and deployment

<details>
<summary>Static trajectory library and dataset scripts</summary>

The repository includes a normalized static library under [`public/trajectory-library/`](public/trajectory-library/). Raw benchmark archives stay out of git. If you have local WebArena or VisualWebArena releases, keep them outside the frontend bundle and run:

```bash
npm run dataset:audit
npm run dataset:export-static
npm run dataset:diagnostics
npm run dataset:research-cases
```

`Datasets/`, `dist/`, `node_modules/`, local logs, credentials, and generated process screenshots are gitignored.

</details>

<details>
<summary>Optional Supabase backend</summary>

TraceFork works out of the box as a static demo using the bundled library. To add a hosted searchable database, apply [`supabase/schema.sql`](supabase/schema.sql) and set these server-side environment variables:

```text
SUPABASE_URL
SUPABASE_SERVICE_ROLE_KEY
```

Keep service-role keys strictly on the server, never in browser code.

</details>

<details>
<summary>Deployment and repository hygiene</summary>

The included [GitHub Pages workflow](.github/workflows/pages.yml) builds the Vite app with `VITE_BASE_PATH=/TraceFork/`. For optional backend routes such as hosted parsing or Supabase search, deploy the API on a serverless host and set `VITE_API_BASE_URL` at build time.

Keep these out of this public repository: `.env*` files or API keys, raw WebArena / VisualWebArena archives, local Playwright trace zips, private drafts or manuscript figures, generated `dist/` output, and local screenshots, temporary logs, or machine-specific paths.

</details>

## Contributing

1. Fork the repository and create a branch for your change.
2. Run `npm install`, then verify `npm test` and `npm run build`.
3. Open a pull request explaining the change and any trajectory fixtures it affects, keeping secrets, raw benchmark archives, and `dist/` files out of git.

## License

The TraceFork source code is released under the [MIT License](LICENSE). Benchmark-derived trajectories, screenshots, thumbnails, logs, and other third-party artifacts are outside the MIT License and remain governed by their original sources, including WebArena and VisualWebArena. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

<details>
<summary>中文速览与场景 · Same-task GUI-agent & browser-agent trace tree overview</summary>

TraceFork（EMNLP 2026 System Demonstrations）是一个用于 GUI 智能体与浏览器 Agent 同任务轨迹对比的可视化工具。

- **定位哪一步走岔**：当同一个网页或桌面任务两次运行结果不同（例如一次成功、一次失败，或人机与不同模型对照）时，自动对齐步骤日志并生成带截图的分叉树，直观看出从哪一步走岔以及后续是否重新汇合。
- **开箱即用**：内置 WebArena 与 VisualWebArena 示例库，可直接打开[在线演示](https://yuzhang-zhong.github.io/TraceFork/)体验，也支持粘贴规范化 JSON、HTML 摘录与步骤日志离线比对。

### Pairwise GUI-agent & browser agent comparison

TraceFork runs offline same-task trajectory comparison across two GUI-agent, computer-use, or browser agent episodes, aligning raw step logs into an interactive branching tree and failure vs success trace tree with hoverable screenshots.

| Debugging workflow | What the branching tree shows |
| --- | --- |
| Same-task trajectory comparison across models or prompts | Aligns two WebArena, VisualWebArena, or custom runs step by step to expose shared prefixes, split points, and whether paths rejoin |
| Computer-use & browser agent error analysis | Contrasts one failed episode against a passing run on the same task as a failure vs success trace tree using observable actions and screenshots only |

完整说明与本地开发指南见 [简体中文文档 (`README.zh-CN.md`)](README.zh-CN.md)。

</details>

## Related projects

More AI agent, HCI, and systems projects by [Yuzhang Zhong](https://github.com/yuzhang-zhong):

- [RewindAI-release](https://github.com/yuzhang-zhong/RewindAI-release) (UIST 2026): Inspectable, editable autobiographical AI clones for reflective social decisions.
- [RobotLearnLab](https://github.com/yuzhang-zhong/RobotLearnLab): CMU LearnLab CTAT + LLM tutoring prototype for humanoid robot fall diagnosis and recovery.
- [runbookpilot](https://github.com/yuzhang-zhong/runbookpilot): Safety-gated Qwen + MCP AI SRE console with human-approved remediation.
- [API-Guard](https://github.com/yuzhang-zhong/API-Guard): OS keychain CLI and Agent Skill that keeps API keys out of `.env` files.
