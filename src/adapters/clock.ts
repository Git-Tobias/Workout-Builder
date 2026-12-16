/**
 * Monotone Uhr mit Epoch-Bezug: läuft nicht rückwärts, wenn die Systemzeit verstellt wird,
 * und bleibt über ein Neuladen vergleichbar (für das gespeicherte Ereignisprotokoll).
 */
export const now = (): number => performance.timeOrigin + performance.now();
