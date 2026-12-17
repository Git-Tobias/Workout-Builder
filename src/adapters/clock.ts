/**
 * Wanduhr in ms. Bewusst nicht `performance.now()`: Das bleibt auf Handys im Ruhezustand
 * stehen und hat nach einem Neuladen einen anderen Nullpunkt. Das gespeicherte Ereignis-
 * Protokoll braucht eine Zeit, die über Schlaf und Neuladen hinweg weiterläuft.
 */
export const now = (): number => Date.now();

/** Heutiges Datum als „JJJJ-MM-TT“ in Ortszeit (toISOString wäre UTC und kurz nach Mitternacht noch gestern). */
export function todayIso(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Millisekunden bis zum nächsten Tagesbeginn in Ortszeit (auch an Tagen mit Zeitumstellung). */
export function msUntilTomorrow(d = new Date()): number {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime() - d.getTime();
}
