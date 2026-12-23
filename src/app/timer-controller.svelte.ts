import { play, unlockAudio } from '../adapters/audio';
import { now } from '../adapters/clock';
import { clearSession, saveSession } from '../adapters/session-store';
import { keepAwake } from '../adapters/wakelock';
import { cuesBetween } from '../core/timer/cues';
import { buildPlan, replay, type Segment, type TimerEvent, type TimerView } from '../core/timer/engine';
import type { Workout } from '../core/timer/model';
import { settings } from './settings.svelte';

// 20 Hz reicht für Anzeige und 3-2-1; die Zeit selbst kommt immer aus der Uhr, nie aus diesem Takt.
const TICK_MS = 50;

type Action = Exclude<TimerEvent['type'], 'start' | 'undo' | 'jump'>;

/** Verbindet die reine Engine mit Uhr, Klang, Wake Lock und Autosave. */
export class TimerController {
  readonly workout: Workout;
  readonly prepMs: number;
  readonly plan: readonly Segment[];
  /** Geplantes Workout, aus dem gestartet wurde (E-142). */
  readonly planId: string | undefined;
  // Das Protokoll liest niemand reaktiv; die Ansicht wird je Takt als Ganzes ersetzt (raw = ohne Proxy).
  readonly #events: TimerEvent[];
  view: TimerView = $state.raw() as TimerView;
  #timer: ReturnType<typeof setInterval> | undefined;

  constructor(workout: Workout, prepMs: number, events: readonly TimerEvent[] = [], planId?: string) {
    this.workout = workout;
    this.planId = planId;
    this.prepMs = prepMs;
    this.plan = buildPlan(workout, prepMs);
    this.#events = [...events];
    // Beim Fortsetzen keine nachgeholten Klänge: der erste Zustand ist der Ausgangspunkt.
    this.view = this.#compute();
    this.#sync();
  }

  #compute(): TimerView {
    return replay(this.workout, this.plan, this.#events, now());
  }

  /** Takt nur, solange die Uhr läuft (Akku); Bildschirm bleibt an, bis das Workout endet (E-033). */
  #sync(): void {
    const { status } = this.view;
    if (status === 'running') this.#timer ??= setInterval(() => this.#tick(), TICK_MS);
    else this.#clearTimer();
    if (status === 'done') {
      keepAwake(false);
      clearSession(); // Fertige Workouts nicht mehr zum Fortsetzen anbieten.
    } else if (status !== 'idle') keepAwake(true);
  }

  #clearTimer(): void {
    if (this.#timer !== undefined) clearInterval(this.#timer);
    this.#timer = undefined;
  }

  #tick(): void {
    const next = this.#compute();
    const { sound, finalPush } = settings.data;
    for (const cue of cuesBetween(this.view, next)) if (cue !== 'finalPush' || finalPush) play(cue, sound);
    const changed = next.status !== this.view.status;
    this.view = next;
    if (changed) this.#sync();
  }

  #push(event: TimerEvent): void {
    this.#events.push(event);
    const plan = this.planId ? { planId: this.planId } : {};
    saveSession({ workoutId: this.workout.id, workout: this.workout, prepMs: this.prepMs, events: this.#events, ...plan });
    this.#tick();
  }

  start(): void {
    unlockAudio();
    this.#push({ type: 'start', at: now() });
  }

  act(type: Action): void {
    // Fortsetzen nach Neuladen: Audio braucht eine neue Nutzer-Geste.
    unlockAudio();
    this.#push({ type, at: now() });
  }

  /** Übung antippen (E-127): Fokus auf sie, im zeitgesteuerten Modul springt die Abfolge dorthin. */
  focusOn(index: number): void {
    unlockAudio();
    this.#push({ type: 'focus', at: now(), index });
  }

  /** Timer ohne Übungen: zu einem Schritt springen, auch zurück zum Anfang (E-127). */
  jumpTo(index: number): void {
    unlockAudio();
    this.#push({ type: 'jump', at: now(), index });
  }

  /** Versehentlich getippte Runde zurücknehmen (E-123); geht auch noch auf der Ergebnis-Seite. */
  undoRound(): void {
    // Frisch rechnen: Auf der Ergebnis-Seite steht die Anzeige still, das Zeitfenster läuft aber weiter.
    const ref = this.#compute().undoRef;
    if (ref !== undefined) this.#push({ type: 'undo', at: now(), ref });
  }

  destroy(): void {
    this.#clearTimer();
    keepAwake(false);
  }
}
