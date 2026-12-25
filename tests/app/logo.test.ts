import { existsSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

// Logo (E-196): Jedes Symbol, das die App nennt, gibt es, und zwar in der genannten Größe.
const read = (path: string) => readFileSync(path, 'utf8');

test('Symbole aus dem Manifest haben die genannte Größe', () => {
  const icons = [...read('vite.config.ts').matchAll(/src: '(icons\/[^']+\.png)', sizes: '(\d+)x(\d+)'/g)];
  // App-Symbol in drei Fassungen und je Kurzbefehl eines (E-227).
  expect(icons).toHaveLength(6);
  for (const [, src, width, height] of icons) {
    const png = readFileSync(`public/${src}`);
    expect([png.readUInt32BE(16), png.readUInt32BE(20)], src).toEqual([Number(width), Number(height)]);
  }
});

test('Browser-Tab und iPhone haben ein Symbol', () => {
  const links = [...read('index.html').matchAll(/<link rel="(icon|apple-touch-icon)"[^>]*href="\/Workout-Builder\/([^"]+)"/g)];
  expect(links.map((l) => l[1]).sort()).toEqual(['apple-touch-icon', 'icon']);
  for (const [, , file] of links) expect(existsSync(`public/${file}`), file).toBe(true);
});
