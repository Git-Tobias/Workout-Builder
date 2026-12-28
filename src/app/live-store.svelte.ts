// Gemeinsamer Teil aller Stores: Daten live aus der Datenbank (Dexie liveQuery), Ladestand und sichtbare Ladefehler.
import { liveQuery, type Subscription } from 'dexie';
import type { WorkoutDb } from '../adapters/db';
import { keepOld } from '../core/same';
import { notice } from './notice.svelte';

export abstract class LiveStore<T> {
  /** Erst bei „ready“ heißt „nicht da“ wirklich nicht da. */
  status = $state<'loading' | 'ready' | 'error'>('loading');
  #data = $state.raw() as T;
  readonly #load: (db: WorkoutDb) => Promise<T>;
  readonly #loadError: string;
  #db: WorkoutDb | undefined;
  #sub: Subscription | undefined;

  protected constructor(initial: T, load: (db: WorkoutDb) => Promise<T>, loadError: string) {
    this.#data = initial;
    this.#load = load;
    this.#loadError = loadError;
  }

  get data(): T {
    return this.#data;
  }

  init(db: WorkoutDb): void {
    this.#db = db;
    this.#sub?.unsubscribe();
    this.#sub = liveQuery(() => this.#load(db)).subscribe({
      next: (data) => {
        this.#data = keepOld(this.#data, data);
        this.status = 'ready';
      },
      error: (e: unknown) => this.fail(e),
    });
  }

  /** Die Datenbank zum Schreiben; vor `init` gibt es keine. */
  protected get db(): WorkoutDb {
    if (!this.#db) throw new Error(this.#loadError);
    return this.#db;
  }

  /** Eine leere Liste nach einem Ladefehler sähe aus wie gelöschte Daten, deshalb steht er auf jeder Seite (B-154). */
  protected fail(e: unknown): void {
    this.status = 'error';
    notice.report(this.#loadError, e);
  }
}
