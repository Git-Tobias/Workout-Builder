/** Uhr als m:ss. Countdown rundet auf (zeigt 0:01 bis zum Ende), Hochzählen rundet ab. */
export function formatClock(ms: number, countsDown: boolean): string {
  const total = Math.max(0, countsDown ? Math.ceil(ms / 1000) : Math.floor(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}
