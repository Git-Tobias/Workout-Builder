import { svelte } from '@sveltejs/vite-plugin-svelte';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';

// GitHub Pages liefert die App unter /Workout-Builder/ aus (E-029).
export default defineConfig({
  base: '/Workout-Builder/',
  plugins: [
    svelte(),
    // Installierbar wie eine App und offline nutzbar (E-030, E-124). Updates greifen erst, wenn kein Workout läuft (main.ts).
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      includeAssets: ['icons/apple-touch-icon.png'],
      manifest: {
        name: 'MetCon Buddy',
        short_name: 'MetCon Buddy',
        lang: 'de',
        description: 'MetCons bauen und mit Timer durchführen.',
        display: 'standalone',
        orientation: 'any',
        background_color: '#F4F4F0',
        theme_color: '#3D3FF5',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: { globPatterns: ['**/*.{js,css,html,woff2,png,svg,webmanifest}'] },
    }),
  ],
  build: { target: 'es2022', sourcemap: true },
  test: { include: ['tests/{core,adapters,app}/**/*.test.ts'], environment: 'node' },
});
