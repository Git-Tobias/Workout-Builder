type Fields = Readonly<Record<string, unknown>>;
const isFields = (x: unknown): x is Fields => typeof x === 'object' && x !== null && !Array.isArray(x);

/** Gleicher Inhalt? Für gespeicherte Daten und Entwürfe: Die Reihenfolge der Felder zählt nicht, `undefined` und „fehlt“ sind dasselbe. */
export function sameContent(a: unknown, b: unknown): boolean {
  if (a === b || Object.is(a, b)) return true;
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => sameContent(x, b[i]));
  if (!isFields(a) || !isFields(b)) return false;
  return Object.keys(a).every((k) => sameContent(a[k], b[k])) && Object.keys(b).every((k) => b[k] === undefined || a[k] !== undefined);
}

/** Woran ein Teil einer Liste wiederzuerkennen ist: Kennung, Tag oder Woche, sonst seine Stelle. */
const keyOf = (x: unknown, i: number): unknown => (isFields(x) ? (x.id ?? x.date ?? x.week ?? i) : i);

/**
 * `now`, aber mit den Objekten aus `was`, wo der Inhalt gleich blieb. Die Datenbank liefert nach jeder Änderung alles neu; so
 * bleibt alles gültig, was je Objekt gemerkt ist (`cached`), und es rechnet und zeichnet nur neu, was sich geändert hat (E-299).
 */
export function keepOld<T>(was: unknown, now: T): T;
export function keepOld(was: unknown, now: unknown): unknown {
  if (sameContent(was, now)) return was;
  if (Array.isArray(was) && Array.isArray(now)) {
    const old = new Map(was.map((x, i) => [keyOf(x, i), x] as const));
    return now.map((x, i) => keepOld(old.get(keyOf(x, i)), x));
  }
  if (isFields(was) && isFields(now)) return Object.fromEntries(Object.entries(now).map(([k, x]) => [k, keepOld(was[k], x)]));
  return now;
}
