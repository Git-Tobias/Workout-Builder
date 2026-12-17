import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// Feste Schriftgrößen-Skala (E-097, Doku 18 „Andere Größen gibt es nicht“), dazu die Timer-Ziffern (E-103).
const SCALE = new Set([12, 13, 14, 16, 18, 22, 30, 40, 156, 300]);

function files(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? files(join(dir, e.name)) : /\.(svelte|css)$/.test(e.name) ? [join(dir, e.name)] : [],
  );
}

describe('Schriftgrößen', () => {
  it('nutzen nur die Skala (B-029)', () => {
    const off = files('src').flatMap((f) =>
      [...readFileSync(f, 'utf8').matchAll(/font-size:\s*([\d.]+)px/g)]
        .filter((m) => !SCALE.has(Number(m[1])))
        .map((m) => `${f}: ${m[1]}px`),
    );
    expect(off).toEqual([]);
  });
});
