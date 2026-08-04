# AGENTS.md

## 目录

- `app/`：Nuxt 页面、layouts、quant UI、Pinia stores、客户端 composables
- `server/api/`：Nitro API
- `server/engine/`：ingest、filter、AI worker、snapshot、forward
- `server/db/`：SQLite schema 和迁移
- `shared/`：共享类型、常量、信号数学
- `test/`：Vitest 测试
- `deploy/`：单 Node systemd 与 nginx

## 常用命令

```bash
npm ci
npm run dev
npm run typecheck
npm run lint
npm test
```

生产部署另需 `npm run build`；本地任务禁止为了验证而运行 build。

## 铁律

1. schema 迁移只改 `server/db/schema.ts` 和 `server/db/migrate.ts`，不要手改生产 SQLite 文件。
2. 密钥只进 `.env` / `EnvironmentFile`，不得写入源码、日志或测试 fixture。历史 Python 实现曾硬编码 FinancialJuice Cookie，这是必须避免的安全教训。
3. 不动生产 DB 文件；测试使用临时数据库。
4. 引擎业务逻辑改动必须同步 `test/`，网络、LLM、ccxt 全部 mock。
5. 禁止关闭 typecheck，禁止用 `any` 或 `@ts-ignore` 兜底。
6. prompt、阈值、关键词表是产品决策，迁移时逐字保持，不夹带重构。
7. 共享的 MFE/MAE/PnL/verdict 公式只放在 `shared/lib/signalMath.ts`，组件不得重复实现。
8. 不运行破坏性 git 命令，不提交 `.env` 或数据库文件。
