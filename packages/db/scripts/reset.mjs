#!/usr/bin/env node
// 重置演示数据到初始态：删全部表 → 重建 → 重灌种子（幂等回到「正常已服」开局）。
// 用法：node packages/db/scripts/reset.mjs
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cliJson, appArgs } from './_cli.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const schema = JSON.parse(readFileSync(path.join(__dirname, '..', 'schema.json'), 'utf8'));

// 1. 删全部表（倒序，先删有依赖语义的后建表）
for (const t of [...schema.tables].reverse()) {
  const out = cliJson(appArgs(['table', 'drop', t.name, '--confirm', t.name]));
  console.log('✓ 删除表', t.name, '→', JSON.stringify(out));
}

// 2. 重建表
console.log('\n重建表…');
execFileSync('node', [path.join(__dirname, 'apply-schema.mjs')], { stdio: 'inherit' });

// 3. 重灌种子
console.log('\n重灌种子…');
execFileSync('node', [path.join(__dirname, 'seed.mjs')], { stdio: 'inherit' });

console.log('\n完成：演示数据已重置到初始「正常已服」态。');
