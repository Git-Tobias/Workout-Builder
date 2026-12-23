import type { Workout } from '../core/timer/model';

/** Workout aus dem gespeicherten Stand, das Heute und Start auf der Weiter-Karte anbieten. */
export interface Resumable {
  readonly workout: Workout;
  /** Zu Ende, aber noch nicht gespeichert (E-206). */
  readonly done: boolean;
}
