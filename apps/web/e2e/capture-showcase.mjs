// 药安心 showcase 截图：手机视图（2x 高清）拍 5 个关键页面。
// 用法：先 `node apps/web/serve.mjs`（4173 端口），再 `node apps/web/e2e/capture-showcase.mjs`
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import { chromium } from 'playwright';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = path.resolve(SCRIPT_DIR, '../../../showcase-shots');
const BASE_URL = process.env.YA_BASE_URL ?? 'http://localhost:4173/';

const SHOTS = [
  { state: 'normal', wait: 1500, name: '01-today', caption: '今天 · 服药状态总览' },
  { state: 'alert', wait: 1500, name: '02-alert', caption: '高危漏服 · 家人告警' },
  { state: 'plan', wait: 1500, name: '03-plan', caption: '服药计划 · 分时段提醒' },
  { state: 'add', wait: 8000, name: '04-ai-schedule', caption: 'AI 排班 · 冲突与错峰处理' },
  { state: 'report', wait: 1500, name: '05-report', caption: '复诊报告 · 一页纸给医生' },
];

async function main() {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  const browser = await chromium.launch({ headless: true, channel: 'chromium' });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  for (const s of SHOTS) {
    const page = await ctx.newPage();
    const url = new URL(BASE_URL);
    url.searchParams.set('demo', s.state);
    await page.goto(url.toString(), { waitUntil: 'load' });
    await page.waitForLoadState('networkidle').catch(() => {});
    await page.waitForTimeout(s.wait);
    const out = path.join(OUTPUT_DIR, s.name + '.png');
    await page.screenshot({ path: out });
    console.log('✓ ' + s.name + ' · ' + s.caption);
    await page.close();
  }
  await browser.close();
  console.log('done → ' + OUTPUT_DIR);
}
main().catch((e) => { console.error(e); process.exit(1); });
