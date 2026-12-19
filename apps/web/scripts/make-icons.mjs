// 生成药安心 App 图标：吉祥物「安心胶囊」居中 + 品牌色背景。
// 用法（在 apps/web 下）：PLAYWRIGHT_BROWSERS_PATH="<browsers>" node scripts/make-icons.mjs
import { chromium } from 'playwright';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.dirname(fileURLToPath(import.meta.url)); // apps/web/scripts
const publicDir = path.resolve(root, '../public');
const mascot = readFileSync(path.join(publicDir, 'mascot.svg'), 'utf8');

async function render(size) {
  const s = Math.round(size * 0.56);
  const html = `<!doctype html><html><head><style>
    body{margin:0}
    .box{width:${size}px;height:${size}px;background:linear-gradient(160deg,#0B2D5E 0%,#123a7a 55%,#0A6CDB 100%);display:flex;align-items:center;justify-content:center}
    .box svg{width:${s}px;height:${Math.round(s * 1.2)}px}
  </style></head><body><div class="box">${mascot}</div></body></html>`;
  const browser = await chromium.launch({ channel: 'chromium', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
    await page.setContent(html, { waitUntil: 'load' });
    const buf = await page.screenshot({ type: 'png' });
    return buf;
  } finally {
    await browser.close();
  }
}

for (const size of [512, 192, 180]) {
  const buf = await render(size);
  writeFileSync(path.join(publicDir, 'icons', `app-icon-${size}.png`), buf);
  console.log(`✓ app-icon-${size}.png (${buf.length} bytes)`);
}
console.log('完成：public/icons 下的图标已替换为药安心品牌图标');
