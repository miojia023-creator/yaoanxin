#!/usr/bin/env node
// 视觉回归对比：reference/ vs actual/，逐像素比较，阈值 ≤1% 通过。
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const REF = path.join(DIR, 'reference');
const ACT = path.join(DIR, 'actual');
const STATES = ['normal', 'review', 'alert', 'lowbat', 'stop', 'scan', 'add', 'report', 'settings'];
const DEVICES = ['phone', 'desktop'];
const THRESHOLD = 0.1;
const MAX_RATIO = 0.01; // 1%

function readPng(p) { return PNG.sync.read(fs.readFileSync(p)); }

const rows = [];
let pass = true;
for (const state of STATES) {
  for (const dev of DEVICES) {
    const name = `${state}-${dev}`;
    const ref = readPng(path.join(REF, `${name}.png`));
    const act = readPng(path.join(ACT, `${name}.png`));
    const w = Math.min(ref.width, act.width);
    const h = Math.min(ref.height, act.height);
    const sizeNote = w === ref.width && h === ref.height && w === act.width && h === act.height ? '' : `  [尺寸: ref ${ref.width}×${ref.height} vs act ${act.width}×${act.height}]`;
    const r = Buffer.alloc(w * h * 4);
    const a = Buffer.alloc(w * h * 4);
    for (let y = 0; y < h; y++) {
      ref.data.copy(r, y * w * 4, y * ref.width * 4, y * ref.width * 4 + w * 4);
      act.data.copy(a, y * w * 4, y * act.width * 4, y * act.width * 4 + w * 4);
    }
    const diff = new PNG({ width: w, height: h });
    const mismatched = pixelmatch(r, a, diff.data, w, h, { threshold: THRESHOLD, includeAA: true });
    const ratio = mismatched / (w * h);
    const ok = ratio <= MAX_RATIO;
    if (!ok) pass = false;
    rows.push({ name, ratio, ok, sizeNote });
    console.log(`${ok ? '✓' : '✗'} ${name}\t差异 ${(ratio * 100).toFixed(3)}%${sizeNote}`);
  }
}
const avg = rows.reduce((s, r) => s + r.ratio, 0) / rows.length;
console.log(`\n平均像素差 ${(avg * 100).toFixed(3)}% · ${pass ? '全部 ≤1% 通过 ✓' : '存在 >1% 未通过 ✗'}`);
process.exit(pass ? 0 : 1);
