// P-21 (E-166): Ein Ding, ein Wort. Ersetzte Wörter aus docs/spezifikation/begriffe.md dürfen in der Oberfläche
// nicht mehr vorkommen. Gelesen werden de.ts und alle .svelte-Dateien ohne Kommentare.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const BANNED: readonly RegExp[] = [
  /Gerät/,
  /Gewichtsart/,
  /Eigengewicht/,
  /Übungsart/,
  /Ausstattung/,
  /Was geht/,
  /Stapel/,
  /Passt zu/,
  /'Rechnen'/,
  /'Fest'/,
  /'Je Ort'/,
  /Zusatzgerät/,
  /'Tempi'/,
  /Messart/,
  /Seitenablauf/,
  /Split \//,
  /Pace \//,
  /je 10 s/,
  /\bCal\b/,
  /\bMC\b/,
  /Meine Übungen/,
  /[Vv]orgemerkt/,
];

function files(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = join(dir, d.name);
    return d.isDirectory() ? files(p) : p.endsWith('.svelte') ? [p] : [];
  });
}

/** Ohne Kommentare: dort darf das alte Wort zur Erklärung stehen. */
const withoutComments = (s: string) =>
  s
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')
    .replace(/\s\/\/ .*$/gm, '');

// P-23 (E-178): Alle Texte stehen in de.ts. In Svelte darf im Markup kein deutsches Wort stehen, nur Zeichen.
function literals(svelte: string): string[] {
  const markup = withoutComments(svelte)
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .replace(/<style[\s\S]*?<\/style>/g, '');
  // Ausdrücke in {…} entfernen, von innen nach außen; übrig bleibt nur, was fest im Markup steht.
  let flat = markup;
  for (let last = ''; last !== flat; ) {
    last = flat;
    flat = flat.replace(/\{[^{}]*\}/g, '');
  }
  const attrs = [...flat.matchAll(/(?:aria-label|label|title|placeholder|alt)="([^"]*)"/g)].map((m) => m[1] ?? '');
  const texts = [...flat.matchAll(/>([^<>]*)</g)].map((m) => m[1] ?? '');
  return [...attrs, ...texts].map((t) => t.trim()).filter((t) => /\p{L}{2,}/u.test(t));
}

describe('P-23: Texte nur in de.ts', () => {
  it.each(files('src/app'))('%s hat keinen festen Text im Markup', (p) => {
    expect(literals(readFileSync(p, 'utf8'))).toEqual([]);
  });
});

describe('P-21: Begriffe der Oberfläche', () => {
  const sources = ['src/i18n/de.ts', ...files('src/app')];
  it.each(sources)('%s nutzt keine ersetzten Wörter', (p) => {
    const text = withoutComments(readFileSync(p, 'utf8'));
    const hits = BANNED.filter((r) => r.test(text)).map(String);
    expect(hits).toEqual([]);
  });
});

// P-24 (E-179): Jede Signalfarbe hat genau einen Platz. Grün = Haken „erledigt“, Bronze und Rot = die Kästen in theme.css.
const COLOR_HOME: readonly [RegExp, readonly string[]][] = [
  [/var\(--done-/, ['ui/DoneMark.svelte']],
  [/var\(--warn-bg\)/, ['GoalTable.svelte', 'PlaceGear.svelte']],
  [/var\(--err-soft\)/, []],
];

describe('P-24: Signalfarben nur an ihrem Platz', () => {
  it.each(COLOR_HOME)('%s', (color, homes) => {
    const used = files('src/app').filter((p) => color.test(readFileSync(p, 'utf8')));
    expect(used.map((p) => p.replaceAll('\\', '/').replace('src/app/', '')).sort()).toEqual([...homes].sort());
  });
});

// Textregel (E-164, E-167): Die Oberfläche kündigt nichts an, was es noch nicht gibt.
const ANNOUNCE: readonly RegExp[] = [/folgen\./, /kommen in den nächsten/, /kommt (bald|später)/, /in einem späteren/];

describe('Textregel: keine Ankündigungen', () => {
  it('de.ts kündigt nichts an', () => {
    const text = withoutComments(readFileSync('src/i18n/de.ts', 'utf8'));
    expect(ANNOUNCE.filter((r) => r.test(text)).map(String)).toEqual([]);
  });
});
