import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import type { Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';
import type { Version } from './src/app/version';

/** Content Security Policy (Doku 16): Die App lädt und spricht nur mit sich selbst. Nur im Build, weil der Entwicklungsserver mehr braucht. */
const policy = (inlineScripts: readonly string[]) =>
  [
    "default-src 'self'",
    // Das kleine Skript in index.html (E-230) ist nur mit genau diesem Inhalt erlaubt.
    `script-src 'self' ${inlineScripts.map((code) => `'sha256-${createHash('sha256').update(code).digest('base64')}'`).join(' ')}`,
    "img-src 'self' data:",
    "style-src 'self' 'unsafe-inline'", // Balken und Farben setzen ihre Maße als style-Attribut.
    // Nur der Player eines Videos, und erst nach dem Antippen (E-305).
    'frame-src https://www.youtube-nocookie.com',
    "object-src 'none'",
    "form-action 'none'", // Die App schickt nirgends ein Formular ab.
    "base-uri 'none'",
  ].join('; ');
const csp: Plugin = {
  name: 'csp',
  apply: 'build',
  transformIndexHtml: {
    order: 'post',
    handler: (html) => {
      const inline = [...html.matchAll(/<script>(.*?)<\/script>/gs)].map((m) => m[1] ?? '');
      return [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: policy(inline) }, injectTo: 'head-prepend' }];
    },
  },
};

/** Was im Build landet. Nur Änderungen daran ergeben eine neue Version: Nach reiner Doku lädt kein Handy neu (E-331). */
const APP_FILES = ['src', 'public', 'index.html', 'vite.config.ts', 'svelte.config.js', 'package-lock.json'];
function version(): Version {
  const [commit = '', at = '', title = ''] = execFileSync('git', ['log', '-1', '--format=%h%n%cI%n%s', '--', ...APP_FILES], {
    encoding: 'utf8',
  }).split('\n');
  return { pr: /\(#(\d+)\)$/.exec(title)?.[1], commit, at };
}

const scopes = new Map<string, string>();
/** Kurze Kennung der Stile je Komponente: spart rund 1 kB Code (E-270). Wären zwei gleich, mischten sich ihre Stile, darum bricht der Build dann ab. */
function cssHash({ hash, css }: { hash: (text: string) => string; css: string }): string {
  const id = `s${hash(css).slice(0, 4)}`;
  if ((scopes.get(id) ?? css) !== css) throw new Error(`Zwei Komponenten haben dieselbe Stil-Kennung ${id}`);
  scopes.set(id, css);
  return id;
}

// GitHub Pages liefert die App unter /Workout-Builder/ aus (E-029).
export default defineConfig({
  base: '/Workout-Builder/',
  define: { __VERSION__: JSON.stringify(version()) },
  plugins: [
    svelte({ compilerOptions: { cssHash, discloseVersion: false } }),
    csp,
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
        // Lange auf das App-Symbol drücken (E-227). Android zeigt höchstens drei, in dieser Reihenfolge.
        shortcuts: [
          { name: 'Start', url: './#/start', icons: [{ src: 'icons/shortcut-start.png', sizes: '192x192', type: 'image/png' }] },
          {
            name: 'Planen',
            url: './#/kalender/heute/planen',
            icons: [{ src: 'icons/shortcut-planen.png', sizes: '192x192', type: 'image/png' }],
          },
          {
            name: 'Nachtragen',
            url: './#/kalender/heute/nachtragen',
            icons: [{ src: 'icons/shortcut-nachtragen.png', sizes: '192x192', type: 'image/png' }],
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2,png,svg,webmanifest}'],
        // Schriftteile für Sprachen, die die App nicht zeigt: Der Browser lädt sie nur, wenn ein Name so ein Zeichen enthält.
        globIgnores: ['**/archivo-{latin-ext,vietnamese}*'],
      },
    }),
  ],
  // Dexie und Workbox in der Fassung für heutige Browser: dieselbe Version, aber ohne Ersatzcode für alte.
  resolve: {
    alias: [
      { find: /^dexie$/, replacement: 'dexie/dist/modern/dexie.mjs' },
      { find: /^workbox-window$/, replacement: 'workbox-window/build/workbox-window.prod.mjs' },
    ],
  },
  build: { target: 'es2022', sourcemap: true, modulePreload: { polyfill: false } },
  // Zufallstests rechnen auf einem langsamen CI-Rechner auch einmal länger als die üblichen 5 s.
  test: { include: ['tests/{core,adapters,app}/**/*.test.ts'], environment: 'node', testTimeout: 20_000 },
});
