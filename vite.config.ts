import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ mode }) => {
  const pages = mode === 'pages';
  const base = pages ? '/frontend_cargo_analize/' : '/';
  return {
    base,
    server: {
      watch:{ignored:['**/dist-native/**','**/native/public/models/**','**/src-tauri/target/**']},
      host: mode === 'lan' ? '0.0.0.0' : '127.0.0.1',
      port: 5173, strictPort: true,
      https: mode === 'lan' ? {
        key: readFileSync('certs/server.key'),
        cert: readFileSync('certs/server.crt'),
      } : undefined,
      fs: { deny: ['**/certs/**', '**/.env*', '**/.git/**', '**/*.{pem,key}'] },
      proxy: {
        '/api': {
          target: 'http://127.0.0.1:8189',
          headers: { 'X-Forwarded-Proto': mode === 'lan' ? 'https' : 'http' },
        },
        '/s3': {
          target: 'http://127.0.0.1:9100', changeOrigin: true,
          rewrite: path => path.replace(/^\/s3/, ''),
        },
      },
    },
    plugins: pages ? [VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'WOLFF — Каталог грузов', short_name: 'WOLFF',
        lang: 'ru', start_url: base + '#/catalog', scope: base,
        display: 'standalone', theme_color: '#ffffff', background_color: '#ffffff',
        icons: [192, 512].map(size => ({
          src: base + 'wolff-' + size + '.png', sizes: size + 'x' + size,
          type: 'image/png', purpose: 'any maskable',
        })),
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,jpg,mp4,webmanifest}'],
        maximumFileSizeToCacheInBytes: 6000000,
        navigateFallback: base + 'index.html',
        navigateFallbackAllowlist: [/^\/frontend_cargo_analize\//],
      },
    })] : [],
  };
});


