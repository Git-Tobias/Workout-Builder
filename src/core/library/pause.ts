// Übungen und Muster eine Zeit lang außen vor lassen (E-286). Regeln: docs/spezifikation/profil.md, „Pausieren“.
import { addDays, daysBetween } from '../calendar/dates';
import { DaySchema, parseWith } from '../parse';
import * as z from '../schema';
import { type Exercise, PATTERN_FAMILIES, PATTERNS, type Pattern, type PatternFamily, patternsOf } from './exercise';

const span = {
  /** Erster und letzter pausierter Tag; ohne letzten läuft die Pause, bis man sie beendet. */
  from: DaySchema,
  until: z.exactOptional(DaySchema),
  /** Beendet, von Hand oder mit Bescheid, bzw. nach vier Wochen schon gefragt: Dazu kommt nichts mehr auf Heute. */
  settled: z.exactOptional(z.literal(true)),
};
const PauseSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('pattern'), id: z.enum(PATTERNS), ...span }),
  z.object({ kind: z.literal('exercise'), id: z.string(), ...span }),
]);
export type Pause = z.Infer<typeof PauseSchema>;
/** Eine Übung oder ein Muster. */
export type Target = Pick<Extract<Pause, { kind: 'pattern' }>, 'kind' | 'id'> | Pick<Extract<Pause, { kind: 'exercise' }>, 'kind' | 'id'>;

/** Liest Gespeichertes; ein unlesbarer Eintrag fehlt, die anderen bleiben. */
export const parsePauses = (x: unknown): Pause[] =>
  Array.isArray(x)
    ? x.flatMap((one) => {
        const p = parseWith(PauseSchema, one);
        return p.ok ? [p.value] : [];
      })
    : [];

const targetOf = (t: Target): Target => (t.kind === 'pattern' ? { kind: t.kind, id: t.id } : { kind: t.kind, id: t.id });
export const sameTarget = (a: Target, b: Target): boolean => a.kind === b.kind && a.id === b.id;

/** Was an diesem Tag pausiert ist. Beendete Pausen bleiben gespeichert, damit vergangene Wochen ihr Ziel behalten. */
export const pausedOn = (day: string, all: readonly Pause[]): Pause[] => all.filter((p) => p.from <= day && (!p.until || day <= p.until));

const patternPause = (id: Pattern, active: readonly Pause[]) => active.find((p) => p.kind === 'pattern' && p.id === id);
const endOf = (p: Pause): string => p.until ?? '9999';

/** Warum die Übung pausiert ist: ihre eigene Pause, sonst die eines Musters, die am längsten läuft; bei Gleichstand ihr erstes. */
export function pauseOf(e: Pick<Exercise, 'id' | 'patterns'>, active: readonly Pause[]): Pause | undefined {
  const over = e.patterns.flatMap((id) => patternPause(id, active) ?? []);
  return active.find((p) => p.kind === 'exercise' && p.id === e.id) ?? over.find((p) => over.every((q) => endOf(q) <= endOf(p)));
}

/** Pausiert ab heute, bzw. ändert die Dauer einer laufenden Pause. */
export function pause(all: readonly Pause[], target: Target, until: string | undefined, today: string): Pause[] {
  const running = pausedOn(today, all).find((p) => sameTarget(p, target));
  const from = running?.from ?? today;
  const next: Pause = { ...targetOf(target), from, ...(until ? { until } : {}) };
  // Wer eine lange Pause gerade erst verlängert hat, wird nicht gleich danach gefragt.
  const fresh = until || !isLong(next, today) ? next : { ...next, settled: true as const };
  return [...all.filter((p) => p !== running).map((p) => (sameTarget(p, target) ? { ...p, settled: true as const } : p)), fresh];
}

/** Beendet die laufende Pause mit dem gestrigen Tag; eine von heute gab es dann nie. */
export const resume = (all: readonly Pause[], target: Target, today: string): Pause[] =>
  all.flatMap((p) => {
    if (!sameTarget(p, target) || !pausedOn(today, [p]).length) return [p];
    return p.from === today ? [] : [{ ...p, until: addDays(today, -1), settled: true as const }];
  });

/** Der Stand von `before` nur für diese Übung bzw. dieses Muster: Was sich sonst geändert hat, bleibt (Rückgängig). */
export const restore = (all: readonly Pause[], target: Target, before: readonly Pause[]): Pause[] => [
  ...all.filter((p) => !sameTarget(p, target)),
  ...before.filter((p) => sameTarget(p, target)),
];

/** So lange läuft eine Pause ohne Enddatum, bis Heute einmal nachfragt. */
const LONG_DAYS = 28;
const isLong = (p: Pause, today: string): boolean => !p.until && daysBetween(p.from, today) >= LONG_DAYS;

/** Was Heute zu sagen hat: von selbst abgelaufene Pausen und lange ohne Enddatum. */
export const news = (all: readonly Pause[], today: string): { ended: Pause[]; long: Pause[] } => {
  const open = all.filter((p) => !p.settled);
  return { ended: open.filter((p) => p.until && p.until < today), long: open.filter((p) => isLong(p, today)) };
};
export const settle = (all: readonly Pause[], done: readonly Pause[]): Pause[] =>
  all.map((p) => (done.includes(p) ? { ...p, settled: true } : p));

/** Laufende Pausen einer Familie, bei Push und Pull je Richtung, die zuerst endet vorn, und ob damit die ganze Familie pausiert ist. */
export function familyPause(f: PatternFamily, active: readonly Pause[]): { readonly pauses: readonly Pause[]; readonly whole: boolean } {
  const all = patternsOf(f).map((id) => patternPause(id, active));
  return { pauses: all.flatMap((p) => p ?? []).sort((a, b) => endOf(a).localeCompare(endOf(b))), whole: all.every(Boolean) };
}
export const pausedFamilies = (active: readonly Pause[]): PatternFamily[] => PATTERN_FAMILIES.filter((f) => familyPause(f, active).whole);
