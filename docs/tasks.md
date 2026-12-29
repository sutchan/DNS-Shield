# 项目任务清单（未完成任务唯一来源 + 实时指标）

> **本文件是项目「未完成任务」与「实时指标」的唯一来源（Single Source of Truth）**。
> 已完成任务条目、历轮变更详情与开发进度全景已归档至 [tasks-done.md](./tasks-done.md)（含全部 T-P0/P1/P2/P3/P4 结构化任务、专项整改、验收标准与诊断证据、完成度快照），本文件不再重复维护已完成条目与历史叙述，避免两处口径漂移。
> 规则固化见 [SPEC.md §5.3 任务记录规范](./SPEC.md)。
> **本次同步时间戳：2026-12-28T16:50:00+08:00**。历轮进度更新日志与已闭环遗留疑问/审计结论已完整归档至 [tasks-done.md](./tasks-done.md) §二十七（`UI-DOC-CLEAN-01`）；v3.23.39 的 `REL-SYNC-01` / `DOC-HEADER-01` / `TEST-TRACK-01` / `ONLINE-FOOTER-01` 归档至 §二十八；`REL-ONLINE-01`（发版后自动线上巡检）归档至 §二十九；`UI-ALIGN-01`（左右编辑框对称修复）归档至 §三十；`REVIEW-01`（项目审查整改）归档至 §三十一；`PERF-ADGUARD-01`（AdGuard 清单加载卡死修复）归档至 §三十二；`CHORE-CLEAN-01`（根目录精简与 clean 脚本）归档至 §三十三；`CHORE-ROOT-02`（验证产物重定向与 PROMPT 迁移）归档至 §三十四；`DOC-CODE-SLIM-01`（文档精简与冗余清理）归档至 §三十五；`UI-SETTINGS-DESIGN-01`（设置弹窗 UI 优化）归档至 §三十六；`UI-P0-DESIGN-01`（首页 UI 三项优化 + 根目录 P0 缓存清理）归档至 §三十七；`REVIEW-02`（项目审查与 OpenWrt 控制器 P1 修复）归档至 §三十八；本轮 `DATA-NOTE-01`（内置数据源头注瘦身）归档至 §三十九；本文件仅保留未完成任务、实时指标与维护/发布清单，不再维护历史进度叙述。

> 最后审查：2026-12-28（与 package.json v3.23.50 对齐；实时指标见 §一，未完成任务见 §二，历轮详情见 [tasks-done.md](./tasks-done.md)） · 文档集版本：v3.23.50
> 维护团队：Sut / ArcesTeam

### 当前状态速览（替代 `docs/STATE.md`，本项目不另建状态文档）

- **上轮停在**：v3.23.50 内置数据源头注瘦身（`DATA-NOTE-01`）——`public/domains.txt` 前 5 行注释压缩至 29–44 显示列，窄屏输入编辑器不再折行，数据行与总行数（912 行）不变。此前 v3.23.49 项目审查与 OpenWrt 控制器 P1 加固（`REVIEW-02`）、v3.23.48 首页 UI 三项优化（`UI-P0-DESIGN-01`）均已归档。全量测试 86 套件 / 537 用例；未完成任务 0 项。
- **下一步**：§二 无未完成任务，无需接续；出现新需求先登记 §二，再按 `docs/PROMPT.md` 流程执行。
- **已知坑**：见 `docs/PROMPT.md`「本机环境注意」——默认 forks worker 异常用 `npm run verify:local`、构建清空 `NODE_OPTIONS`、3100 端口常被占用、Playwright 用系统 Chrome channel、`node_modules` 受损执行 `npm ci`、`npm warn cache-dir` 属非阻断。

---

## 一、实时指标

