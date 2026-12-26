// Übungen über ihren Namen finden (Text-Schnelleingabe E-067, Beispiele verknüpfen): fehlertolerant,
// aber ohne zu raten. Unklare Namen bleiben unbekannt und bekommen ähnliche Vorschläge.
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

/**
 * Übung zum Namen: gleich geschrieben (ohne Leer- und Bindestriche, Mehrzahl egal), gleiche Wörter in
 * anderer Reihenfolge, oder ein Name plus bekannte Zusätze. Bei mehreren Treffern der längste Name.
 */
export function findExercise(name: string, all: readonly Exercise[]): Exercise | undefined {
  const k = key(name);
  const b = bag(name);
  if (!k) return undefined;
  const exact = all.find((e) => namesOf(e).some((n) => key(n) === k)) ?? all.find((e) => namesOf(e).some((n) => bag(n) === b));
  if (exact) return exact;
  const words = new Set(tokens(name));
  let best: { e: Exercise; len: number } | undefined;
  for (const e of all)
    for (const n of namesOf(e)) {
      const own = tokens(n);
      const rest = [...words].filter((w) => !own.includes(w));
      if (own.every((w) => words.has(w)) && rest.every((w) => MODIFIERS.has(w)) && (!best || own.length > best.len))
        best = { e, len: own.length };
    }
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
