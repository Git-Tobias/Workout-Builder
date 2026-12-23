// Einstellungen aus dem Profil (E-199). Gelten nur auf diesem Gerät.

export const THEMES = ['auto', 'light', 'dark'] as const;
export const SOUND_LEVELS = ['off', 'quiet', 'normal', 'loud'] as const;
export const CALENDAR_STARTS = ['woche', 'monat', 'planen'] as const;

export type Theme = (typeof THEMES)[number];
export type SoundLevel = (typeof SOUND_LEVELS)[number];
export type CalendarStart = (typeof CALENDAR_STARTS)[number];

export interface Settings {
  /** Helle oder dunkle Farben; „auto“ folgt dem System (E-089). */
  readonly theme: Theme;
  readonly sound: SoundLevel;
  /** Was der Tab Kalender öffnet (E-095). */
  readonly calendarStart: CalendarStart;
}

export const DEFAULT_SETTINGS: Settings = { theme: 'auto', sound: 'normal', calendarStart: 'woche' };

const oneOf = <T extends string>(values: readonly T[], x: unknown, fallback: T): T => values.find((v) => v === x) ?? fallback;

/** Liest Gespeichertes. Jeder unbekannte Wert fällt für sich auf den Standard zurück, die anderen bleiben. */
export function parseSettings(raw: string | null): Settings {
  let x: unknown;
  try {
    x = JSON.parse(raw ?? '');
  } catch {
    return DEFAULT_SETTINGS;
  }
  const s: Partial<Record<keyof Settings, unknown>> = typeof x === 'object' && x !== null ? x : {};
  return {
    theme: oneOf(THEMES, s.theme, DEFAULT_SETTINGS.theme),
    sound: oneOf(SOUND_LEVELS, s.sound, DEFAULT_SETTINGS.sound),
    calendarStart: oneOf(CALENDAR_STARTS, s.calendarStart, DEFAULT_SETTINGS.calendarStart),
  };
}
