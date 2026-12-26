#!/usr/bin/env node
// scripts/checks/check-tests-tracked.mjs v3.23.39
// 测试文件入库防漏门禁：仓库磁盘上的测试类文件（测试代码 / 测试辅助 / 测试配置）必须全部被 git 跟踪。
// 背景：v3.23.20 把 `**/__tests__/`、`**/*.test.*`、`e2e/` 等加入 .gitignore，新建测试默认被省略，
// 本地 85 套件而 CI 仅 83 套件，check-doc-facts 失败并阻断 Deploy/Release（v3.23.38 实测）。
// v3.23.39 撤销该忽略块，并以本脚本在本地 verify:local 与 CI lint job 巡检未入库测试。
// 用法：node scripts/checks/check-tests-tracked.mjs
// 退出码：0 通过；1 存在未跟踪或被忽略的测试类文件（或 git 不可用）
import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

// 构建 / 依赖 / 临时产物目录：其内文件不属于仓库测试资产
const SKIP_DIRS = new Set([
  'node_modules', '.git', '.next', '.tmp', 'coverage', 'test-results',
  'playwright-report', 'reports', '.vercel', 'dist', '.workbuddy', '.codebuddy',
]);

// 测试类判定：文件名后缀 或 位于测试目录内
const TEST_FILE = /\.(test|spec|bench)\.[cm]?[jt]sx?$/;
const TEST_DIRS = new Set(['__tests__', 'test-utils', '__snapshots__', 'e2e']);
// 测试配置（vitest / playwright 配置）同属测试资产
const TEST_CONFIG = /^(vitest|playwright)[^/]*\.config\.[cm]?[jt]s$/;

const collect = (dir, out) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const abs = join(dir, entry.name);
    if (entry.isDirectory()) {
      collect(abs, out);
      continue;
    }
    const rel = relative(ROOT, abs).split('\\').join('/');
    const inTestDir = rel.split('/').slice(0, -1).some((seg) => TEST_DIRS.has(seg));
    if (TEST_FILE.test(entry.name) || TEST_CONFIG.test(entry.name) || inTestDir) out.push(rel);
  }
};

const git = (args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });

let tracked;
try {
  tracked = new Set(git(['ls-files', '-z']).split('\0').filter(Boolean));
} catch (error) {
  console.error(`✗ 测试文件入库巡检失败：无法执行 git ls-files（${error instanceof Error ? error.message : String(error)}）`);
  process.exit(1);
}

const onDisk = [];
collect(ROOT, onDisk);
const untracked = onDisk.filter((rel) => !tracked.has(rel));

if (untracked.length) {
  console.error(`✗ 测试文件入库巡检失败：${untracked.length} 个测试类文件未入库（被 .gitignore 忽略或未 git add）`);
  for (const rel of untracked) {
    let hint = '';
    try {
      hint = git(['check-ignore', '-v', '--no-index', '--', rel]).trim();
    } catch { /* 未被忽略，仅未 git add */ }
    console.error(`  - ${rel}${hint ? ` ← ${hint}` : ''}`);
  }
  console.error('测试代码 / 辅助 / 配置必须随仓库入库（.gitignore 不得忽略测试类文件），否则 CI 套件数会少于本地。');
  process.exit(1);
}

const sourceTests = onDisk.filter((rel) => TEST_FILE.test(rel)).length;
console.log(`✓ 测试文件入库巡检通过：磁盘 ${onDisk.length} 个测试类文件（其中测试/基准 ${sourceTests} 个）全部被 git 跟踪`);
process.exit(0);
