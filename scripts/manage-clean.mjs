#!/usr/bin/env node
// scripts/manage-clean.mjs v3.23.45
// 根目录生成产物清理工具（npm run clean）：删除可重建的构建 / 测试产物目录，
// 避免 .next / coverage / test-results 长期堆在仓库根目录（本轮根目录精简配套，CHORE-CLEAN-01）。
// 仅允许清理固定白名单目录（不接受命令行路径参数，防止误删源码目录）。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(import.meta.url), '..', '..');
// 固定白名单：.next 为构建产物；coverage / test-results 为 v3.23.45 前的历史输出位置，
// 保留清理以兼容旧版本残留（v3.23.45 起测试产物默认输出到 .tmp/）。
const TARGETS = ['.next', 'coverage', 'test-results'];

let failures = 0;
for (const name of TARGETS) {
  const abs = path.join(ROOT, name);
  try {
    if (!fs.existsSync(abs)) {
      console.log(`- ${name}: 不存在，跳过`);
      continue;
    }
    fs.rmSync(abs, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
    console.log(`✓ 已删除 ${name}/`);
  } catch (err) {
    failures += 1;
    console.error(`✗ 删除 ${name}/ 失败: ${err.message}`);
  }
}
if (failures) process.exit(1);
console.log('清理完成（.next / coverage / test-results）');
