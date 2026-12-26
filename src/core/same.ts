/** Vergleichbarer Text, unabhängig von der Reihenfolge der Felder; `undefined` und „fehlt“ sind dasselbe. */
function canonical(x: unknown): string {
  if (Array.isArray(x)) return `[${x.map(canonical).join(',')}]`;
  if (x && typeof x === 'object') {
    const entries = Object.entries(x).filter(([, v]) => v !== undefined);
    return `{${entries
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .map(([k, v]) => `${k}:${canonical(v)}`)
      .join(',')}}`;
  }
  return JSON.stringify(x) ?? '';
}

/** Gleicher Inhalt? Für gespeicherte Daten und Entwürfe. */
export const sameContent = (a: unknown, b: unknown): boolean => canonical(a) === canonical(b);
