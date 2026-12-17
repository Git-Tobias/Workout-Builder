// Verlauf (Doku 15 „Verlauf“, E-141): Jede behaltene Durchführung wird gespeichert, mit dem Workout als
// Schnappschuss, damit spätere Änderungen am Workout alte Ergebnisse nicht verfälschen. Die Bewertung aus
// „Danach“ (Meilenstein 3) ist ein optionales Feld: alte Einträge bleiben gültig, deshalb bleibt v: 1.
import * as z from 'zod/mini';
import { type Parsed, parseWith } from '../parse';
import type { ModuleResult, TimerView } from '../timer/engine';
import type { Workout } from '../timer/model';
import { type Review, ReviewSchema } from './review';
import { WorkoutSchema } from './schema';

const ms = z.number().check(z.gte(0));
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

const ModuleResultSchema = z.object({
  moduleIndex: z.number().check(z.int(), z.gte(0)),
  startMs: ms,
  endMs: ms,
  splitsMs: z.array(ms).check(z.maxLength(1000)),
  rounds: z.number().check(z.int(), z.gte(0)),
  capped: z.boolean(),
  skipped: z.boolean(),
});

export const HistoryEntrySchema = z.object({
  id: z.string().check(z.minLength(1), z.maxLength(64)),
  workoutId: z.string().check(z.minLength(1), z.maxLength(64)),
  /** Aus einem geplanten Workout gestartet (E-142); der Plan gilt dann als gemacht. */
  planId: z.exactOptional(z.string().check(z.minLength(1), z.maxLength(64))),
  /** Tag in Ortszeit „JJJJ-MM-TT“, für Kalender und „zuletzt“. */
  date: z.string().check(z.regex(ISO_DATE)),
  endedAt: ms,
  /** Brutto-Zeit vom Start bis zum Ende, Pausen nicht mitgezählt. */
  grossMs: ms,
  results: z.array(ModuleResultSchema).check(z.maxLength(20)),
  workout: WorkoutSchema,
  /** Bewertung aus „Danach“ (E-085); fehlt bei Einträgen von vor Meilenstein 3. */
  review: z.exactOptional(ReviewSchema),
  v: z.literal(1),
});

export interface HistoryEntry {
  readonly id: string;
  readonly workoutId: string;
  readonly planId?: string;
  readonly date: string;
  readonly endedAt: number;
  readonly grossMs: number;
  readonly results: readonly ModuleResult[];
  readonly workout: Workout;
  readonly review?: Review;
  readonly v: 1;
}

export const parseHistoryEntry = (x: unknown): Parsed<HistoryEntry> => parseWith(HistoryEntrySchema, x);

/** Eintrag aus dem Ende des Timers; ohne ein einziges Ergebnis gibt es nichts zu behalten. */
export function recordOf(
  workout: Workout,
  view: TimerView,
  id: string,
  endedAt: number,
  date: string,
  planId?: string,
  review?: Review,
): HistoryEntry | undefined {
  if (view.status !== 'done' || view.results.length === 0) return undefined;
  const extra = { ...(planId ? { planId } : {}), ...(review ? { review } : {}) };
  return { id, workoutId: workout.id, ...extra, date, endedAt, grossMs: view.workoutMs, results: view.results, workout, v: 1 };
}

export interface Usage {
  readonly count: number;
  /** Letzter Tag „JJJJ-MM-TT“. */
  readonly last: string;
}

/** Wie oft und wann zuletzt je Workout (Liste, Briefing). */
export function usageByWorkout(records: readonly HistoryEntry[]): Map<string, Usage> {
  const out = new Map<string, Usage>();
  for (const r of records) {
    const u = out.get(r.workoutId);
    out.set(r.workoutId, { count: (u?.count ?? 0) + 1, last: u && u.last > r.date ? u.last : r.date });
  }
  return out;
}
