// Doku 16 „Architektur“: Der Kern kennt nur sich selbst, ein Adapter nur den Kern und seine eine Fremdbibliothek.
// Browser-Zugriffe im Kern meldet Biome; hier steht, was Biome nicht prüfen kann.
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import { describe, expect, it } from 'vitest';

const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = join(dir, d.name);
    return d.isDirectory() ? files(p) : /\.(ts|svelte)$/.test(p) ? [p] : [];
  });

const withoutComments = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1');

/** „src/core/a.ts → src/app/b“ für jeden Import, der nicht erlaubt ist. */
const strayImports = (dir: string, allowedDirs: readonly string[], allowedPackages: readonly string[]) =>
  files(dir).flatMap((p) =>
    [...readFileSync(p, 'utf8').matchAll(/(?:from|import)\s*\(?\s*'([^']+)'/g)]
      .map((m) => m[1] ?? '')
      .filter((from) => {
        if (!from.startsWith('.')) return !allowedPackages.includes(from);
        const target = normalize(join(dirname(p), from));
        return !allowedDirs.some((d) => target.startsWith(`${d}/`));
      })
      .map((from) => `${p} → ${from}`),
  );

const uses = (dir: string, banned: RegExp) =>
  files(dir).flatMap((p) => (withoutComments(readFileSync(p, 'utf8')).match(banned) ?? []).map((m) => `${p}: ${m}`));

describe('Schichten', () => {
  it('der Kern importiert nur aus dem Kern', () => {
    expect(strayImports('src/core', ['src/core'], ['zod/mini'])).toEqual([]);
  });

  it('Adapter importieren nur Kern und Adapter', () => {
    expect(strayImports('src/adapters', ['src/core', 'src/adapters'], ['zod/mini', 'dexie', 'virtual:pwa-register'])).toEqual([]);
  });

  it('der Kern fragt weder Uhr noch Zufall: Beides kommt als Wert herein', () => {
    expect(uses('src/core', /Date\.now\b|new Date\(\s*\)|Math\.random\b/g)).toEqual([]);
  });

  it('nirgends kommt Text ungeprüft als HTML oder Code auf die Seite', () => {
    expect(uses('src', /\{@html\b|\.(?:inner|outer)HTML\b|insertAdjacentHTML|\beval\(|new Function\(/g)).toEqual([]);
  });
});
