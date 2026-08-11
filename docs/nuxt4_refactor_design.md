> 状态：已实现。Nuxt 4.3.1 + Nitro 单进程已接管；shadcn-vue 由真实 CLI 在临时 Vite 项目生成后迁移；TreeNews 直接调用统一入库管道，不再 HTTP 环回；webhook TCP :9000 已取消。

# Nuxt 4 + Nitro 一体化重构设计

决策：**Nitro 完整接管**。Python 引擎、FastAPI、Next.js 前端全部用 TypeScript 重写，最终一个进程（Nuxt 4 / Nitro）跑完采集 → 过滤 → LLM 推演 → 前向验证 → API/SSE → UI 全链路。

## 1. 现状 → 目标

| 能力 | 现状 | 目标 |
|---|---|---|
| 新闻采集 | `engine/ingest.py` + `ws_client.py`（stdlib RFC6455 客户端）连 FinancialJuice Centrifugo | Nitro plugin 内的 `ws` 客户端任务 |
| TreeNews | `treenews_bridge.py` 独立进程 → HTTP POST 到 engine 内置 TCP server `:9000` | Nitro plugin 内的 WS 订阅任务，**直接进管道，不再走 HTTP 环回**；同时保留 `POST /api/webhook/news` 供外部推送 |
| 过滤 | `realtime_filter.py` L1 关键词 + L2 LLM | `server/engine/filter/` 同构（关键词表原样搬迁） |
| 推演 | `ai_worker.py` 1164 行（batch claim / 快照 / 历史绩效 / Kimi K3 / 父子聚合） | `server/engine/aiWorker.ts` 拆成 claim / prompt / llm / parse / persist / aggregate 模块 |
| 市场快照 | `market_snapshot.py` 用 ccxt Binance Futures | `ccxt`（有官方 JS 版，API 基本一致） |
| 前向验证 | `forward.py` 2h MFE/MAE/PnL 结算 | `server/engine/forward.ts` |
| 告警 | `alerts.py` 飞书卡片 | `server/engine/alerts.ts` |
| API | FastAPI 1054 行，:8000 | Nitro `server/api/*`，与 UI 同源同端口 |
| Excel 导出 | openpyxl | `exceljs` |
| 前端 | Next.js 15 单页 + 手写 Tailwind | Nuxt 4 多页 + Tailwind v4 + shadcn-vue |
| DB | SQLite WAL，`db.py` 迁移 | 同一个 `.db` 文件，`better-sqlite3`，迁移权威移到 `server/db/migrate.ts` |

`dashboard/`（Streamlit 离线复盘）已删除：其历史信号复盘能力由 `/signals`、`/signals/[id]` 与 Excel 导出覆盖。

## 2. 目标结构（Nuxt 4 置于仓库根）

```
nuxt.config.ts
app/                              # srcDir
├─ app.vue  layouts/default.vue
├─ pages/{index,signals/index,signals/[id],copilot,health}.vue
├─ components/ui/                 # shadcn-vue 生成物
├─ components/quant/              # EventFeed / SignalTable / PriceTicker / StatCards /
│                                 #   SignalBadge / ReasoningPath / ConsensusPanel /
│                                 #   TradingViewChart / CopilotChat
├─ composables/{useEventStream,useLivePrices,useMarketFilter}.ts
├─ stores/{events,prices}.ts      # Pinia
└─ assets/css/tailwind.css
server/
├─ api/                           # events / trading.signals / trading.latest /
│                                 #   klines[symbol] / agent-chat / export.excel /
│                                 #   health / webhook.news
├─ routes/api/events/stream.get.ts   # SSE
├─ db/{index,schema,migrate,queries}.ts
├─ engine/
│  ├─ index.ts                    # 任务编排（对应 main.py）
│  ├─ ingest/{financialjuice,treenews,pipeline}.ts
│  ├─ filter/{l1,l2,keywords}.ts
│  ├─ ai/{worker,prompt,client,parse,aggregate,performance}.ts
│  ├─ snapshot.ts                 # ccxt
│  ├─ forward.ts  prices.ts  alerts.ts  translate.ts  utils.ts
├─ plugins/engine.ts              # 启动引擎（TRIDENT_ENGINE_ENABLED 控制）
└─ utils/{sqlGuard,llm,mappers}.ts
shared/
├─ types/trident.ts               # ApiEvent / TradingSignal / Snapshot / AgentChatReply
└─ lib/{signalMath,constants,format}.ts   # MFE/MAE/PnL/阈值，前后端共用
test/                             # vitest，复刻 43 个 pytest 用例 + 新增
```

