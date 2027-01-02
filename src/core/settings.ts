// Was sich im Profil einstellen lässt (E-199..E-201, E-224). Gilt nur auf diesem Gerät.

import { type Pause, parsePauses } from './library/pause';
import { FIXED_SOURCES, type FixedSource } from './workout/find';

const THEMES = ['auto', 'light', 'dark'] as const;
const SOUND_LEVELS = ['off', 'quiet', 'normal', 'loud'] as const;
const TIMER_COLORS = ['blue', 'greenRed'] as const;
const FIGURES = ['male', 'female'] as const;
const CALENDAR_STARTS = ['woche', 'monat', 'planen'] as const;

/** Vorschläge in Planen (E-217): bis zum Ziel der Einheiten, an jedem freien Tag oder keine. */
export const SUGGEST_MODES = ['goal', 'free', 'off'] as const;
/** Längste Dauer eines Vorschlags in Minuten, 0 = ohne Grenze. */
export const MAX_MINUTES_CHOICES = [0, 10, 15, 20, 30, 45, 60] as const;
export const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6] as const;

export type SuggestMode = (typeof SUGGEST_MODES)[number];
export type Theme = (typeof THEMES)[number];
export type SoundLevel = (typeof SOUND_LEVELS)[number];
/** Farbpaar des Timers für Arbeit und Pause (E-341). */
export type TimerColors = (typeof TIMER_COLORS)[number];
/** Welche Figur die Körperregionen zeigt (E-291). */
export type Figure = (typeof FIGURES)[number];
export type CalendarStart = (typeof CALENDAR_STARTS)[number];

export interface Settings {
  /** Helle oder dunkle Farben; „auto“ folgt dem Gerät (E-089). */
  readonly theme: Theme;
  readonly timerColors: TimerColors;
  readonly sound: SoundLevel;
  /** Endspurt: Klopfen 10 Sekunden vor Ende der Arbeit (E-201). */
  readonly finalPush: boolean;
  /** Vibration im Timer, wo das Gerät es kann (E-224). */
  readonly vibration: boolean;
  /** Was der Tab Kalender öffnet (E-095). */
  readonly calendarStart: CalendarStart;
  readonly figure: Figure;
  /** Vorlauf vor dem Workout in Sekunden, 0 = keiner. */
  readonly leadInSec: number;
  /** Vorbereitung vor Übungen auf Zeit in Sekunden, 0 = keine (E-123). */
  readonly holdPrepSec: number;
  /** Pausenanteil in Prozent, „auto“ = aus den Ergebnissen gelernt (E-266). */
  readonly restPercent: number | 'auto';
  readonly suggestMode: SuggestMode;
  /** Wochentage mit Vorschlägen, 0 = Montag. */
  readonly suggestDays: readonly number[];
  readonly suggestMinutes: number;
  /** Mitgelieferte Sammlungen, die nirgends zur Wahl stehen (E-274). */
  readonly hiddenCollections: readonly FixedSource[];
  /** Pausierte Übungen und Muster, auch vergangene (E-286). */
  readonly pauses: readonly Pause[];
}

export const DEFAULT_SETTINGS: Settings = {
  theme: 'auto',
  timerColors: 'blue',
  sound: 'normal',
  finalPush: true,
  vibration: true,
  calendarStart: 'woche',
  figure: 'male',
  leadInSec: 10,
  holdPrepSec: 3,
  restPercent: 'auto',
  suggestMode: 'goal',
  suggestDays: WEEKDAYS,
  suggestMinutes: 0,
  hiddenCollections: [],
  pauses: [],
};

/** Mehr Pausenanteil gibt es nicht: Dann fehlen im Ergebnis Runden, die niemand getippt hat (E-266). */
export const MAX_REST_PERCENT = 80;

/** Größte Sekundenzahl; kleinste ist immer 0. */
export const MAX_SEC = { leadInSec: 60, holdPrepSec: 10 } as const;

const oneOf = <T extends string | number>(values: readonly T[], x: unknown, fallback: T): T => values.find((v) => v === x) ?? fallback;
const onOff = (x: unknown, fallback: boolean): boolean => (typeof x === 'boolean' ? x : fallback);
const wholeUpTo = <T>(x: unknown, max: number, fallback: T): number | T =>
  typeof x === 'number' && Number.isInteger(x) && x >= 0 && x <= max ? x : fallback;
/** Leer ist erlaubt: dann gibt es an keinem Tag einen Vorschlag. */
const weekdays = (x: unknown, fallback: readonly number[]): readonly number[] =>
  Array.isArray(x) && x.every((d) => WEEKDAYS.some((w) => w === d)) ? WEEKDAYS.filter((w) => x.includes(w)) : fallback;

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
    restPercent: s.restPercent === 'auto' ? 'auto' : wholeUpTo(s.restPercent, MAX_REST_PERCENT, d.restPercent),
    theme: oneOf(THEMES, s.theme, d.theme),
    timerColors: oneOf(TIMER_COLORS, s.timerColors, d.timerColors),
    sound: oneOf(SOUND_LEVELS, s.sound, d.sound),
    finalPush: onOff(s.finalPush, d.finalPush),
    vibration: onOff(s.vibration, d.vibration),
    calendarStart: oneOf(CALENDAR_STARTS, s.calendarStart, d.calendarStart),
    figure: oneOf(FIGURES, s.figure, d.figure),
    leadInSec: wholeUpTo(s.leadInSec, MAX_SEC.leadInSec, d.leadInSec),
    holdPrepSec: wholeUpTo(s.holdPrepSec, MAX_SEC.holdPrepSec, d.holdPrepSec),
    suggestMode: oneOf(SUGGEST_MODES, s.suggestMode, d.suggestMode),
    suggestDays: weekdays(s.suggestDays, d.suggestDays),
    suggestMinutes: oneOf(MAX_MINUTES_CHOICES, s.suggestMinutes, 0),
    hiddenCollections: Array.isArray(s.hiddenCollections)
      ? FIXED_SOURCES.filter((f) => (s.hiddenCollections as unknown[]).includes(f))
      : [],
    pauses: parsePauses(s.pauses),
  };
}
