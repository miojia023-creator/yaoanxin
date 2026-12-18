#!/usr/bin/env node
// 药安心 · 实际实现截图（视觉回归对比用），与 capture-reference.mjs 同参数，
// 但目标是本地静态服务器 http://localhost:4173/?demo=<state>。
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import { chromium } from 'playwright';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = path.join(SCRIPT_DIR, 'actual');
const BASE_URL = process.env.YA_BASE_URL ?? 'http://localhost:4173/';

const STATES = ['normal', 'review', 'alert', 'lowbat', 'stop', 'scan', 'add', 'report', 'settings'];
const WAIT_MS = { normal: 1500, review: 1500, alert: 1500, lowbat: 1500, stop: 1500, settings: 1500, report: 1500, scan: 3200, add: 7500 };
const DEVICES = {
  phone: { viewport: { width: 390, height: 844 }, fullPage: false },
  desktop: { viewport: { width: 1440, height: 1600 }, fullPage: true },
};
const NETWORK_IDLE_TIMEOUT_MS = 15000;
const GOTO_TIMEOUT_MS = 60000;
const LAUNCH_OPTS = { headless: true, channel: 'chromium' };

function attachListeners(page, issues) {
  page.on('requestfailed', (req) => issues.push(`[request failed] ${req.url()} (${req.failure()?.errorText ?? 'unknown'})`));
  page.on('response', (res) => { if (res.status() >= 400) issues.push(`[http ${res.status()}] ${res.url()}`); });
  page.on('console', (msg) => { if (msg.type() === 'error') issues.push(`[console.error] ${msg.text()}`); });
  page.on('pageerror', (err) => issues.push(`[pageerror] ${err.message}`));
}

async function main() {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  const browser = await chromium.launch(LAUNCH_OPTS);
  const contexts = {};
  for (const [name, dev] of Object.entries(DEVICES)) {
    contexts[name] = await browser.newContext({ viewport: dev.viewport, deviceScaleFactor: 1 });
  }
  const issues = [];
  const results = [];
  try {
    for (const state of STATES) {
      for (const [name, dev] of Object.entries(DEVICES)) {
        const page = await contexts[name].newPage();
        attachListeners(page, issues);
        const url = new URL(BASE_URL);
        url.searchParams.set('demo', state);
        await page.goto(url.toString(), { waitUntil: 'load', timeout: GOTO_TIMEOUT_MS });
        await page.waitForLoadState('networkidle', { timeout: NETWORK_IDLE_TIMEOUT_MS }).catch(() => issues.push(`[warn] ${state}-${name}: networkidle timeout`));
        await page.waitForTimeout(WAIT_MS[state]);
        const outPath = path.join(OUTPUT_DIR, `${state}-${name}.png`);
        await page.screenshot({ path: outPath, fullPage: dev.fullPage });
        const { size } = fs.statSync(outPath);
        results.push({ file: path.basename(outPath), bytes: size });
        console.log(`✓ ${state}-${name}\t${size} B`);
        await page.close();
      }
    }
  } finally {
    await browser.close();
  }
  console.log(`\n生成 ${results.length} 张 → ${OUTPUT_DIR}`);
  if (issues.length) { console.log('\n=== 警告 ==='); for (const it of issues) console.log(it); }
}

main().catch((err) => { console.error(err); process.exit(1); });