## 3. 关键设计决策

1. **单进程多任务**：`server/plugins/engine.ts` 在 Nitro 启动后拉起 ingest / aiWorker / forward 三个循环，`nitroApp.hooks.hook('close')` 优雅停。dev 模式 HMR 重启需保证任务幂等（模块级单例 + 关闭钩子），避免重复循环。
2. **SSE 不再轮询 DB**：引擎与 API 同进程，决策落库后直接通过内存 `EventBus` 广播给所有 SSE 连接；价格事件同样由引擎的价格任务广播。payload 字段与现有格式**完全兼容**（含 `deepseek_*`/`gemini_*`/`grok_*`/`chatgpt_*` 由 `extra_models_consensus` 拆出）。
3. **DB**：`better-sqlite3`，同一文件路径（`TRIDENT_DB_PATH`，默认 `data/trident_event_bus.db`，兼容旧路径 `backend/trident_event_bus.db`）。schema 与 Python 版**逐列一致**，迁移幂等（列存在性检查）。schema 唯一权威= `server/db/schema.ts`。Agent Chat 的只读 SQL 门（禁 非 SELECT / `sqlite_master` / `PRAGMA` / `ATTACH` / `DETACH`）在 `server/utils/sqlGuard.ts`。
4. **业务常量不改**：`VIP_SCORE_BOOST=1.25`、`BATCH_SIZE=10`、`IMPACT_THRESHOLD{BTC:2.0,ETH:2.0,SOL:2.0,XAU:1.0,GOLD:1.0,WTI:1.5}`、`_AGG_WINDOW_HOURS=1`、`_AGG_MIN_SCORE=0.25`、前向验证 2h/30s 轮询/45min WIN 窗口、L1 关键词表、prompt 原文 —— 全部原样搬迁，集中在 `shared/lib/constants.ts` 与 `server/engine/ai/prompt.ts`。
5. **两处偏离原实现（有意）**：
   - `ws_client.py` 硬编码的 FinancialJuice 会话 Cookie 改为 `FJ_COOKIE` 环境变量，代码内零凭据。
   - `webhook.py:102` 的 `for keyword: return True` 缩进 bug 修正为「命中才为真」。
6. **UI 重新设计**：深色交易台主题，语义色 `--long/--short/--hold` 接入 shadcn CSS variables；左侧导航 + 顶栏（市场 Tabs / 连接状态 / 导出）；首屏 SSR 渲染最近事件，SSE 只送增量；事件详情从内联展开改为 `Sheet` 抽屉 + 独立详情页；`sonner` 做告警 toast。
7. **配置**：Nitro `runtimeConfig` 读根 `.env`，密钥只留服务端（`OPENROUTER_API_KEY` / `AGENT_LLM_*` / `FEISHU_WEBHOOK_URL` / `FJ_COOKIE` / `HTTP_PROXY` / `TRIDENT_DB_PATH`）。前端客户端不再需要外部 API URL（同源）。

## 4. 交付阶段

| 阶段 | 内容 |
|---|---|
| P1 | Nuxt 4 脚手架、Tailwind v4、shadcn-vue、Pinia、`shared/types` + `shared/lib`、DB 层与迁移 |
| P2 | Nitro API 层全量（REST / SSE / Excel / Agent Chat / webhook / health）+ vitest 契约测试 |
| P3 | 引擎层（ingest / filter / ai / snapshot / forward / alerts / translate）+ 复刻 43 个用例 |
| P4 | UI：实时台 / 信号台账 / 信号详情 / Copilot / 健康 |
| P5 | 启动脚本（`scripts/dev_start.bat`、`repair_and_start.ps1`）、`deploy/`、README + AGENTS 重写；删除 `frontend/` 与 `backend/` Python 链路 |

## 5. 风险

- **ccxt JS 与 Python 版行为差异**（`options.defaultType='future'`、代理配置写法、`fetchFundingRate` 返回结构）→ 快照失败要能优雅降级（沿用 `status=down` + 300s cooldown）。
- **Centrifugo 握手**依赖首页抓 token + Set-Cookie 透传，Node 侧要复刻 header/Cookie 合并顺序，否则被踢。
- **SQLite 并发**：单进程后写入只有一处，冲突风险比原来更低；仍设 `busy_timeout` 与 WAL。
- **better-sqlite3 原生模块**：Windows 需 prebuild，CI/部署要验证。