| 指标 | 实测值 | 取得方式 |
|---|---|---|
| 应用版本 | v3.23.50 | `package.json` version（权威源），2026-12-28 三源同步 |
| 输出格式数 | 12 种 | `src/types/formats.ts` 的 `ALL_FORMATS` |
| i18n 语言 / 键数 | 16 种 / 递归合计 **217** 键（`check:locales` 与 `scripts/locale-baseline.json` keyCount 口径） | `node scripts/checks/check-locales.mjs` 实跑「217 键」；早期 209 / 212 / 213 / 218 已过时 |
| 测试套件 / 用例 | **86 套件 / 537 用例**（2026-12-29 `vitest run --pool=vmForks` 实跑全绿，537/537） | `vitest run` 为权威计数，由 `scripts/checks/check-doc-facts.mjs` 从 `.tmp/vitest.json` 自动读取；本机 forks worker 异常时用 `--pool=vmForks` 等价复验；86/537（当前）+ e2e Playwright 20 条；86/536、86/535、85/525、83/521、83/513、82/504、80/494、80/490、76/471、68/446、67/439、67/433、66/426、66/425、65/422、61/381、59/376、57/364、54/349 为历史快照 |
| 覆盖率门禁 | 已生效且为真实值；v3.23.3 起含 `src/utils` + `src/hooks` + `src/browser` + `src/seo` 四层，全局门槛 **语句 80 / 分支 75 / 函数 85 / 行 80** 不变，并按 glob 加设 hooks 80/75/80/80、utils/browser/seo 各 85/85/85/85；`vitest.config.mts` 的 `coverage.include` 即统计分母（vitest 5 已删除 `all`），排除 `**/__tests__/**`、`*.test.ts` / `*.spec.ts` / `*.bench.ts` / `*.types.ts` / `src/test-utils/**` 与 Worker 基础设施（`useWorkerPool` / `useRuleWorker` / `ruleWorkerParallel` / `workerPoolFinalize`） | `vitest run --coverage`；2026-12-27 实测：全局语句 94.51 / 分支 88.42 / 函数 95.68 / 行 96.58；browser 94.77/91.33/89.79/97.38、hooks 92.85/81.23/96.42/96.53、seo 100/100/100/100、utils 95.58/91.93/96.81/96.31，四层门槛全达标 |
| 组件规模 | 顶层 **23** 个组件 `.tsx`（不含非组件脚本 `google-analytics.tsx`；含 `OutputPanel.parts.tsx` / `OutputPanel.formatSelect.tsx` / `SeoContent.tsx` / `SourceVirtualView.tsx` / `GuideModalHeader.tsx` / `SettingsProjectFields.tsx`）+ `OutputPanel.derived.ts` / `InputPanel.types.ts`，`ui/` 9 个 | `src/components/` 实测；v3.18.0 已清理 4 个孤儿组件；v3.23.43 新增 `SourceVirtualView.tsx`；v3.23.46 新增 `GuideModalHeader.tsx`；v3.23.47 新增 `SettingsProjectFields.tsx` |
| 源文件 >200 行 | **0 个**（2026-12-27 按真实换行数实扫 `src/` + `scripts/` + `e2e/` 含 `.css`，扫描范围自 v3.23.42 扩至 `e2e/` 与 `.css`） | `scripts/checks/check-doc-facts.mjs` 权威指标；T-REFACTOR-01 / v3.23.42 `REVIEW-01` 已拆分全部超行文件 |
| 静态门禁 | `sync-facts.mjs --check` **12 处**版本展示位 + 活跃文档头元数据（`文档集版本` / `与 package.json vX.Y.Z 对齐`，v3.23.42 增补 10 条对齐版本规则）与 package.json(3.23.48) 全一致；`check-locales.mjs` 16 语 / 217 递归键一致且与独立基线清单吻合；`check-openapi.mjs` 7 路径 / 7 操作通过；`check-root-clean.mjs` 根目录洁净；`check:container-ids` 42 个 tsx 文件的容器与交互元素均带语义化 kebab-case id 且无空/重复 id；`check:prototype-ids` 原型 194 个 id 无重复且 15 处引用有效；`check:category-index` 分类索引覆盖 495 个黑名单域名；`check:task-drift` 无第二份任务清单、无未登记 TODO/任务型表述；`check:tests-tracked` 磁盘 100 个测试类文件全部被 git 跟踪；`check:doc-facts` 86 套件 / 537 用例一致且超行扫描覆盖 `src/` + `scripts/` + `e2e/` 含 `.css`（0 个超行）；`check:online` 线上 `https://dns.appti.cn` 版本 / meta / 同排结构 / 数据一致（`release.yml` 发版后自动复核；推送后由 `release.yml` 自动复核，本地可用 `npm run check:online` 验证）；`tsc --noEmit` / `npm run lint` / `NODE_OPTIONS= npm run build`（7/7 静态页）/ `check:api-contract`（7 端点 200）全通过 | 2026-12-28 全部门禁实跑通过 |
| 无障碍门禁 | `npm run check:a11y` 已接入 CI build job：`e2e/a11y.spec.ts` 用 axe-core 扫描首页 / 关于页 / 设置弹窗 / 路由器脚本弹窗阻断 critical 违规；`e2e/visual.spec.ts` 计算样式视觉契约；`e2e/ui-regression.spec.ts`（9 条：布局/触控/口径/骨架/页脚同排）+ `e2e/symmetry.spec.ts`（1 条：左右编辑框对称，v3.23.42 自 ui-regression 拆出） | 2026-12-28 本机用系统 Chrome channel 复验 20/20 通过（`.tmp/playwright.chrome.config.ts` 临时配置，用完即删） |
| 拦截域名 | **877** 条（黑名单 645 + 白名单 232），2026-12-19 从 `316bebb` 恢复后实算 | `node scripts/generators/count-domains.mjs` 实跑；历史 127188 条（`af976b8` 聚合态）已失效，回退原因与恢复决策见 T-DATA-01；`origin/auto/aggregate-upstream` 上 7fac633 的 129348 条未合入主线，不采用 |

