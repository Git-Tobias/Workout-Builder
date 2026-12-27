// P-41 (E-269): Reicht ein kurzer Satz nicht, gehört die Erklärung hinter ein Fragezeichen (docs/spezifikation/README.md).
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const LIMIT = 90;
/** Lange Sätze, die offen dastehen dürfen, mit Grund. Anfang des Satzes; `…` steht für Eingesetztes. */
const OPEN: Readonly<Record<string, string>> = {
  '„…“ mit Equipment, Scheiben und Bedingungen löschen?': 'Rückfrage: was verloren geht',
  '„…“ von diesem Ort entfernen?': 'Rückfrage: was verloren geht',
  '„…“ in der Bibliothek wird durch diese Fassung ersetzt.': 'Rückfrage: was ersetzt wird',
  'Alle Standardübungen und Sammlungen sind wieder': 'Rückfrage: was verloren geht und was bleibt',
  'Auch was du daran geändert hast': 'Rückfrage: was verloren geht',
  'Workouts, Pläne, Verlauf, Ziele und Orte zum Ausprobieren.': 'was die Taste darunter tut',
  'So viel der Zeit verschnaufst du': 'das Blatt Pausenanteil erklärt sich selbst',
  'Z. B. „AMRAP 20“': 'Muster, das man beim Tippen vor sich braucht',
};

const source = readFileSync('src/i18n/de.ts', 'utf8');
const help = /export const HELP = \{[\s\S]*?\n\};/.exec(source)?.[0] ?? '';

/** Alle festen Texte ohne Kommentare; Eingesetztes zählt als ein Zeichen. */
const texts = (code: string): string[] =>
  [...code.replace(/^\s*(?:\/\/|\/?\*).*$/gm, '').matchAll(/'((?:[^'\\\n]|\\.)*)'|`([^`]*)`/g)].map((m) =>
    (m[1] ?? m[2] ?? '').replace(/\$\{(?:[^{}]|\{[^{}]*\})*\}/g, '…'),
  );

describe('Fragezeichen (E-269)', () => {
  const long = texts(source.replace(help, '')).filter((t) => t.length > LIMIT);

  it('kein langer Hinweissatz steht ohne Grund offen da', () => {
    expect(help).not.toBe('');
    expect(long.filter((t) => !Object.keys(OPEN).some((start) => t.startsWith(start)))).toEqual([]);
  });

  it('die Liste der Ausnahmen enthält nichts Überholtes', () => {
    expect(Object.keys(OPEN).filter((start) => !long.some((t) => t.startsWith(start)))).toEqual([]);
  });

  it('Erklärungen stehen nur in src/app/help', () => {
    const users = readdirSync('src/app', { recursive: true, encoding: 'utf8' })
      .filter((f) => f.endsWith('.svelte'))
      .filter((f) => /ui\/Help\.svelte'/.test(readFileSync(`src/app/${f}`, 'utf8')))
      .map((f) => f.replaceAll('\\', '/'));
    expect(users.length).toBeGreaterThan(0);
    expect(users.filter((f) => !f.startsWith('help/'))).toEqual([]);
  });
});
