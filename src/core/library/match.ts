// Übungen über ihren Namen finden (Text-Schnelleingabe E-067, Beispiele verknüpfen): fehlertolerant,
// aber ohne zu raten. Unklare Namen bleiben unbekannt und bekommen ähnliche Vorschläge.
import { cached } from '../cached';
import type { Exercise } from './exercise';

/** Zusätze, die eine Übung nicht zu einer anderen machen („KB Snatch (Single Arm)“ = „KB Snatch“). */
const MODIFIERS = new Set(['single', 'arm', 'sa', 'alternating', 'alt', 'abwechselnd', 'strict', 'unbroken']);

/** Wörter klein, ohne Satzzeichen, Mehrzahl-s weg („Pull Ups“ → pull, up; „Farmer's“ → farmer; „1-Arm“ → single, arm). */
function tokens(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/\b(?:1|one)[\s-]*(?=(?:arm|leg)\b)/g, 'single ')
    .split(/[^a-z0-9äöüß]+/)
    .filter(Boolean)
    .map((t) => (t.length >= 3 && t.endsWith('s') && !t.endsWith('ss') ? t.slice(0, -1) : t));
}

/** „Clean and Press“ = „Clean & Press“. */
const AND = new Set(['and', 'und']);
const key = (s: string) =>
  tokens(s)
    .filter((t) => !AND.has(t))
    .join('');

/** Gleicher Name, egal wie geschrieben („Airbike“ = „Air Bike“). */
export const sameName = (a: string, b: string): boolean => key(a) === key(b);
const bag = (s: string) => [...new Set(tokens(s))].sort().join(' ');

const namesOf = (e: Exercise) => [e.name, ...(e.aliases ?? [])];

/** Alle Namen einer Liste, schon zerlegt: „Als Text“ sucht bei jedem Tastendruck in jeder Zeile. Der erste Treffer zählt. */
const indexOf = cached((all: readonly Exercise[]) => {
  const names = all.flatMap((e) => namesOf(e).map((n) => ({ e, words: tokens(n), key: key(n), bag: bag(n) })));
  const first = (by: 'key' | 'bag') => new Map(names.map((n) => [n[by], n.e] as const).reverse());
  return { names, byKey: first('key'), byBag: first('bag') };
});

/**
 * Übung zum Namen: gleich geschrieben (ohne Leer- und Bindestriche, Mehrzahl egal), gleiche Wörter in
 * anderer Reihenfolge, oder ein Name plus bekannte Zusätze. Bei mehreren Treffern der längste Name.
 */
export function findExercise(name: string, all: readonly Exercise[]): Exercise | undefined {
  const k = key(name);
  if (!k) return undefined;
  const { names, byKey, byBag } = indexOf(all);
  const exact = byKey.get(k) ?? byBag.get(bag(name));
  if (exact) return exact;
  const given = new Set(tokens(name));
  let best: { e: Exercise; len: number } | undefined;
  for (const { e, words } of names)
    if (
      (!best || words.length > best.len) &&
      words.every((w) => given.has(w)) &&
      [...given].every((w) => words.includes(w) || MODIFIERS.has(w))
    )
      best = { e, len: words.length };
  return best?.e;
}

/** Anteil gemeinsamer Elemente, 0 bis 1. */
function overlap(a: ReadonlySet<string>, b: ReadonlySet<string>): number {
  const common = [...a].filter((x) => b.has(x)).length;
  return common ? common / (a.size + b.size - common) : 0;
}

/** Buchstabenpaare: „gobblet“ und „goblet“ teilen fast alle. */
const pairs = (s: string) => new Set([...key(s)].slice(1).map((c, i) => `${key(s)[i]}${c}`));

/** Ähnliche Übungen nach gemeinsamen Wörtern (für „meintest du …?“), beste zuerst; bei Gleichstand die ähnlichere Schreibweise (E-171). */
export function similarExercises(name: string, all: readonly Exercise[], n = 3): Exercise[] {
  const words = new Set(tokens(name));
  if (!words.size) return [];
  const letters = pairs(name);
  return all
    .map((e) => ({
      e,
      s: Math.max(...namesOf(e).map((x) => overlap(new Set(tokens(x)), words))),
      l: Math.max(...namesOf(e).map((x) => overlap(pairs(x), letters))),
    }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || b.l - a.l)
    .slice(0, n)
    .map((x) => x.e);
}