> **教训**：本文件中的数据型数字（键数 / 用例数 / 覆盖率 / 行数）历史上多次与实现脱节。修改前务必用脚本实算，禁止凭记忆书写。
> 2026-10-19 复核再次印证：键数、用例数、覆盖率三项均曾长期偏离真实值，且偏差方向不一致，说明凭旧记录继承数字必然失真。

---

## 二、待办任务（未完成，按优先级排序）

> **任务合计：0 项**（`DATA-NOTE-01` 内置数据源头注瘦身已于 2026-12-28 完成并归档至 [tasks-done.md](./tasks-done.md) §三十九；`REVIEW-02` 项目审查与 OpenWrt 控制器 P1 修复已于 2026-12-28 完成并归档至 [tasks-done.md](./tasks-done.md) §三十八；`UI-P0-DESIGN-01` 首页 UI 三项优化与根目录 P0 缓存清理已于 2026-12-28 完成并归档至 [tasks-done.md](./tasks-done.md) §三十七；`UI-SETTINGS-DESIGN-01` 设置弹窗 UI 优化已于 2026-12-28 完成并归档至 [tasks-done.md](./tasks-done.md) §三十六；`DOC-CODE-SLIM-01` 文档精简与冗余清理已于 2026-12-27 完成并归档至 [tasks-done.md](./tasks-done.md) §三十五；`CHORE-ROOT-02` 验证产物重定向与 PROMPT 迁移已于 2026-12-27 完成并归档至 [tasks-done.md](./tasks-done.md) §三十四；`CHORE-CLEAN-01` 根目录精简与 `npm run clean` 清理脚本已于 2026-12-27 完成并归档至 [tasks-done.md](./tasks-done.md) §三十三；`PERF-ADGUARD-01` AdGuard 清单加载卡死修复已于 2026-12-27 完成并归档至 [tasks-done.md](./tasks-done.md) §三十二；`REVIEW-01` 项目审查整改已于 2026-12-27 完成并归档至 [tasks-done.md](./tasks-done.md) §三十一；`UI-ALIGN-01` 左右编辑框对称修复已于 2026-12-27 完成并归档至 [tasks-done.md](./tasks-done.md) §三十；`REL-ONLINE-01` 发版后自动线上巡检已于 2026-12-26 完成并归档至 [tasks-done.md](./tasks-done.md) §二十九；`REL-SYNC-01` 发布同步与线上复核、`DOC-HEADER-01` 文档头与归档口径收口、`TEST-TRACK-01` 测试文件入库防漏治理、`ONLINE-FOOTER-01` 线上巡检覆盖页脚版本均已于 2026-12-26 完成并归档至 [tasks-done.md](./tasks-done.md) §二十八；UI-DOC-CLEAN-01 已于 2026-12-26 文档清洁完成并归档至 [tasks-done.md](./tasks-done.md) §二十七；UI-FOOTER-01 已于 2026-12-26 全门禁实跑通过并归档至 [tasks-done.md](./tasks-done.md) §二十六；UI-AUDIT-02 已于 2026-12-26 全门禁实跑通过并归档至 [tasks-done.md](./tasks-done.md) §二十五；UI-AUDIT-01 已于 2026-12-26 全门禁实跑通过并归档至 [tasks-done.md](./tasks-done.md) §二十四；T-STRUCT-01 已于 2026-12-24 全门禁实跑通过并归档至 [tasks-done.md](./tasks-done.md) §二十；此前 T-CI-01 / T-SEC-01 / T-DOC-03 / T-COMPAT-01 / T-PERF-01 / T-AUD-M02 / T-DOC-04 / T-REFACTOR-01 / T-AUD-M15 / T-FEAT-01 / T-A11Y-01 亦均已归档）。
> 若后续新增任务，每条仍须含「目标 / 责任人 / 计划完成时间（绝对日期）/ 影响范围 / 验收标准」。

