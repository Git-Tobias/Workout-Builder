import { readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { describe, expect, it } from 'vitest';

// Feste Schriftgrößen-Skala (E-097, Doku 18 „Andere Größen gibt es nicht“), dazu die Timer-Ziffern (E-103).
const SCALE = new Set([12, 13, 14, 16, 18, 22, 30, 40, 156, 300]);

// Mit Absicht anders: die eine große Karte auf Heute, Namen von Monaten und Regionen, Kopfzeile, Kennzahlen, Timer.
const EXCEPTIONS = [
  'BodyMap h3',
  'DayPicker h3',
  'DoneCard .note',
  'EditBar h1',
  'Facts .note',
  'FitCard .sub',
  'FitCard h2',
  'PauseDate h3',
  'ResumeCard h2',
  'RpeCells .none',
  'SessionRpe .field',
  'Timer .note',
  'Timer .note',
  'Timer .note',
  'TodayPage h2',
];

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

  it('kommen für Überschriften, Beschriftungen und Hinweise nur aus theme.css (E-300)', () => {
    const own = files('src').flatMap((f) =>
      [...(/<style>([\s\S]*)<\/style>/.exec(readFileSync(f, 'utf8'))?.[1] ?? '').matchAll(/([^{}]+)\{([^{}]*)\}/g)]
        .filter((r) => /font-size|font-weight/.test(r[2] ?? ''))
        .flatMap((r) => (r[1] ?? '').replace(/\/\*[\s\S]*?\*\//g, '').split(','))
        .map((s) => s.trim())
        .filter((s) => /^(h[1-3]|\.(label|hint|sub|note|none|field|section))$/.test(s))
        .map((s) => `${basename(f, '.svelte')} ${s}`),
    );
    expect(own.sort()).toEqual(EXCEPTIONS);
  });
});

describe('Namen im Stil', () => {
  it('gibt es nicht zugleich für die ganze App und mit Ersatzwert in einem Baustein (B-345)', () => {
    const global = new Set([...readFileSync('src/app/theme.css', 'utf8').matchAll(/^\s*(--[\w-]+):/gm)].map((m) => m[1]));
    const twice = files('src')
      .filter((f) => f.endsWith('.svelte'))
      .flatMap((f) =>
        [...readFileSync(f, 'utf8').matchAll(/var\((--[\w-]+),/g)].filter((m) => global.has(m[1])).map((m) => `${basename(f)} ${m[1]}`),
      );
    expect(twice).toEqual([]);
  });
});
