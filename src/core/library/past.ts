// 1RM und Max-Wdh im Verlauf (FA-52, E-290): Ein neuer Wert schreibt den bisherigen in eine Liste, statt ihn zu überschreiben.
import { type Exercise, hasRanges, loadKindOf, maxRepsFrom, oneRmFrom, takesMaxReps } from './exercise';

export type RecordKey = 'oneRm' | 'bwOneRm' | 'maxReps';

/** Ein Wert mit seinem Tag, in kg oder Wdh. */
export interface PastValue {
  readonly value: number;
  readonly date: string;
}

const PAST = { oneRm: 'pastOneRm', bwOneRm: 'pastBwOneRm', maxReps: 'pastMaxReps' } as const;
type Dated = { readonly date: string } & ({ readonly kg: number } | { readonly reps: number });

const pastOf = (e: Exercise, key: RecordKey): readonly Dated[] => e[PAST[key]] ?? [];
const read = (x: Dated): PastValue => ({ value: 'kg' in x ? x.kg : x.reps, date: x.date });

/** Leere Felder fehlen ganz, damit zwei gleiche Übungen gleich bleiben. */
function put(e: Exercise, key: RecordKey, now: Dated | undefined, past: readonly Dated[]): Exercise {
  const { [key]: _, [PAST[key]]: __, ...rest } = e;
  return { ...rest, ...(now ? { [key]: now } : {}), ...(past.length ? { [PAST[key]]: past } : {}) } as Exercise;
}

/**
 * Setzt oder entfernt (null) einen Wert. Am selben Tag gilt die letzte Eingabe, ein Vertipper bleibt also nicht zurück.
 * Ein Ergebnis von gestern, das man heute speichert, rückt nicht hinter den Wert von heute.
 */
export function withRecord(e: Exercise, key: RecordKey, value: number | null, day: string): Exercise {
  const old = e[key];
  const date = old && old.date > day ? old.date : day;
  const now = value === null ? undefined : key === 'maxReps' ? maxRepsFrom(e.maxReps, value, date) : oneRmFrom(e[key], value, date);
  if (now === old) return e;
  return put(e, key, now, old && old.date !== date ? [...pastOf(e, key), old] : pastOf(e, key));
}

/** Nimmt einen früheren Wert heraus, etwa einen Vertipper, der erst später auffällt. */
export const withoutPast = (e: Exercise, key: RecordKey, date: string): Exercise =>
  put(
    e,
    key,
    e[key],
    pastOf(e, key).filter((x) => x.date !== date),
  );

/** Alle Werte, der älteste zuerst, der aktuelle zuletzt. */
export const valuesOf = (e: Exercise, key: RecordKey): PastValue[] => [...pastOf(e, key), ...(e[key] ? [e[key]] : [])].map(read);

export interface Trend {
  readonly key: RecordKey;
  /** Mindestens zwei, der älteste zuerst, der aktuelle zuletzt. */
  readonly values: readonly PastValue[];
}

/** Was der Steckbrief im Verlauf zeigt: die Werte, deren Zeile er hat, ab dem zweiten und solange einer gilt. */
export function trendsOf(e: Exercise): Trend[] {
  const keys: RecordKey[] = [];
  if (hasRanges(e)) keys.push(loadKindOf(e) === 'weights' ? 'oneRm' : 'bwOneRm');
  if (takesMaxReps(e)) keys.push('maxReps');
  return keys
    .filter((key) => e[key])
    .map((key) => ({ key, values: valuesOf(e, key) }))
    .filter((t) => t.values.length > 1);
}
