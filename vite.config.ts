import { defineConfig } from 'vitest/config';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  build: { target: 'es2022', chunkSizeWarningLimit: 900 },
  worker: { format: 'es' },
  test: { include: ['tests/**/*.test.ts'] },
  plugins: [
    VitePWA({
      // Uma versão nova é baixada em segundo plano e vale na próxima abertura;
      // nunca recarrega a página no meio do jogo.
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      manifest: {
        name: 'Troven',
        short_name: 'Troven',
        description: 'RPG voxel de exploração',
        lang: 'pt-BR',
        start_url: '/',
        display: 'fullscreen',
        orientation: 'landscape',
        background_color: '#8ecbf0',
        theme_color: '#8ecbf0',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,svg,glb,vox,mp3,m4a}'],
        maximumFileSizeToCacheInBytes: 20 * 1024 * 1024,
      },
    }),
  ],
});
