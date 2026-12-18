#!/usr/bin/env node
/**
 * 药安心 · 参考截图生成脚本（视觉回归基准图）
 *
 * 一次性生成 18 张参考截图：
 *   9 个演示状态 × { phone, desktop } = 18 张 PNG
 *   `<state>-phone.png` 与 `<state>-desktop.png`，输出到本脚本同级的 `reference/` 目录。
 *
 * 用法：
 *   cd apps/web
 *   npx playwright install chromium          # 首次：安装浏览器
 *   node e2e/capture-reference.mjs           # 生成全部 18 张图
 *
 * 可选环境变量：
 *   YA_PROTOTYPE_DIR  原型预览目录（默认写死为本机路径，含撇号 "Mio's Forms"）
 *   PLAYWRIGHT_BROWSERS_PATH  浏览器缓存目录；在无权限写 ~/Library/Caches 的沙箱环境里，
 *                             请先用 `PLAYWRIGHT_BROWSERS_PATH=<dir> npx playwright install chromium`
 *                             再以同名变量运行本脚本。
 *
 * 说明：
 *   - HTML 路径含撇号，一律用 Node 的 pathToFileURL() 构造 file:// URL，不手写字符串。
 *   - 页面会联网加载 Google Fonts（Inter + Noto Sans SC）；字体加载失败不中断，只在结果中记录警告。
 *   - 截图参数（等待时间 / 尺寸 / 命名）全部写成常量，供后续回归复读。
 */

import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import { chromium } from 'playwright';

// ---------------------------------------------------------------------------
// 常量：路径与命名
// ---------------------------------------------------------------------------
const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = path.join(SCRIPT_DIR, 'reference');

const PROTOTYPE_DIR =
  process.env.YA_PROTOTYPE_DIR ??
  "/Users/pattern/Documents/Mio's Forms/Hack_Med/yaoanxin-prototype-export/preview";

// 9 个演示状态（对应页面 ?demo=<state>）
const STATES = [
  'normal',
  'review',
  'alert',
  'lowbat',
  'stop',
  'scan',
  'add',
  'report',
  'settings',
];

// ---------------------------------------------------------------------------
// 常量：各状态稳定等待时间（页面 load 之后，ms）
// ---------------------------------------------------------------------------
const WAIT_MS = {
  normal: 1500,
  review: 1500,
  alert: 1500,
  lowbat: 1500,
  stop: 1500,
  settings: 1500,
  report: 1500,
  scan: 3200, // 取景框 2.6s 自动识别后进入「确认药品」
  add: 7500, // AI 推理 7 步 × 0.85s ≈ 6s 后进入「已生效」
};

// ---------------------------------------------------------------------------
// 常量：设备截图参数
// ---------------------------------------------------------------------------
const DEVICE_SCALE_FACTOR = 1;

const DEVICES = {
  phone: {
    html: 'app-phone.html',
    viewport: { width: 390, height: 844 },
    fullPage: false, // 只截视口
  },
  desktop: {
    html: 'app-desktop.html',
    viewport: { width: 1440, height: 1600 },
    fullPage: true, // 截整页
  },
};

const NETWORK_IDLE_TIMEOUT_MS = 15000;
const GOTO_TIMEOUT_MS = 60000;

// headless 模式使用完整 Chromium（new headless），而非默认的 chromium-headless-shell：
// 后者在本环境里 Page.captureScreenshot 会永久挂起（连纯色页面也超时）。
// `npx playwright install chromium` 会同时安装两个二进制，channel 'chromium' 指向完整版。
const LAUNCH_OPTS = { headless: true, channel: 'chromium' };

// ---------------------------------------------------------------------------
// 工具
// ---------------------------------------------------------------------------
function buildUrl(htmlFile, state) {
  const fileUrl = pathToFileURL(path.join(PROTOTYPE_DIR, htmlFile));
  const url = new URL(fileUrl.href);
  url.searchParams.set('demo', state);
  return url.toString();
}

function attachListeners(page, issues) {
  page.on('requestfailed', (req) => {
    const u = req.url();
    const why = req.failure()?.errorText ?? 'unknown';
    if (/fonts\.(googleapis|gstatic)\.com/.test(u)) {
      issues.push(`[font] request failed: ${u} (${why})`);
    } else {
      issues.push(`[request] failed: ${u} (${why})`);
    }
  });
  page.on('response', (res) => {
    if (res.status() >= 400) {
      issues.push(`[http ${res.status()}] ${res.url()}`);
    }
  });
  page.on('console', (msg) => {
    if (msg.type() === 'error') issues.push(`[console.error] ${msg.text()}`);
  });
  page.on('pageerror', (err) => issues.push(`[pageerror] ${err.message}`));
}

// ---------------------------------------------------------------------------
// 主流程
// ---------------------------------------------------------------------------
async function main() {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });

  const browser = await chromium.launch(LAUNCH_OPTS);

  const contexts = {};
  for (const [name, dev] of Object.entries(DEVICES)) {
    contexts[name] = await browser.newContext({
      viewport: dev.viewport,
      deviceScaleFactor: DEVICE_SCALE_FACTOR,
    });
  }

  const issues = [];
  const results = [];

  try {
    for (const state of STATES) {
      for (const [name, dev] of Object.entries(DEVICES)) {
        const page = await contexts[name].newPage();
        attachListeners(page, issues);

        const url = buildUrl(dev.html, state);
        await page.goto(url, { waitUntil: 'load', timeout: GOTO_TIMEOUT_MS });

        // 等待网络空闲（覆盖 Google Fonts 加载），失败不中断
        await page
          .waitForLoadState('networkidle', { timeout: NETWORK_IDLE_TIMEOUT_MS })
          .catch(() => {
            issues.push(
              `[warn] ${state}-${name}: networkidle 未在 ${NETWORK_IDLE_TIMEOUT_MS}ms 内到达，继续截图`
            );
          });

        // 稳定延迟（各状态不同）
        const waitMs = WAIT_MS[state];
        await page.waitForTimeout(waitMs);

        const outPath = path.join(OUTPUT_DIR, `${state}-${name}.png`);
        await page.screenshot({ path: outPath, fullPage: dev.fullPage });

        const { size } = fs.statSync(outPath);
        results.push({ file: path.basename(outPath), path: outPath, bytes: size });

        console.log(
          `✓ ${state}-${name}\tviewport=${dev.viewport.width}×${dev.viewport.height}\t` +
            `fullPage=${dev.fullPage}\twait=${waitMs}ms\t${size} B`
        );

        await page.close();
      }
    }
  } finally {
    await browser.close();
  }

  console.log('\n=== 汇总 ===');
  console.log(`生成 ${results.length} 张截图 → ${OUTPUT_DIR}`);
  for (const r of results) {
    console.log(`${r.file}\t${r.bytes}`);
  }
  if (issues.length) {
    console.log('\n=== 警告 / 错误 ===');
    for (const it of issues) console.log(it);
  } else {
    console.log('\n无字体加载失败等警告。');
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
