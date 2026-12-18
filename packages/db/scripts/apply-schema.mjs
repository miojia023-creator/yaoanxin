#!/usr/bin/env node
// 建表脚本（幂等）：读 schema.json，对 med App 缺失的表执行 table create。
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { cliJson, appArgs } from './_cli.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const schema = JSON.parse(readFileSync(path.join(__dirname, '..', 'schema.json'), 'utf8'));

const existing = cliJson(appArgs(['table', 'list'])) || { tables: [] };
const existingNames = new Set((existing.tables || []).map((t) => t.name));

let created = 0;
for (const table of schema.tables) {
  if (existingNames.has(table.name)) {
    console.log(`✓ 已存在 ${table.name}`);
    continue;
  }
  const columns = JSON.stringify(table.columns);
  const args = appArgs(['table', 'create', table.name, '--columns', columns, '--primary-key', table.primaryKey.join(',')]);
  const out = cliJson(args);
  console.log(`✓ 建表 ${table.name} →`, JSON.stringify(out));
  created += 1;
}
console.log(`完成：新建 ${created} 张表，共 ${schema.tables.length} 张。`);
