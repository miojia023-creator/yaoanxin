// 构建脚本：用 vite 编程接口（configFile: false）绕过 vite.config.ts 的 esbuild 打包。
// 原因：本机沙箱下 esbuild 原生二进制「写文件」会挂起（transform 与 stdout 正常），
// 而 vite 加载配置文件会走 esbuild build(write:true) 写临时文件，导致 vite build/dev 卡住。
// 用 configFile: false 后，esbuild 仅做内存 transform / 压缩，rollup 经 Node fs 写产物，构建正常。
import { build } from 'vite';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.dirname(fileURLToPath(import.meta.url));

await build({
  configFile: false,
  root,
  base: '',
  resolve: {
    alias: {
      '@': path.resolve(root, 'src'),
      '@yaoanxin/rules': path.resolve(root, '../../packages/rules/src/index.ts'),
    },
  },
  build: { outDir: 'dist' },
  logLevel: 'info',
});
