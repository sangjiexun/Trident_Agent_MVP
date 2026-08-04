# Trident Agent MVP

Trident 是一个单进程 Nuxt 4 / Nitro 交易情报工作台：页面、API、SSE、新闻摄取、AI 决策和前向验证都运行在同一个 Node 进程中。

## 架构

```text
FinancialJuice WS ─┐
TreeNews WS ───────┼→ Nitro engine plugin
Webhook API ───────┘      ├─ ingest / filter
                           ├─ AI worker → SQLite
                           ├─ forward settlement
                           └─ EventBus → SSE

Nuxt pages + shadcn-vue UI ← Nitro APIs ← better-sqlite3
```

`TRIDENT_ENGINE_ENABLED=true` 才连接上游；默认关闭，避免开发环境误连和消耗 token。

## 快速开始

要求 Node.js 20：

```bash
npm ci
copy .env.example .env
npm run dev
```

Linux/macOS 使用 `cp .env.example .env`。浏览器访问 <http://127.0.0.1:3000>。

生产环境：

```bash
npm ci
npm run build
NODE_ENV=production node .output/server/index.mjs
```

完整 systemd/nginx 配置见 [`deploy/README.md`](deploy/README.md)。

## 页面

| 路径 | 能力 |
|---|---|
| `/` | 实时台、价格 ticker、事件流、统计、推导 Sheet、TradingView |
| `/signals` | 服务端过滤的 BUY/SELL 信号台账、父子折叠 |
| `/signals/:id` | 新闻、推导链、多模型共识、前向验证 |
| `/copilot` | 只读 Data Copilot |
| `/health` | DB、SSE、引擎运行状态 |

## 环境变量

| 变量 | 用途 |
|---|---|
| `OPENROUTER_API_KEY` | Kimi K3 / realtime filter |
| `AGENT_LLM_*` / `DEEPSEEK_*` | Copilot 和翻译 fallback |
| `DOUBAO_*` | 可选翻译 fallback |
| `REALTIME_FILTER_MODEL` / `REALTIME_FILTER_TIMEOUT_S` | 实时过滤器 |
| `FEISHU_WEBHOOK_URL` | 飞书告警 |
| `FJ_COOKIE` | FinancialJuice 会话 cookie |
| `HTTP_PROXY` / `HTTPS_PROXY` | 上游代理 |
| `TRIDENT_DB_PATH` | SQLite 路径 |
| `TRIDENT_ENGINE_ENABLED` | 是否启动引擎，默认 `false` |

所有变量与注释见 [`.env.example`](.env.example)。密钥只进 `.env`，不要写入源码或提交。

## 常用命令

```bash
npm run dev
npm run typecheck
npm run lint
npm test
node scripts/seed-ui.mjs ./.tmp-ui.sqlite
```

日常开发用 `npm run dev` 即可；生产部署必须先 `npm run build`。

## 目录速览

```text
app/                 Nuxt 页面、布局、quant 组件、stores、composables
server/api/          Nitro API
server/engine/       ingest、filter、AI、snapshot、forward
server/db/           SQLite schema 与迁移
shared/              类型、常量、信号计算
test/                Vitest 单元与组件测试
deploy/              systemd + nginx 示例
scripts/             Windows 启动与 smoke/seed 脚本
docs/                设计与历史参考文档
```
