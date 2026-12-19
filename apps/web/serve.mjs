import { pairing } from './server/pairing.mjs';
// 静态文件服务器：serve dist/（视觉回归与本地预览用，避免 vite preview 再次加载配置文件）。
import { relay } from './server/relay.mjs';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(root, 'dist');
const connect = process.argv.includes('--connect');
const port = Number(process.env.PORT || (connect ? 4177 : 4173));
const types = {
  '.pdf': 'application/pdf',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
  '.json': 'application/json',
};

// 保留默认静态预览。联调需显式启动，仅监听本机。
const simulate = process.argv.includes('--simulate');
const enabled = simulate || process.argv.includes('--device');
const host = '127.0.0.1';
const ip = simulate ? '192.168.0.7' : process.env.EDGITALK_IP;
const pin = simulate ? '012345' : process.env.EDGITALK_PIN;
if (enabled && !pin) throw new Error('请配置 EDGITALK_PIN');
const mock = simulate ? await (await import('./server/simulator.mjs')).simulator(ip, pin) : null;
const site = 'http://' + host + ':' + port;
const pair = pairing(site, mock?.port, connect);
const api = enabled ? relay(ip, site, pin, mock?.port) : null;

http
  .createServer((req, res) => {
    if (req.url.startsWith('/api/edgitalk/')) {
      const reject = () => res.writeHead(404).end();
      if ((connect || enabled) && (req.url === '/api/edgitalk/pair' || req.url === '/api/edgitalk/disconnect' ||
          req.headers['x-device-session'] || req.method === 'OPTIONS')) return pair(req, res, reject);
      if (!api) return reject();
      // 仅模拟进程提供命令行控制接口，无外部设备请求。
      if (mock && req.url.startsWith('/api/edgitalk/sim/')) {
        if (req.method !== 'POST' || req.headers.host !== host + ':' + port ||
            req.headers['x-simulator'] !== '1' || req.headers.origin) return reject();
        const url = new URL(req.url, site);
        if (url.pathname === '/api/edgitalk/sim/confirm') {
          if (!mock.confirm(url.searchParams.get('time'))) return res.writeHead(400).end();
        } else if (url.pathname !== '/api/edgitalk/sim/state') return reject();
        return res.writeHead(200, {'Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify(mock.inspect()));
      }
      return api(req,res,reject);
    }
    let p = path.join(dist, decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname));
    if (p.endsWith('/') || !path.extname(p)) p = path.join(p, 'index.html');
    fs.readFile(p, (err, data) => {
      if (err) {
        res.writeHead(404);
        res.end('not found');
        return;
      }
      if (enabled && path.basename(p)==='index.html' && !new URL(req.url,'http://x').searchParams.has('demo')) {
        res.setHeader('Cache-Control','no-store');
        data = data.toString().replace('<html ', '<html data-edgitalk="' + (simulate?'sim':'device') + '" ');
      }
      res.writeHead(200, { 'content-type': types[path.extname(p).toLowerCase()] || 'application/octet-stream' });
      res.end(data);
    });
  })
  .listen(port, enabled || connect ? host : undefined, () => console.log(connect ? '配对服务 '+site : enabled ? (simulate?'模拟设备 ':'开发板 ')+site : 'serving dist on http://localhost:' + port));
