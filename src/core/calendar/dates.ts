// Kalendertage als „JJJJ-MM-TT“ (Ortszeit des Nutzers, wie adapters/clock todayIso). Rechnen über UTC,
// damit die Zeitumstellung keinen Tag verschluckt. Wochen beginnen am Montag (ISO 8601, wie Intervals und der ATP).

const DAY = 86_400_000;

export function utc(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y ?? 2000, (m ?? 1) - 1, d ?? 1);
}

function iso(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

/** Ein Tag, den es gibt, in diesem Jahrhundert: Adressen lassen sich auch von Hand eintippen (B-155). */
export const isDay = (text: string): boolean => /^20\d{2}-\d{2}-\d{2}$/.test(text) && iso(utc(text)) === text;

/** Ganze Kalendertage von `from` bis `to`. */
export function daysBetween(from: string, to: string): number {
  return Math.round((utc(to) - utc(from)) / DAY);
}

export function addDays(date: string, n: number): string {
  return iso(utc(date) + n * DAY);
}

/** 0 = Montag … 6 = Sonntag. */
export function weekdayIndex(date: string): number {
  return (new Date(utc(date)).getUTCDay() + 6) % 7;
}

/** Montag der Woche. */
export function weekStart(date: string): string {
  return addDays(date, -weekdayIndex(date));
}

/** Die sieben Tage der Woche, Montag zuerst. */
export function weekDays(date: string): string[] {
  const mon = weekStart(date);
  return Array.from({ length: 7 }, (_, i) => addDays(mon, i));
}

/** Montage der letzten `weeks` Wochen bis einschließlich der Woche von `date`. */
export function weekStarts(date: string, weeks: number): string[] {
  const last = weekStart(date);
  return Array.from({ length: weeks }, (_, i) => addDays(last, 7 * (i + 1 - weeks)));
}

/** Kalenderwoche nach ISO 8601: Woche mit dem ersten Donnerstag ist KW 1. */
export function isoWeek(date: string): { year: number; week: number } {
  const thu = addDays(weekStart(date), 3);
  const year = Number(thu.slice(0, 4));
  return { year, week: Math.floor(daysBetween(`${year}-01-01`, thu) / 7) + 1 };
}
