// Unbekannte Daten gegen ein Schema lesen: Ungültiges wird gemeldet statt still übernommen (Doku 16).
import * as z from 'zod/mini';

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string };

export function parseWith<T>(schema: z.ZodMiniType<T>, x: unknown): Parsed<T> {
  const r = schema.safeParse(x);
  return r.success ? { ok: true, value: r.data } : { ok: false, error: z.prettifyError(r.error) };
}
