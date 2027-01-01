import { defineConfig } from 'vitest/config';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  build: { target: 'es2022' },
  test: { include: ['tests/**/*.test.ts'], setupFiles: ['tests/setup.ts'], pool: 'threads', maxWorkers: '100%' },
  plugins: [
    VitePWA({
      // Uma versão nova é baixada em segundo plano e vale na próxima abertura;
      // nunca recarrega a página no meio do jogo.
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      manifest: {
        name: 'Troven',
        short_name: 'Troven',
        description: 'Um pinguim num mundo vivo',
        lang: 'pt-BR',
        start_url: '/',
        display: 'fullscreen',
        orientation: 'landscape',
        background_color: '#0d0b14',
        theme_color: '#0d0b14',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: { globPatterns: ['**/*.{js,css,html,png,wav,mp3}'] },
    }),
  ],
});
