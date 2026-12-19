// Übungen über ihren Namen finden (Text-Schnelleingabe E-067, Beispiele verknüpfen): fehlertolerant,
// aber ohne zu raten. Unklare Namen bleiben unbekannt und bekommen ähnliche Vorschläge.
import type { Exercise } from './exercise';

/** Zusätze, die eine Übung nicht zu einer anderen machen („KB Snatch (Single Arm)“ = „KB Snatch“). */
const MODIFIERS = new Set(['single', 'arm', 'one', 'sa', 'alternating', 'alt', 'abwechselnd', 'strict', 'unbroken']);

/** Wörter klein, ohne Satzzeichen, Mehrzahl-s weg („Pull Ups“ → pull, up). */
export function tokens(s: string): string[] {
  return s
    .toLowerCase()
    .split(/[^a-z0-9äöüß]+/)
    .filter(Boolean)
    .map((t) => (t.length >= 3 && t.endsWith('s') && !t.endsWith('ss') ? t.slice(0, -1) : t));
}

const key = (s: string) => tokens(s).join('');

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

/** Ähnliche Übungen nach gemeinsamen Wörtern (für „meintest du …?“), beste zuerst. */
export function similarExercises(name: string, all: readonly Exercise[], n = 3): Exercise[] {
  const words = new Set(tokens(name));
  if (!words.size) return [];
  const score = (e: Exercise) =>
    Math.max(
      ...namesOf(e).map((x) => {
        const own = new Set(tokens(x));
        const common = [...own].filter((w) => words.has(w)).length;
        return common / (own.size + words.size - common);
      }),
    );
  return all
    .map((e) => ({ e, s: score(e) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || Number(b.e.mine) - Number(a.e.mine))
    .slice(0, n)
    .map((x) => x.e);
}
