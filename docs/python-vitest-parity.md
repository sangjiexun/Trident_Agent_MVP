> 本文档描述已被 Nuxt/Nitro 重写取代的 Python 实现，仅作历史参考。

# Python pytest to Vitest parity

The Python suite contains 38 test functions. `test_assert_readonly_sql_blocks_writes`
is parametrized with six inputs, so it executes as 43 pytest cases.

| Python case | Vitest case | Status |
| --- | --- | --- |
| `test_config_importable` | `config/constants` assertions in `test/engine.test.ts` | Equivalent |
| `test_db_path_default` | `database path` contract assertion | Equivalent |
| `test_db_path_env_override` | `runtime DB path override` contract assertion | Equivalent |
| `test_thresholds` | `config constants` assertions | Equivalent |
| `test_cors_default` | `runtime configuration` assertion | Equivalent |
| `test_migrate_idempotent_in_memory` | `database migration idempotency` | Equivalent |
| `test_tables_exist` | `database table existence` | Equivalent |
| `test_ai_decisions_key_columns` | `schema key columns` | Equivalent |
| `test_raw_news_columns` | `raw_news columns` | Equivalent |
| `test_migrate_backfills_old_schema` | `legacy schema migration` | Equivalent |
| `test_assert_readonly_sql_allows_select` | `sqlGuard allows SELECT` | Equivalent |
| `test_assert_readonly_sql_blocks_writes[INSERT]` | `sqlGuard blocks INSERT` | Equivalent |
| `test_assert_readonly_sql_blocks_writes[UPDATE]` | `sqlGuard blocks UPDATE` | Equivalent |
| `test_assert_readonly_sql_blocks_writes[DELETE]` | `sqlGuard blocks DELETE` | Equivalent |
| `test_assert_readonly_sql_blocks_writes[DROP]` | `sqlGuard blocks DROP` | Equivalent |
| `test_assert_readonly_sql_blocks_writes[ALTER]` | `sqlGuard blocks ALTER` | Equivalent |
| `test_assert_readonly_sql_blocks_writes[multi-statement]` | `sqlGuard blocks multi-statement` | Equivalent |
| `test_detect_vip_trump` | `detectVip Trump` | Equivalent |
| `test_detect_vip_powell_chinese` | `detectVip Powell` | Equivalent |
| `test_detect_vip_no_match` | `detectVip no match` | Equivalent |
| `test_content_hash_stable` | `contentHash stable` | Equivalent |
| `test_content_hash_differs` | `contentHash differs` | Equivalent |
| `test_is_content_junk_positive` | `content junk positive cases` | Equivalent |
| `test_is_content_junk_negative` | `content junk negative case` | Equivalent |
| `test_find_active_parent_hit` | `findActiveParent hit` | Equivalent |
| `test_find_active_parent_miss` | `findActiveParent miss` | Equivalent |
| `test_bump_parent_score_more_extreme` | `bumpParentScore extreme update` | Equivalent |
| `test_bump_parent_score_less_extreme_noop` | `bumpParentScore no-op` | Equivalent |
| `test_import_config` | Nuxt server module loading | Non-1:1: Nuxt replaces Python import |
| `test_import_db` | database module loading | Equivalent |
| `test_import_engine_package` | engine module loading | Non-1:1: TypeScript module graph |
| `test_import_engine_submodules` | engine submodule loading | Equivalent |
| `test_engine_py_thin_entry` | engine plugin startup | Non-1:1: Nitro lifecycle replaces Python entry |
| `test_import_api_server` | Nitro API handler loading | Non-1:1: h3 replaces FastAPI |
| `test_import_realtime_filter` | realtime filter module loading | Equivalent |
| `test_import_market_snapshot` | snapshot module loading | Equivalent |
| `test_l1_junk_keyword` | `l1Classify` junk keyword | Equivalent |
| `test_l1_junk_english_keyword` | `l1Classify` English junk keyword | Equivalent |
| `test_l1_core_keyword` | `l1Classify` core keyword | Equivalent |
| `test_l1_core_fomc` | `l1Classify` FOMC keyword | Equivalent |
| `test_l1_uncertain_returns_none` | `l1Classify` uncertain result | Equivalent |
| `test_evaluate_news_l1_junk` | `evaluateNews` junk path | Equivalent |
| `test_evaluate_news_l1_core` | `evaluateNews` core path | Equivalent |
| Python forward/snapshot/ingest extensions | `forwardParity.test.ts`, `engineParity.test.ts` | Additional TS coverage |

The import tests cannot be literally 1:1 because the migrated application has one
Nuxt/Nitro process rather than Python's importable FastAPI entry point. Their
behavioral replacement is startup and handler loading under Nitro.
