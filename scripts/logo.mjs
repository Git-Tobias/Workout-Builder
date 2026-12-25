// Zeichnet das Logo (E-196) und schreibt alle App-Symbole nach public/icons. Nach einer Änderung hier: node scripts/logo.mjs
import { writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { GLYPHS, SOLID } from '../src/app/ui/icons.ts';

const BLUE = '#3D3FF5';
const OUT = new URL('../public/icons/', import.meta.url);

// Raster 24 × 24 wie bei den Symbolen der App.
const KETTLEBELL = `<path fill="#fff" d="M8.4 21.4A7.8 7.8 0 1 1 15.6 21.4Q14.9 21.8 14 21.8H10Q9.1 21.8 8.4 21.4z"/>
<path stroke="#fff" stroke-width="2.5" d="M8 9.3 7.2 5.1A2.15 2.15 0 0 1 9.3 2.5h5.4a2.15 2.15 0 0 1 2.1 2.6L16 9.3"/>
<path stroke="${BLUE}" stroke-width="1.75" d="M9.35 12.9v.9M14.65 12.9v.9M9.1 16.6a3.75 3.75 0 0 0 5.8 0"/>`;

/** Kettlebell mit Mitte bei (12, y). */
const kettlebell = (y, scale) => `<g transform="translate(12 ${y}) scale(${scale}) translate(-12 -11.6)">${KETTLEBELL}</g>`;

/** Punkt auf dem Ring, 0 Grad = 12 Uhr, im Uhrzeigersinn. */
const onRing = (deg) => {
  const a = (deg * Math.PI) / 180;
  return `${(12 + 9 * Math.sin(a)).toFixed(3)} ${(12 - 9 * Math.cos(a)).toFixed(3)}`;
};
const arc = (from, to, attrs = '') =>
  `<path stroke="#fff" stroke-width="2"${attrs} d="M${onRing(from)}A9 9 0 ${to - from > 180 ? 1 : 0} 1 ${onRing(to)}"/>`;

// Der Griff ragt oben durch die Lücke im Timer-Ring; das blasse Stück links ist die Zeit, die noch bleibt.
const LOGO = `${arc(230, 313, ' opacity=".4"')}${arc(47, 230)}${kettlebell(10.7, 0.72)}`;
// Im Browser-Tab (16 px) ohne Ring, damit das Gesicht erkennbar bleibt.
const SMALL = kettlebell(12, 0.94);

const svg = (content, { radius = 0, scale = 1 } = {}) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round">
<title>Kettlebell mit Gesicht</title>
<rect width="24" height="24" rx="${radius}" fill="${BLUE}"/>
<g transform="translate(12 12) scale(${scale}) translate(-12 -12)">${content}</g>
</svg>
`;

const rounded = svg(LOGO, { radius: 5.4 });
writeFileSync(new URL('logo.svg', OUT), rounded);
writeFileSync(new URL('favicon.svg', OUT), svg(SMALL, { radius: 5.4 }));

const browser = await chromium.launch(process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {});
const page = await browser.newPage();
const png = async (file, size, source) => {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>body{margin:0}svg{display:block;width:100vw;height:100vh}</style>${source}`);
  await page.screenshot({ path: new URL(file, OUT).pathname, omitBackground: true });
};
await png('icon-192.png', 192, rounded);
await png('icon-512.png', 512, rounded);
await png('apple-touch-icon.png', 180, svg(LOGO));
// Android schneidet bis auf einen Kreis mit 80 % Durchmesser zu; der Ring bleibt mit etwas Luft darin.
await png('maskable-512.png', 512, svg(LOGO, { scale: 0.86 }));
// Kurzbefehle am App-Symbol (E-227): dieselben Zeichen wie in der App auf einer blauen Scheibe.
for (const [name, glyph] of Object.entries({ start: 'play', planen: 'calendar', nachtragen: 'plus' })) {
  const fill = SOLID.has(glyph) ? '#fff' : 'none';
  const sign = `<path fill="${fill}" stroke="#fff" stroke-width="2" d="${GLYPHS[glyph]}"/>`;
  await png(`shortcut-${name}.png`, 192, svg(sign, { radius: 12, scale: 0.5 }));
}
await browser.close();
