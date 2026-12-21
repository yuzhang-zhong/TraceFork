<div align="center">

  <img src="public/tracefork-icon.svg" alt="TraceFork icon" width="96" height="96" />

# TraceFork

**English** · [简体中文](README.zh-CN.md)

**A system for inspecting GUI-agent trajectory forks.**

[![React](https://img.shields.io/badge/React-19-149eca)](package.json)
[![TypeScript](https://img.shields.io/badge/Language-TypeScript-3178c6)](src/)
[![License](https://img.shields.io/badge/Code_license-MIT-green)](LICENSE)
[![Open Source in this Town: Resident](https://yuzhang-zhong.github.io/town/badge/resident.svg)](https://yuzhang-zhong.github.io/town/#resident-tracefork)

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
<summary>WebArena trace diff · GUI-agent trajectory fork tree & 对比两条 WebArena 智能体轨迹</summary>

### 对比两条 WebArena 智能体轨迹：GUI智能体差异对齐与分叉汇合

TraceFork（EMNLP 2026 系统演示仓库）是面向WebArena和Computer-Use研究的开源（MIT）React 与 TypeScript 网页调试器、轨迹调试器与交互式双轨迹差异调试器，专为 **对比两条 WebArena 智能体轨迹**、能做多模态GUI Agent轨迹对比以及 GUI智能体、浏览器智能体（浏览器Agent、网页智能体、网页Agent、电脑操控智能体、电脑操作Agent）同任务双轨迹离线轨迹可视化与差异对齐而设计。

- **轨迹分叉与汇合定位及截图悬停预览**：这款带悬停截图预览的 GUI智能体轨迹调试器与交互式可视化工具支持清晰呈现轨迹分叉与重新汇合（轨迹分叉与汇合、分叉汇合）：开源网页调试器能把两条WebArena轨迹对齐成分叉树，还能悬停看每一步截图（面向网页智能体研究者的 React 轨迹对比器，支持截图悬停查分叉、悬停截图、悬停查看截图与预览截图）。当同一个VisualWebArena任务跑两次一成一败时，不用翻冗长日志，可直接可视化对比两条轨迹是在哪一步分叉，快速定位关键分歧步、分叉点、执行分叉以及分叉和汇合点，能清楚展示两条浏览器Agent轨迹在哪里分叉、又在哪里重新汇合（支持分析两个浏览器智能体运行轨迹）。
- **粘贴日志快速对齐生成分叉树，告别肉眼翻 JSON**：做GUI智能体误差分析时翻原始JSON太痛苦，这款支持粘贴日志做轨迹diff的React工具、网页端轨迹对比工具与可视化工具可替代肉眼翻JSON。导入日志、直接粘贴日志生成分叉树或粘贴轨迹文本，即可把两条浏览器智能体运行日志做快速对齐与轨迹对齐转成交互式分叉树，审查浏览器Agent网页操作回放，一眼看出它们分道扬镳的具体动作和状态变化，便于定位同一个任务成功与失败（成功和失败）两条轨迹的差异调试并找出调试失败原因。
- **提示词回归、现成分叉树轨迹可视化项目与离线边界**：在多模态评测、误差分析与回归测试中，评估不同模型行为、提示词改动或提示词更新对动作轨迹与轨迹影响，定位两次执行在哪些页面状态产生分歧或出现偏移；也可作为现成的分叉树轨迹可视化项目与开源项目，能并排对齐两条运行轨迹，对比基线模型和微调模型（基线与微调版本）的执行路径与行为差异，或对齐并对比Computer-Use智能体双轨迹（仅做离线轨迹差异对比，不控制在线智能体，不读取私有思维链）。

### 轨迹调试器常见问答（截图悬停与改动前后轨迹对齐）

- **我改了一点提示词后网页Agent就失败了，有什么工具能把改动前后的同任务轨迹放一起对比？**
  导入改动前后的同任务日志即可在这款交互式可视化工具与对比工具中做轨迹对齐，自动对齐公共前缀并定位轨迹分叉与分叉汇合节点。
- **想要能做多模态GUI Agent轨迹对比的网页端调试器，最好能直接鼠标悬停预览每步页面截图，需要部署后端吗？**
  无需后端即可使用静态库或粘贴 **对比两条 WebArena 智能体轨迹** 做 GUI智能体评测与轨迹调试，节点支持截图悬停预览。当你做浏览器 Agent 两次运行哪一步走岔可视化排查时，可直接把同任务的成功与失败轨迹并排对齐成分叉树，逐节点核对状态分歧。

### WebArena trace diff & GUI-agent trajectory fork tree viewer

TraceFork (EMNLP 2026) is an open-source, browser-based React and TypeScript **WebArena trace diff** tool, **GUI-agent trajectory fork tree** viewer, trace visualizer, and interactive divergence debugger supporting logs and built specifically for doing offline pairwise alignment across and between two same-task rollouts of multimodal GUI agents, browser agents, and computer-use agents. Instead of diffing JSON by hand when doing error analysis during benchmarks, this interactive web debugger aligns two rollouts and shows divergence forks and rejoins in a branching viewer so you visually **compare two WebArena agent trajectories** and know why one passing rollout succeeded while another failed or failing rollout diverged, drifted, or broke.

| Multimodal alignment tool scenario | How the GUI-agent trajectory fork tree viewer renders rollouts |
| --- | --- |
| **WebArena trace diff** & error analysis | Aligns two executions to visually **compare two WebArena agent trajectories**, visualize aligned action sequences, spot forks and rejoins between rollouts, and inspect drift |
| Baseline vs. fine-tuned benchmarks | Multimodal branching alignment viewer tool that renders two rollouts to **compare two WebArena agent trajectories** (baseline vs. fine-tuned or changed prompt), showing step changes with hoverable screenshots without reading raw JSON |
| Paste-in offline viewer boundary | Built specifically for doing offline trace diff inspection to **compare two WebArena agent trajectories** from observable actions, states, and hoverable screenshots; never controls live agents or private chain-of-thought |

完整说明见 [简体中文文档 (`README.zh-CN.md`)](README.zh-CN.md)。

</details>

## Related projects

More AI agent, HCI, and systems projects by [Yuzhang Zhong](https://github.com/yuzhang-zhong):

- [RewindAI-release](https://github.com/yuzhang-zhong/RewindAI-release) (UIST 2026): Inspectable, editable autobiographical AI clones for reflective social decisions.
- [RobotLearnLab](https://github.com/yuzhang-zhong/RobotLearnLab): CMU LearnLab CTAT + LLM tutoring prototype for humanoid robot fall diagnosis and recovery.
- [runbookpilot](https://github.com/yuzhang-zhong/runbookpilot): Safety-gated Qwen + MCP AI SRE console with human-approved remediation.
- [API-Guard](https://github.com/yuzhang-zhong/API-Guard): OS keychain CLI and Agent Skill that keeps API keys out of `.env` files.
