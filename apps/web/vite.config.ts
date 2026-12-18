import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

// PWA Service Worker（vite-plugin-pwa + Serwist）在阶段 5 接入：
// 当前阶段 0/1 只需 manifest + 图标（public/manifest.webmanifest + public/icons/）。
// 注意：本机工作目录含撇号（"Mio's Forms"）会导致 workbox-build 默认模板生成 SW 失败，
// 阶段 5 接入时用相对路径 / 自定义 sw 模板规避。
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  build: {
    outDir: 'dist',
  },
  base: '',
});
