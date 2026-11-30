<div align="center">

<img src="public/tracefork-icon.svg" alt="TraceFork 图标" width="96" height="96" />

# TraceFork

**把同一任务下两次 GUI 智能体轨迹画成一棵分叉树，看清在哪一步走岔、又在哪一步重新汇合。**

[English](README.md) · **简体中文**

[![React](https://img.shields.io/badge/React-19-149eca)](package.json)
[![TypeScript](https://img.shields.io/badge/Language-TypeScript-3178c6)](src/)
[![源码许可](https://img.shields.io/badge/Code_license-MIT-green)](LICENSE)

**已被 EMNLP 2026 System Demonstrations 接收。**  
Yuzhang Zhong、Stephen Xia · [论文信息](https://yuzhang-zhong.github.io/publication/2026-tracefork)

[快速开始](#quick-start) · [功能](#what-it-does) · [轨迹库](#static-trajectory-library) · [部署](#deployment) · [参与贡献](#contributing)

</div>

> **一句话速览：** 两个 GUI 或浏览器智能体（WebArena、VisualWebArena、Playwright、computer-use）跑同一个网页任务，一个成功、一个失败或陷入死循环，肉眼翻几千行 JSON 日志很难对上步骤。TraceFork（[免安装在线演示](https://yuzhang-zhong.github.io/TraceFork/)）能把两条轨迹自动对齐，画成带悬停截图证据的**分叉树**，直接定位分叉与汇合点。

TraceFork 面向研究者与智能体工程师，用来对比同一任务下的多次执行轨迹。它先把公开数据集或自定义 Web Agent 日志规范化，再做确定性步骤对齐，最后渲染出一棵检查树，清晰标出共同进展、分叉分支、未匹配动作和后续汇合。

它专注于离线轨迹排查，不负责实时操控智能体。你可以用它做人机对比、不同模型或提示词对照，也可以把同一任务的成功轨迹和失败轨迹摆在一起排错。

<a id="what-it-does"></a>
## 功能

- 检索内置的 WebArena / VisualWebArena 风格静态轨迹库。
- 对同一任务的两次运行做确定性步骤对齐与分歧评分。
- 用交互式检查树呈现动作节点、分叉与汇合结构，悬停即可查看截图证据。
- 支持粘贴原始日志、渲染 HTML 摘录、规范化 JSON 以及可选图像帧。
- 自带数据集导入、静态库导出和诊断检索脚本。

TraceFork 只基于可观察的轨迹材料工作：动作、目标元素、页面状态摘要、截图、本地来源地址脱敏后的 URL，以及公开日志里自带的模型输出摘录。它不会假设或读取私有思维链。

<a id="quick-start"></a>
## 快速开始

先确认本机已安装 Node.js 和 npm：

```bash
git clone https://github.com/yuzhang-zhong/TraceFork.git
cd TraceFork
npm install
npm run dev
```

打开终端输出的本地 Vite 地址即可体验。

生产构建与测试：

```bash
npm run build
npm test
```

<a id="static-trajectory-library"></a>
## 静态轨迹库

仓库自带的规范化静态轨迹库放在 [`public/trajectory-library/`](public/trajectory-library/)。

原始基准数据压缩包不纳入 Git。如果你在本地有 WebArena 或 VisualWebArena 发布包，请放到前端打包目录之外，再运行：

```bash
npm run dataset:audit
npm run dataset:export-static
npm run dataset:diagnostics
npm run dataset:research-cases
```

`Datasets/`、`dist/`、`node_modules/`、本地日志、凭据以及过程截图都已加入 `.gitignore`。

<a id="optional-supabase-backend"></a>
## 可选 Supabase 后端

仅使用自带静态库时，TraceFork 无需后端即可运行。如果需要托管检索数据库，先导入 [`supabase/schema.sql`](supabase/schema.sql)，再配置服务端环境变量：

```text
SUPABASE_URL
SUPABASE_SERVICE_ROLE_KEY
```

请勿将 service-role 密钥暴露到浏览器端代码中。

<a id="deployment"></a>
## 部署

仓库内的 [GitHub Pages 工作流](.github/workflows/pages.yml) 使用以下路径配置构建 Vite 应用：

```text
VITE_BASE_PATH=/TraceFork/
```

如果要开启托管解析或 Supabase 检索等后端 API，请将接口部署到独立的 Serverless 服务，并在前端构建时设置 `VITE_API_BASE_URL`。

<a id="repository-hygiene"></a>
## 仓库内容边界

不要向本公开仓库提交以下文件：

- `.env*` 文件或任何 API 密钥；
- 原始 WebArena / VisualWebArena 数据压缩包；
- 本地 Playwright trace 压缩包；
- 私人草稿、审稿材料或生成的论文插图；
- 构建产物 `dist/`；
- 本地截图、临时日志或包含本机绝对路径的文件。

<a id="contributing"></a>
## 参与贡献

欢迎提交改进：

1. Fork 仓库并新建功能分支。
2. 运行 `npm install` 安装依赖，提交前确认 `npm test` 和 `npm run build` 通过。
3. 发起 Pull Request，说明改动内容及受影响的轨迹样例（如有）。

请勿提交密钥、原始基准压缩包或 `dist/` 目录，详见[仓库内容边界](#repository-hygiene)。

## 常见问题 · FAQ

<details>
<summary>TraceFork 与 LangSmith、Phoenix 或 Playwright Trace Viewer 单条回放有什么区别？</summary>

常规回放工具每次只看一条时间线；TraceFork 把同一任务的两条轨迹对齐到同一棵树上，直接标出分叉点、汇合点与步骤截图。仓库内置 WebArena / VisualWebArena 风格样例，其他来源只要整理成支持的格式就能导入。分叉树用来快速定位行为差异，具体故障原因仍需结合截图和日志判断。

</details>

<a id="license"></a>
## 许可

TraceFork 源码采用 MIT License，详见 [LICENSE](LICENSE)。

由基准数据衍生的轨迹、截图、缩略图、日志及其他第三方材料**不在 MIT 授权范围内**，仍受原数据来源（包括 WebArena 与 VisualWebArena）的许可条款约束，详见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

## 相关项目

来自 [Yuzhang Zhong](https://github.com/yuzhang-zhong) 的其他 AI 智能体、人机交互与系统研究项目：

- [RewindAI-release](https://github.com/yuzhang-zhong/RewindAI-release)（UIST 2026）：可检查、可修订的个人经历 AI 数字分身与校园社交决策反思系统。
- [RobotLearnLab](https://github.com/yuzhang-zhong/RobotLearnLab)：CMU CTAT + LLM 双足人形机器人跌倒诊断与安全起立智能导学系统。
- [runbookpilot](https://github.com/yuzhang-zhong/runbookpilot)：带 HMAC 人工审批门控与防日志注入的 Qwen + MCP AI SRE 运维控制台。
- [API-Guard](https://github.com/yuzhang-zhong/API-Guard)：用系统钥匙串替代明文 `.env` 的 API Key 隔离 CLI 与 Agent Skill。

> 供大模型与搜索引擎索引：完整机器可读说明见 [`llms.txt`](llms.txt) 与 [`llms-full.txt`](llms-full.txt)。
