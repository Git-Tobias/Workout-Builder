// Unbekannte Daten gegen ein Schema lesen: Ungültiges wird gemeldet statt still übernommen (Doku 16).
import * as z from 'zod/mini';
import { isDay } from './calendar/dates';

/** Kalendertag „JJJJ-MM-TT“, den es wirklich gibt: Einen Eintrag am „2026-13-45“ zeigte keine Seite, er fehlte unbemerkt (B-228). */
export const DaySchema = z.string().check(z.refine(isDay, 'kein Kalendertag'));

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string };

export function parseWith<T>(schema: z.ZodMiniType<T>, x: unknown): Parsed<T> {
  const r = schema.safeParse(x);
  return r.success ? { ok: true, value: r.data } : { ok: false, error: z.prettifyError(r.error) };
}