> **唯一来源纪律**：任何位置的任务型表述（审计报告「修：」、优化方案 O-xx、FAQ「待评估/待验证」、源码 TODO 等）必须在本文件登记；原位置只保留证据与方案，不维护第二份状态（见 SPEC §5.3）。

---

## 三、日常维护清单

- [ ] 检查现有规则有效性
- [ ] 测试新广告域名
- [ ] 更新 `public/domains.txt` 原始域名
- [ ] 启动开发服务器：`npm run dev`（端口 3000，由 `package.json` 的 `next dev -p 3000 -H 0.0.0.0` 固定）
- [ ] 访问本地开发地址（http://localhost:3000）生成新规则
- [ ] 更新 `public/dnsmasq.conf`（或直接运行 `node scripts/generators/gen-format-files.mjs` 一次性重建全部格式）
- [ ] 更新 `public/hosts.txt`
- [ ] 更新 `public/adguard.txt`
- [ ] 更新 `public/whitelist.txt`

## 四、定期任务

- [ ] 每 2 周检查一次规则有效性
- [ ] 清理无效 / 过期域名
- [ ] 优化规则匹配效率
- [ ] 合并上游更新（AdGuard / EasyList / NeoHosts）— 现已由 `aggregate.yml` 每周自动聚合
- [ ] 检查并更新依赖版本
- [ ] 运行构建确保功能正常（`npm run build`）

## 五、版本发布清单

> 单一来源与派生关系：`package.json#version` 为唯一权威源；`next.config.js` 在构建期派生 `env.version`、`src/app/layout.tsx` 的 metadata / JSON-LD 不含版本号，二者均无需手改。仅被改动的源码文件同步头注释版本（禁止全仓批量刷写）。

- [ ] 递增版本号（SemVer）：`package.json` version（权威源）→ `package-lock.json` 根版本 → `src/config/version.ts` 的 `APP_VERSION` 与头注释
- [ ] 执行 `node scripts/sync-facts.mjs` 同步 12 处文档版本展示位（`README.md` 徽章/当前版本、`README.en.md` 徽章、`DEPLOYMENT.md`、SPEC、config.yaml、tasks.md、CHECKLIST），再执行 `node scripts/generators/gen-format-files.mjs` 重建 11 个格式产物头与分类索引（`public/` 禁止手改）
- [ ] 同步未纳入 `sync-facts` 的版本位：`docs/openapi.yaml` 的 `info.version`、本轮改动文件的头注释版本与 `CHANGELOG.md` 新增 `## [x.y.z]` 小节（分类 feat/fix/docs/...）
- [ ] 核对页脚版本号/build 编号展示（`Footer.tsx` 输出 `V{APP_VERSION}· build {NEXT_PUBLIC_BUILD_ID}`，2 位年，规范见 SPEC §8.1；页眉不得出现版本号）
- [ ] 本机复验：`npm run verify:local`（vmForks 覆盖测试 + `.tmp/vitest.json` 预生成 + `check:doc-facts` + lint + tsc），以及 `NODE_OPTIONS= npm run build` / `npm run check:api-contract` / `npm run check:a11y`
- [ ] 静态门禁：`node scripts/sync-facts.mjs --check` / `check-openapi` / `check-locales` / `check-security-headers` / `check-category-index` / `check-container-ids` / `check-task-drift` / `check-root-clean`（均在 `scripts/checks/`，逐项见 [CHECKLIST §门禁命令](./CHECKLIST.md#门禁命令提交前必跑)）
- [ ] 推送后由 `release.yml` 自动发布 GitHub Release：CI→Deploy 全绿后按 `package.json` 版本打 `vX.Y.Z` tag 并发布（tag 已存在则跳过，无需手动打 tag）
