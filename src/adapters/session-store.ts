import { buildPlan, EVENT_TYPES, replay, type TimerEvent } from '../core/timer/engine';
import type { Workout } from '../core/timer/model';
import { type ReviewInput, ReviewInputSchema } from '../core/workout/review';
import { parseWorkout } from '../core/workout/schema';

// Autosave des Workouts, bis sein Ergebnis gespeichert oder verworfen ist (FA-84, E-206): Nur das Ereignisprotokoll
// und die Eingaben in „Danach“ werden gespeichert, der Zustand entsteht beim Laden neu.
const KEY = 'wb.session.v1';
const KNOWN_TYPES: ReadonlySet<string> = new Set(EVENT_TYPES);

export interface Session {
  readonly workoutId: string;
  /**
   * Das Workout, wie es gestartet wurde. So lässt sich auch ein eigenes Workout fortsetzen,
   * und eine spätere Änderung im Editor verändert ein laufendes Workout nicht (P-11).
   */
  readonly workout?: Workout;
  readonly prepMs: number;
  readonly events: readonly TimerEvent[];
  /** Aus einem geplanten Workout gestartet: der Verlauf verknüpft das Ergebnis mit dem Plan (E-142). */
  readonly planId?: string;
  /** Was in „Danach“ schon eingegeben ist (E-206). */
  readonly input?: ReviewInput;
}

function isEvent(x: unknown): x is TimerEvent {
  if (typeof x !== 'object' || x === null) return false;
  const e = x as { type?: unknown; at?: unknown; ref?: unknown; index?: unknown };
  if (typeof e.type !== 'string' || !KNOWN_TYPES.has(e.type) || typeof e.at !== 'number' || !Number.isFinite(e.at)) return false;
  const isIndex = (v: unknown) => typeof v === 'number' && Number.isInteger(v) && v >= 0;
  if (e.type === 'undo') return typeof e.ref === 'number' && Number.isFinite(e.ref);
  if (e.type === 'jump') return isIndex(e.index);
  if (e.type === 'focus') return e.index === undefined || isIndex(e.index);
  return true;
}

/** Prüft den gespeicherten Stand streng; Unlesbares wird verworfen statt die App zu stören. */
function parseSession(raw: string | null): Session | undefined {
  if (!raw) return undefined;
  try {
    const x: unknown = JSON.parse(raw);
    if (typeof x !== 'object' || x === null) return undefined;
    const s = x as { workoutId?: unknown; prepMs?: unknown; events?: unknown; workout?: unknown; planId?: unknown; input?: unknown };
    if (typeof s.workoutId !== 'string' || typeof s.prepMs !== 'number' || !Array.isArray(s.events)) return undefined;
    if (!s.events.every(isEvent)) return undefined;
    const w = s.workout === undefined ? undefined : parseWorkout(s.workout);
    if (w && !w.ok) return undefined;
    // Kann der Timer daraus nichts rechnen, wirft er hier statt bei jedem Öffnen der App (B-302).
    if (w) replay(w.value, buildPlan(w.value, s.prepMs), s.events, s.events.at(-1)?.at ?? 0);
    const plan = typeof s.planId === 'string' && s.planId ? { planId: s.planId } : {};
    // Unlesbare Eingaben kosten nur die Eingaben, nie das Ergebnis.
    const input = ReviewInputSchema.safeParse(s.input);
    return {
      workoutId: s.workoutId,
      prepMs: s.prepMs,
      events: s.events,
      ...(w?.ok ? { workout: w.value } : {}),
      ...plan,
      ...(input.success ? { input: input.data } : {}),
    };
  } catch {
    return undefined;
  }
}

export function loadSession(): Session | undefined {
  try {
    const s = parseSession(localStorage.getItem(KEY));
    if (!s) localStorage.removeItem(KEY);
    return s;
  } catch (err) {
    console.warn('Gespeichertes Workout nicht lesbar', err);
    return undefined;
  }
}

export function saveSession(s: Session): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch (err) {
    // Speicher voll oder gesperrt (privater Modus): Training läuft weiter, nur ohne Autosave.
    console.warn('Autosave fehlgeschlagen', err);
  }
}

export function clearSession(): void {
  try {
    localStorage.removeItem(KEY);
  } catch (err) {
    console.warn('Autosave nicht löschbar', err);
  }
}
