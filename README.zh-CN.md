<div align="center">

  <img src="public/tracefork-icon.svg" alt="TraceFork 图标" width="96" height="96" />

# TraceFork

[English](README.md) · **简体中文**

**把同一任务下两次 GUI 智能体轨迹画成一棵分叉树，看清在哪一步走岔、又在哪一步重新汇合。**

[![React](https://img.shields.io/badge/React-19-149eca)](package.json)
[![TypeScript](https://img.shields.io/badge/Language-TypeScript-3178c6)](src/)
[![源码许可](https://img.shields.io/badge/Code_license-MIT-green)](LICENSE)
[![Open Source in this Town: Resident](https://yuzhang-zhong.github.io/town/badge/resident.svg)](https://yuzhang-zhong.github.io/town/#resident-tracefork)

**已被 EMNLP 2026 System Demonstrations 接收。**  
Yuzhang Zhong、Stephen Xia · [论文信息](https://yuzhang-zhong.github.io/publication/2026-tracefork)

[在线演示](https://yuzhang-zhong.github.io/TraceFork/) · [工作原理](#how-it-works) · [快速开始](#quick-start) · [参与贡献](#contributing)

</div>

当网页或 GUI 智能体在同一个任务上跑了一次成功、一次失败，或者两个模型各自走了一遍时，并排翻看原始步骤日志非常耗时。TraceFork 把同一任务的两条运行轨迹确定性对齐成一棵带悬停截图的分叉树，让你一眼定位行为是从哪一步分开的、中间有哪些未匹配动作，以及两条路径后来有没有重新汇合。

你可以直接打开[在线演示](https://yuzhang-zhong.github.io/TraceFork/)，使用内置的 WebArena 与 VisualWebArena 风格轨迹库体验，无需安装或配置数据库。常见用途包括人机对比、不同模型或提示词对照，以及把同一任务的成功轨迹与失败轨迹摆在一起排错。

[同一任务跑了两次，网页智能体从哪一步开始走岔？](https://yuzhang-zhong.github.io/TraceFork/guide/zh/) 分类信息案例里，两边打开了相似的页面，轨迹仍然处于分叉状态。

[重新打开同一页面算汇合吗？](https://yuzhang-zhong.github.io/TraceFork/guide/zh/#rejoin) visualwebarena-classifieds-100 的回归案例在第 2、3 步附近分叉，预期没有汇合。要核对相似画面之后的动作，同一页面也可能处于不同任务进度。

<a id="how-it-works"></a>
## 工作原理

- 检索内置的 WebArena 与 VisualWebArena 风格静态轨迹库，或直接粘贴原始日志、渲染 HTML 摘录、规范化 JSON 与可选截图帧。
- 对同一任务的两条运行做确定性成对对齐与差异评分，标出共同步骤与分歧位置。
- 在交互式分叉与汇合树中查看动作节点、分支走向，并悬停预览对应步骤截图。

TraceFork 专注于离线轨迹对比，不控制实时智能体。它只依赖可观察的轨迹材料（动作、目标元素、页面状态摘要、截图、本地来源地址脱敏后的 URL，以及公开日志里自带的模型输出），不会假设或读取私有思维链。

<a id="quick-start"></a>
## 快速开始

确认本机已安装 Node.js 和 npm：

```bash
git clone https://github.com/yuzhang-zhong/TraceFork.git
cd TraceFork
npm install
npm run dev
```

打开终端输出的本地 Vite 地址即可使用。生产构建运行 `npm run build`，测试运行 `npm test`。

<a id="developer-setup-and-deployment"></a>
## 开发者配置与部署

<details>
<summary>静态轨迹库与数据集脚本</summary>

仓库自带的规范化静态轨迹库位于 [`public/trajectory-library/`](public/trajectory-library/)。原始基准压缩包不纳入 Git；如果本机有 WebArena 或 VisualWebArena 发布包，请放在前端打包目录之外再运行：

```bash
npm run dataset:audit
npm run dataset:export-static
npm run dataset:diagnostics
npm run dataset:research-cases
```

`Datasets/`、`dist/`、`node_modules/`、本地日志、凭据以及过程截图均已加入 `.gitignore`。

</details>

<details>
<summary>可选 Supabase 后端</summary>

仅使用内置静态库时无需后端即可运行。如果需要托管检索数据库，先导入 [`supabase/schema.sql`](supabase/schema.sql)，再配置服务端环境变量：

```text
SUPABASE_URL
SUPABASE_SERVICE_ROLE_KEY
```

请将 service-role 密钥严格留在服务端，切勿写入浏览器代码。

</details>

<details>
<summary>部署与仓库内容边界</summary>

仓库内置的 [GitHub Pages 工作流](.github/workflows/pages.yml) 使用 `VITE_BASE_PATH=/TraceFork/` 构建 Vite 应用。如需开启托管解析或 Supabase 检索等后端接口，请将 API 部署到独立的 Serverless 服务，并在前端构建时设置 `VITE_API_BASE_URL`。

请勿向本公开仓库提交 `.env*` 文件或 API 密钥、原始 WebArena / VisualWebArena 压缩包、本地 Playwright trace 压缩包、私人草稿或论文插图、构建产物 `dist/`，以及本地截图、临时日志或包含本机绝对路径的文件。

</details>

<a id="contributing"></a>
## 参与贡献

1. Fork 仓库并新建功能分支。
2. 运行 `npm install`，提交前确认 `npm test` 和 `npm run build` 通过。
3. 发起 Pull Request，说明改动内容及受影响的轨迹样例，并确保不提交密钥、原始基准压缩包或 `dist/` 文件。

<a id="license"></a>
## 许可

TraceFork 源码采用 [MIT License](LICENSE)。由基准数据衍生的轨迹、截图、缩略图、日志及其他第三方材料不在 MIT 授权范围内，仍受原数据来源（包括 WebArena 与 VisualWebArena）的许可条款约束，详见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

## 相关项目

来自 [Yuzhang Zhong](https://github.com/yuzhang-zhong) 的其他 AI 智能体、人机交互与系统项目：

- [RewindAI-release](https://github.com/yuzhang-zhong/RewindAI-release)（UIST 2026）：可检查、可修订的个人经历 AI 数字分身与校园社交决策反思系统。
- [RobotLearnLab](https://github.com/yuzhang-zhong/RobotLearnLab)：CMU CTAT + LLM 人形机器人跌倒诊断与安全起立智能导学原型。
- [runbookpilot](https://github.com/yuzhang-zhong/runbookpilot)：带 HMAC 人工审批门控与防日志注入的 Qwen + MCP AI SRE 控制台。
- [API-Guard](https://github.com/yuzhang-zhong/API-Guard)：用系统钥匙串替代明文 `.env` 的 API Key 隔离 CLI 与 Agent Skill。
