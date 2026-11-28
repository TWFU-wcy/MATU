# 码途（MATU）

面向计算机学习者的中文苏格拉底式 AI 编程学习平台：通过定级诊断、结构化学习路线、分阶启发式引导与浏览器内代码沙盒，帮助学习者从「以为看懂」走向可验证的掌握。

## 分支说明

| 分支 | 定位 | 说明 |
| :--- | :--- | :--- |
| `competition-qoder` | **参赛 / 演示分支（当前协作重点）** | 免登录体验流程：首页 `/` → 14 领域摸底与动态路线 `/setup` → 双/三栏苏格拉底工作台 + 多语言代码沙盒 `/learn` → AI 盲区复查 `/review`；支持静态导出与 Edge Function 部署。 |
| `main` | 主干基础分支 | 早期商业原型基础结构与题库/领域模型底座（静态 Mock 阶段）。 |

> **前端协作提示**：如协助优化参赛版前端，请将 Pull Request 的 **目标分支（base）设为 `competition-qoder`**。

## 技术栈

- **框架**：Next.js 16（App Router）、React 19、TypeScript 5、Tailwind CSS v4
- **代码编辑器与浏览器沙盒**：CodeMirror 6、`sql.js`（WebAssembly SQLite）、隔离 `iframe`（JS/HTML）、Pyodide（按需加载 Python）
- **AI 与校验**：OpenAI 兼容接口流式对话 + 结构化 JSON 评估（支持在页面中临时填写自备 API Key）

## 本地开发

```bash
# 1. 安装依赖
pnpm install

# 2. 按需准备环境变量（仅调用服务端 AI 接口时需要；纯前端页面/本地摸底/SQL与JS沙盒无需配置）
cp .env.example .env.local

# 3. 启动本地开发服务器
pnpm dev
```

启动后访问 `http://localhost:3000`。

## 前端协作与目录约定

如果只协助优化参赛版 UI 与交互体验，建议仅修改以下前端目录，避免误动服务端引擎与题库文件：

- `src/app/globals.css` — 全局设计令牌、字体栈与深浅色主题样式
- `src/app/(site)/` — 首页 `/`、定级路线页 `/setup`、盲区复习页 `/review`
- `src/app/(workbench)/learn/` — 学习工作台路由入口 `/learn`
- `src/components/` — 导航、页脚、背景、首页动效、工作台面板、定级向导与基础 UI 组件
- `DESIGN.md` / `PRODUCT.md` — 参赛版视觉与产品基线参考

请尽量不要修改 `src/lib/server/`、`src/server/`、`src/app/api/` 及 `docs/specs/sql-curriculum-seed.json`。

### 推荐 PR 流程

1. Fork 本仓库到个人账号；
2. 基于 `competition-qoder` 创建修改分支；
3. 提交前在本地运行基础校验：
   ```bash
   pnpm typecheck
   pnpm lint
   pnpm test
   ```
4. 发起 Pull Request，将 **base branch** 选为 `competition-qoder`。

## 开源协议

本项目基于 [GNU Affero General Public License v3.0 (AGPL-3.0)](./LICENSE) 开源。
