// E-191: Alle Symbole kommen aus ui/icons.ts und folgen denselben Regeln.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { GLYPHS } from '../../src/app/ui/icons';
import { PATTERN_FAMILIES } from '../../src/core/library/exercise';

const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = join(dir, d.name);
    return d.isDirectory() ? files(p) : p.endsWith('.svelte') ? [p] : [];
  });
const markup = (p: string) =>
  readFileSync(p, 'utf8')
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .replace(/<style[\s\S]*?<\/style>/g, '')
    .replace(/<!--[\s\S]*?-->/g, '');

describe('Symbole aus einer Quelle (E-191)', () => {
  // Die Figur ist kein Symbol, sondern eine Zeichnung (E-291).
  it.each(files('src/app').filter((p) => !/ui\/Icon|\/PastCard|figure\/BodyFigure/.test(p)))('%s zeichnet kein eigenes Symbol', (p) => {
    expect(markup(p)).not.toMatch(/<svg|[✓✕▾▴⇄▶★☆]|>[×+−↑↓]</);
  });

  it('jede Form gibt es nur einmal', () => {
    const paths = Object.values(GLYPHS);
    expect(new Set(paths).size).toBe(paths.length);
  });

  it('die neun Musterfamilien haben verschiedene Symbole', () => {
    expect(new Set(PATTERN_FAMILIES.map((f) => GLYPHS[f])).size).toBe(PATTERN_FAMILIES.length);
  });

  it('Hinweis und Fehler haben dieselbe Strichstärke wie alle Symbole', () => {
    const signs = [...readFileSync('src/app/theme.css', 'utf8').matchAll(/stroke-width='([\d.]+)'/g)].map((m) => m[1]);
    expect(signs).toEqual(['2', '2']);
  });
});
