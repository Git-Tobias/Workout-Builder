// Namen der ATP-Wochen für einen ganzen Mesozyklus (E-310): „Base 3 · W2 · Build“ = Mesozyklus, Woche darin, Mikrozyklus, wie im ATP.
// Der Name bleibt reiner Text und ändert keinen Vorschlag (E-220).
import { addDays } from './dates';
import type { WeekGoals } from './goals';

export const MESO_NAMES = ['Base', 'Build', 'Peak', 'Transition'] as const;
/** Mikrozyklen aus dem ATP nach Gruppe; die Wörter gelten 1:1 (E-004). */
export const MICRO_GROUPS = {
  build: ['Intro', 'Base', 'Build'],
  hard: ['Overload', 'Peak', 'Race'],
  easy: ['Taper', 'Deload', 'Recovery'],
  special: ['Test', 'Transition'],
} as const;
export type Micro = (typeof MICRO_GROUPS)[keyof typeof MICRO_GROUPS][number];

export const MAX_WEEKS = 12;
export const MAX_NUMBER = 20;
/** So lang darf ein eigener Name sein, damit die ganze Zeile in die Wochenziele passt (60 Zeichen). */
export const MAX_NAME = 30;

export interface Meso {
  /** Montag der ersten Woche. */
  readonly start: string;
  readonly name: string;
  /** 0 = ohne Nummer. */
  readonly number: number;
  /** Je Woche einer. */
  readonly micros: readonly Micro[];
}

/** Vorschlag je Woche: aufbauen und mit einer leichten Woche enden; Peak endet mit Taper, Transition ist durchgehend locker. */
export function defaultMicros(name: string, weeks: number): Micro[] {
  const [most, last]: [Micro, Micro] =
    name === 'Transition' ? ['Transition', 'Transition'] : name === 'Peak' ? ['Peak', 'Taper'] : ['Build', 'Deload'];
  return Array.from({ length: weeks }, (_, i) => (i > 0 && i === weeks - 1 ? last : most));
}

/** Name je Woche, der Schlüssel ist ihr Montag. */
export const weekNames = ({ start, name, number, micros }: Meso): Map<string, string> =>
  new Map(micros.map((micro, i) => [addDays(start, 7 * i), `${name}${number ? ` ${number}` : ''} · W${i + 1} · ${micro}`]));

type Named = Pick<WeekGoals, 'week' | 'atp'>;

/** Name und Nummer (1–20) aus „Base 2 · W4 · Peak“; „Hyrox 2027“ ist ganz Name (B-308), anders Geschriebenes gehört zu keinem Mesozyklus. */
function mesoOf({ atp }: Named): { name: string; number: number } | undefined {
  const m = /^(.+?)(?: ([1-9]|1\d|20))? · W\d+( · |$)/.exec(atp ?? '');
  return m?.[1] ? { name: m[1], number: Number(m[2] ?? 0) } : undefined;
}

/** „Base 3“ und „Build“ aus „Base 3 · W2 · Build“, für zwei Zeilen; anders Geschriebenes steht ganz in der zweiten (E-325). */
export function nameParts(atp: string | undefined): { readonly meso?: string; readonly micro?: string } {
  const m = /^(.+?) · (W\d+)(?: · (.+))?$/.exec(atp ?? '');
  if (m?.[1] && m[2]) return { meso: m[1], micro: m[3] ?? m[2] };
  return atp ? { micro: atp } : {};
}

/** Mesozyklen vor diesem Montag, der jüngste zuerst. */
const before = (start: string, weeks: readonly Named[]) =>
  weeks
    .filter((w) => w.week < start)
    .sort((a, b) => b.week.localeCompare(a.week))
    .flatMap((w) => mesoOf(w) ?? []);

/** Nach „Base 2“ kommt „Base 3“. Den ersten seiner Art zählt nur, wer meist mehrere hat: Base, Build, Peak. */
export function nextNumber(name: string, start: string, weeks: readonly Named[]): number {
  const last = before(start, weeks).find((m) => m.name === name);
  if (last) return last.number && Math.min(MAX_NUMBER, last.number + 1);
  return name === 'Base' || name === 'Build' || name === 'Peak' ? 1 : 0;
}

/** Der Name davor geht weiter. */
export const lastName = (start: string, weeks: readonly Named[]): string => before(start, weeks)[0]?.name ?? MESO_NAMES[0];

/** Erste Woche hinter allem, was ab dieser Woche schon einen Namen hat. */
export function nextStart(thisWeek: string, weeks: readonly Named[]): string {
  const named = weeks.filter((w) => w.atp && w.week >= thisWeek).map((w) => w.week);
  return named.length ? addDays(named.toSorted().at(-1) ?? thisWeek, 7) : thisWeek;
}
