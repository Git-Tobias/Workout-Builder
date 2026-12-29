/** Uhr als m:ss. Countdown rundet auf (zeigt 0:01 bis zum Ende), Hochzählen rundet ab. */
export function formatClock(ms: number, countsDown: boolean): string {
  const total = Math.max(0, countsDown ? Math.ceil(ms / 1000) : Math.floor(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

/**
 * Getippte Uhr in Sekunden (E-320). Die Zahlentastatur am Handy hat keinen Doppelpunkt, deshalb zählen nur die Ziffern:
 * Die letzten zwei sind Sekunden („205“ = 2:05). Eine oder zwei Ziffern sind Minuten („2“ = 2:00), über `max` Sekunden.
 */
export function readClock(text: string, max: number): number | undefined {
  const digits = text.replace(/\D/g, '');
  if (!digits) return undefined;
  const n = Number(digits);
  if (digits.length > 2) return Math.floor(n / 100) * 60 + (n % 100);
  return n * 60 <= max ? n * 60 : n;
}

/** Setzt beim Tippen den Doppelpunkt: „205“ → „2:05“. */
export function typeClock(text: string): string {
  const digits = text.replace(/\D/g, '');
  return digits.length > 2 ? `${digits.slice(0, -2)}:${digits.slice(-2)}` : digits;
}
