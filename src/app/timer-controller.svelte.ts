import { play, unlockAudio } from '../adapters/audio';
import { now } from '../adapters/clock';
import { vibrate } from '../adapters/haptics';
import { type Session, saveSession } from '../adapters/session-store';
import { keepAwake } from '../adapters/wakelock';
import { cuesBetween } from '../core/timer/cues';
import { buildPlan, replay, type Segment, type TimerEvent, type TimerView } from '../core/timer/engine';
import type { Workout } from '../core/timer/model';
import { isStrayTap } from '../core/timer/taps';
import type { ReviewInput } from '../core/workout/review';
import { settings } from './settings.svelte';

// 20 Hz reicht für Anzeige und 3-2-1; die Zeit selbst kommt immer aus der Uhr, nie aus diesem Takt.
const TICK_MS = 50;

type Action = Exclude<TimerEvent['type'], 'start' | 'undo' | 'jump'>;

/** Verbindet die reine Engine mit Uhr, Klang, Vibration, Wake Lock und Autosave. */
export class TimerController {
  readonly workout: Workout;
  readonly prepMs: number;
  readonly plan: readonly Segment[];
  /** Geplantes Workout, aus dem gestartet wurde (E-142). */
  readonly planId: string | undefined;
  // Das Protokoll liest niemand reaktiv; die Ansicht wird je Takt als Ganzes ersetzt (raw = ohne Proxy).
  readonly #events: TimerEvent[];
  view: TimerView = $state.raw() as TimerView;
  /** Eingaben in „Danach“, nur zum Sichern und Wiederherstellen (E-206). */
  #input: ReviewInput | undefined;
  #closed = false;
  #timer: ReturnType<typeof setInterval> | undefined;

  constructor(workout: Workout, prepMs: number, saved: Pick<Session, 'events' | 'planId' | 'input'> = { events: [] }) {
    this.workout = workout;
    this.planId = saved.planId;
    this.#input = saved.input;
    this.prepMs = prepMs;
    this.plan = buildPlan(workout, prepMs);
    this.#events = [...saved.events];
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
    // Der gespeicherte Stand bleibt auch nach dem Ende, bis „Danach“ gespeichert oder verworfen ist (E-206).
    if (status === 'done') keepAwake(false);
    else if (status !== 'idle') keepAwake(true);
  }

  #clearTimer(): void {
    if (this.#timer !== undefined) clearInterval(this.#timer);
    this.#timer = undefined;
  }

  #tick(silent = false): void {
    const next = this.#compute();
    const { sound, finalPush, vibration } = settings.data;
    for (const cue of silent ? [] : cuesBetween(this.view, next)) {
      if (cue === 'finalPush' && !finalPush) continue;
      play(cue, sound);
      if (vibration) vibrate(cue);
    }
    const changed = next.status !== this.view.status;
    this.view = next;
    if (changed) this.#sync();
  }

  #push(event: TimerEvent, silent = false): void {
    this.#events.push(event);
    this.#input = undefined; // Zurück in den Timer: Die Eingaben gehörten zum alten Ergebnis.
    this.#save();
    this.#tick(silent);
  }

  #save(): void {
    const plan = this.planId ? { planId: this.planId } : {};
    const input = this.#input ? { input: this.#input } : {};
    saveSession({ workoutId: this.workout.id, workout: this.workout, prepMs: this.prepMs, events: this.#events, ...plan, ...input });
  }

  get input(): ReviewInput | undefined {
    return this.#input;
  }

  /** Sichert die Eingaben in „Danach“; nach dem Schließen nicht mehr, sonst stünde ein erledigtes Workout wieder da. */
  keepInput(input: ReviewInput): void {
    if (this.#closed) return;
    this.#input = input;
    this.#save();
  }

  start(): void {
    unlockAudio();
    this.#push({ type: 'start', at: now() });
  }

  act(type: Action): void {
    // Fortsetzen nach Neuladen: Audio braucht eine neue Nutzer-Geste.
    unlockAudio();
    const at = now();
    if (isStrayTap(type, at, this.#events, this.#compute())) return;
    // Ein Rundentipp vibriert mit seinem Klang, und nur, wenn er zählt (E-342).
    if (settings.data.vibration && type !== 'round') vibrate('tap');
    this.#push({ type, at });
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

  /** Versehentlich getippte Runde oder versehentliches Ende zurücknehmen (E-123, E-345); geht auch noch auf der Ergebnis-Seite. */
  undo(): void {
    // Frisch rechnen: Auf der Ergebnis-Seite steht die Anzeige still, das Zeitfenster läuft aber weiter.
    const at = now();
    const view = this.#compute();
    const ref = view.undoRef;
    if (ref === undefined || isStrayTap('undo', at, this.#events, view)) return;
    unlockAudio();
    if (settings.data.vibration) vibrate('tap');
    // Ohne Klang: Der Startton hieße, es käme noch eine Runde dazu (B-339).
    this.#push({ type: 'undo', at, ref }, true);
  }

  destroy(): void {
    this.#closed = true;
    this.#clearTimer();
    keepAwake(false);
  }
}
