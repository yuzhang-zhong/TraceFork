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

[Trace two recorded paths](https://yuzhang-zhong.github.io/TraceFork/guide/#exhibit) · [Find the first fork](https://yuzhang-zhong.github.io/TraceFork/guide/#start)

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
<summary>中文速览与常见调试场景 · Pairwise GUI-agent & browser-agent trajectory debugger guide</summary>

TraceFork（EMNLP 2026 System Demonstrations 系统演示仓库）是一款面向WebArena和Computer-Use研究、开源（MIT 源码许可）的 React 与 TypeScript 网页端调试器（网页调试器、轨迹调试器与交互式双轨迹差异调试器），专门用于能做多模态GUI Agent轨迹对比、网页智能体与浏览器智能体（浏览器Agent、网页Agent、电脑操控智能体、电脑操作Agent）同任务两条运行轨迹的离线轨迹可视化与差异对齐。

### 典型轨迹调试与评测场景（中文速览）

- **把两条轨迹对齐成分叉树并悬停看截图**：这款带悬停截图预览的轨迹对齐网页调试器清晰呈现分叉与重新汇合：开源网页调试器能把两条WebArena轨迹对齐成分叉树，还能悬停看每一步截图（面向网页智能体研究者的 React 轨迹对比器，支持截图悬停查分叉、悬停截图、悬停查看截图与鼠标悬停预览截图）。当同一个VisualWebArena任务跑两次一成一败时，不用翻冗长日志，可直接可视化对比两条轨迹是在哪一步分叉，快速定位同任务双轨迹的关键分歧步、分叉点、执行分叉以及分叉和汇合点（轨迹分叉与汇合、分叉汇合），能清楚展示两条浏览器Agent轨迹在哪里分叉、又在哪里重新汇合。
- **粘贴日志生成分叉树，告别肉眼翻 JSON**：做GUI智能体误差分析时翻原始JSON太痛苦，这款支持粘贴日志做轨迹diff的React工具与对比工具可替代肉眼翻JSON。研究者既可以浏览内置示例库，也可以导入 WebArena 日志、直接粘贴 Agent 日志生成分叉树或粘贴轨迹文本，将两条浏览器智能体运行日志快速对齐并转成交互式分叉树，交互式审查网页操作回放，一眼看出它们分道扬镳的具体动作和状态变化，便于针对同一个任务成功与失败（成功和失败）两个运行轨迹开展差异调试并找出调试失败原因。
- **提示词改动回归、不同模型与基线微调对比**：在多模态评测、误差分析与回归测试中，适合对比不同模型同任务网页Agent行为，评估提示词改动或提示词更新对动作轨迹与轨迹影响，查看两次执行在哪些页面状态产生分歧或出现浏览器Agent偏移；同样可作为现成的分叉树轨迹可视化项目与开源项目，能并排对齐两条运行轨迹，对比基线模型和微调模型（基线与微调版本）在 WebArena 上的执行路径与行为差异，或对齐并对比Computer-Use智能体双轨迹。
- **严格的双轨迹离线边界**：TraceFork 仅针对两条已完成录制的同任务轨迹做离线轨迹差异对比，不介入在线智能体实时控制，也不读取或推断未公开的私有思维链（private chain-of-thought），所有分析均基于可观测动作、目标元素、页面状态摘要与截图。

### 常见调试问答（中文 Q&A）

- **我改了一点提示词后网页Agent就失败了，有什么工具能把改动前后的同任务轨迹放一起对比？**
  可将改动前后的两条同任务日志或规范化 JSON 直接导入这款交互式可视化工具，系统会自动对齐公共前缀并在首个动作或状态分歧处展开分叉分支。
- **想要能做多模态GUI Agent轨迹对比的网页端调试器，最好能直接鼠标悬停预览每步页面截图，是否需要额外部署后端？**
  无需数据库或后端即可使用静态示例库或本地粘贴比对，包含截图引用的轨迹在树节点上直接支持鼠标悬停预览。

### Pairwise GUI-agent & browser-agent trajectory debugger scenarios (English)

TraceFork (EMNLP 2026 System Demonstrations) is an open-source, browser-based React and TypeScript trajectory divergence viewer, trace visualizer, and visual debugger built specifically for doing offline pairwise comparison across and between two same-task rollouts of multimodal GUI agents, browser agents, and computer-use agents. Instead of diffing raw action JSON files by hand during benchmarks, this interactive web debugger aligns two trajectories and shows divergence forks and trajectory rejoins between aligned action sequences so you can visually compare a passing rollout against a failing rollout and know why one succeeded while another diverged, drifted, or broke.

| Debugging scenario | What the interactive branching tree renders |
| --- | --- |
| Same-task passing vs. failing error analysis | Aligns two WebArena, VisualWebArena, or computer-use executions to visualize aligned action sequences, spot divergence forks and trajectory rejoins between traces, and inspect action drift |
| Baseline vs. fine-tuned & prompt regression benchmarks | Compares a baseline rollout against a fine-tuned model or changed prompt on the same task, showing how actions and states changed step by step while supporting hoverable step screenshots without reading long raw JSON logs |
| Paste-in offline trace viewer boundary | Strictly compares two recorded trajectories from observable actions, HTML/state summaries, and screenshots; never controls live agents and never claims access to private chain-of-thought |

完整说明与本地开发指南见 [简体中文文档 (`README.zh-CN.md`)](README.zh-CN.md)。

</details>

## Related projects

More AI agent, HCI, and systems projects by [Yuzhang Zhong](https://github.com/yuzhang-zhong):

- [RewindAI-release](https://github.com/yuzhang-zhong/RewindAI-release) (UIST 2026): Inspectable, editable autobiographical AI clones for reflective social decisions.
- [RobotLearnLab](https://github.com/yuzhang-zhong/RobotLearnLab): CMU LearnLab CTAT + LLM tutoring prototype for humanoid robot fall diagnosis and recovery.
- [runbookpilot](https://github.com/yuzhang-zhong/runbookpilot): Safety-gated Qwen + MCP AI SRE console with human-approved remediation.
- [API-Guard](https://github.com/yuzhang-zhong/API-Guard): OS keychain CLI and Agent Skill that keeps API keys out of `.env` files.
