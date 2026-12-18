// 共享 CLI 封装：所有 db 脚本经此调用 atomhouse.mjs。
import { execFileSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';

export const CLI =
  process.env.ATOMHOUSE_CLI ||
  path.join(os.homedir(), '.dsh', 'skills', 'atomhouse', 'scripts', 'atomhouse.mjs');

export const BASE = process.env.ATOMHOUSE_BASE_URL || 'https://atomhouse.cn';
export const WS = process.env.ATOMHOUSE_WS || 'n1vhmn9n';
export const APP = process.env.ATOMHOUSE_APP || 'med';

export function cli(args) {
  return execFileSync('node', [CLI, ...args], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  }).trim();
}

export function cliJson(args) {
  const out = cli(args);
  if (!out) return null;
  try {
    return JSON.parse(out);
  } catch {
    return out;
  }
}

// 针对当前 app 的通用参数前缀
export function appArgs(extra = []) {
  return [...extra, '-w', WS, '-a', APP];
}
