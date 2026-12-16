import { play, unlockAudio } from '../adapters/audio';
import { now } from '../adapters/clock';
import { saveSession } from '../adapters/session-store';
import { keepAwake } from '../adapters/wakelock';
import { cuesBetween } from '../core/timer/cues';
import { buildPlan, replay, type Segment, type TimerEvent, type TimerView } from '../core/timer/engine';
import type { Workout } from '../core/timer/model';

// 20 Hz reicht für Anzeige und 3-2-1; die Zeit selbst kommt immer aus der Uhr, nie aus diesem Takt.
const TICK_MS = 50;

type Action = Exclude<TimerEvent['type'], 'start'>;

/** Verbindet die reine Engine mit Uhr, Klang, Wake Lock und Autosave. */
export class TimerController {
  readonly workout: Workout;
  readonly prepMs: number;
  readonly plan: readonly Segment[];
  events: TimerEvent[] = $state([]);
  view: TimerView = $state() as TimerView;
  #timer: ReturnType<typeof setInterval> | undefined;

  constructor(workout: Workout, prepMs: number, events: readonly TimerEvent[] = []) {
    this.workout = workout;
    this.prepMs = prepMs;
    this.plan = buildPlan(workout, prepMs);
    this.events = [...events];
    // Beim Fortsetzen keine nachgeholten Klänge: der erste Zustand ist der Ausgangspunkt.
    this.view = this.#compute();
    if (this.view.status === 'running' || this.view.status === 'paused') this.#run();
  }

  #compute(): TimerView {
    return replay(this.workout, this.plan, this.events, now());
  }

  #run(): void {
    keepAwake(true);
    this.#timer ??= setInterval(() => this.#tick(), TICK_MS);
  }

  #tick(): void {
    const next = this.#compute();
    for (const cue of cuesBetween(this.view, next)) play(cue);
    this.view = next;
    if (next.status === 'done') this.#stop();
  }

  #stop(): void {
    if (this.#timer !== undefined) clearInterval(this.#timer);
    this.#timer = undefined;
    keepAwake(false);
  }

  #push(event: TimerEvent): void {
    this.events.push(event);
    saveSession({ workoutId: this.workout.id, prepMs: this.prepMs, events: $state.snapshot(this.events) });
    this.#tick();
  }

  start(): void {
    unlockAudio();
    this.#push({ type: 'start', at: now() });
    this.#run();
  }

  act(type: Action): void {
    // Fortsetzen nach Neuladen: Audio braucht eine neue Nutzer-Geste.
    unlockAudio();
    this.#push({ type, at: now() });
  }

  destroy(): void {
    this.#stop();
  }
}
