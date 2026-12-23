// Was sich im Profil einstellen lässt (E-199..E-201). Gilt nur auf diesem Gerät.

export const THEMES = ['auto', 'light', 'dark'] as const;
export const SOUND_LEVELS = ['off', 'quiet', 'normal', 'loud'] as const;
export const CALENDAR_STARTS = ['woche', 'monat', 'planen'] as const;

export type Theme = (typeof THEMES)[number];
export type SoundLevel = (typeof SOUND_LEVELS)[number];
export type CalendarStart = (typeof CALENDAR_STARTS)[number];

export interface Settings {
  /** Helle oder dunkle Farben; „auto“ folgt dem Gerät (E-089). */
  readonly theme: Theme;
  readonly sound: SoundLevel;
  /** Endspurt: Klopfen 10 Sekunden vor Ende der Arbeit (E-201). */
  readonly finalPush: boolean;
  /** Was der Tab Kalender öffnet (E-095). */
  readonly calendarStart: CalendarStart;
  /** Vorlauf vor dem Workout in Sekunden, 0 = keiner. */
  readonly leadInSec: number;
  /** Vorbereitung vor Übungen auf Zeit in Sekunden, 0 = keine (E-123). */
  readonly holdPrepSec: number;
  /** Ort neuer Workouts (Kennung), leer = kein Ort. Den Ort kann es nicht mehr geben. */
  readonly newWorkoutPlace: string;
}

export const DEFAULT_SETTINGS: Settings = {
  theme: 'auto',
  sound: 'normal',
  finalPush: true,
  calendarStart: 'woche',
  leadInSec: 10,
  holdPrepSec: 3,
  newWorkoutPlace: '',
};

/** Größte Sekundenzahl; kleinste ist immer 0. */
export const MAX_SEC = { leadInSec: 60, holdPrepSec: 10 } as const;

const oneOf = <T extends string>(values: readonly T[], x: unknown, fallback: T): T => values.find((v) => v === x) ?? fallback;
const seconds = (x: unknown, max: number, fallback: number): number =>
  typeof x === 'number' && Number.isInteger(x) && x >= 0 && x <= max ? x : fallback;

/** Liest Gespeichertes. Jeder unbekannte Wert fällt für sich auf den Standard zurück, die anderen bleiben. */
export function parseSettings(raw: string | null): Settings {
  let x: unknown;
  try {
    x = JSON.parse(raw ?? '');
  } catch {
    return DEFAULT_SETTINGS;
  }
  const s: Partial<Record<keyof Settings, unknown>> = typeof x === 'object' && x !== null ? x : {};
  const d = DEFAULT_SETTINGS;
  return {
    theme: oneOf(THEMES, s.theme, d.theme),
    sound: oneOf(SOUND_LEVELS, s.sound, d.sound),
    finalPush: typeof s.finalPush === 'boolean' ? s.finalPush : d.finalPush,
    calendarStart: oneOf(CALENDAR_STARTS, s.calendarStart, d.calendarStart),
    leadInSec: seconds(s.leadInSec, MAX_SEC.leadInSec, d.leadInSec),
    holdPrepSec: seconds(s.holdPrepSec, MAX_SEC.holdPrepSec, d.holdPrepSec),
    newWorkoutPlace: typeof s.newWorkoutPlace === 'string' ? s.newWorkoutPlace : d.newWorkoutPlace,
  };
}
