// Datenmodell für Workouts im Timer (Meilenstein 1). Bewusst nur das, was der Timer braucht;
// Bibliothek, Arbeitsgewichte und Ausstattung kommen mit Meilenstein 2 dazu.

/** Messart einer Übung: In dieser Einheit liest sie Zahlen und Schemas (E-049, E-102). */
export type Measure = 'reps' | 'seconds' | 'calories' | 'meters';

/** Dosis eines Eintrags: Schema des Moduls (optional mal Faktor) oder eigene feste Dosis (E-102). */
export type DoseSpec =
  { readonly mode: 'schema'; readonly factor: number } | { readonly mode: 'fixed'; readonly value: number } | { readonly mode: 'max' };

/** Last einer Übung: Gewicht in kg und ein kurzer Zusatz wie Bereich („Light“) oder Gerät („Weste“). */
export interface Load {
  readonly kg?: number;
  readonly note?: string;
}

export interface Entry {
  readonly id: string;
  readonly name: string;
  readonly measure: Measure;
  readonly dose: DoseSpec;
  /** Last im Timer. Ab Meilenstein 2 kommt sie aus Bibliothek und Arbeitsgewichten (E-070, E-084). */
  readonly load?: Load;
  /** Zeit-Übungen: kurze Vorbereitung vor der Haltezeit in Sekunden (Standard aus den Einstellungen, E-123). */
  readonly prepSec?: number;
  /** Dauerhafter Hinweis aus dem Steckbrief, im Timer klein (E-049). */
  readonly cue?: string;
}

/**
 * Timer-Format eines Moduls (E-012, E-014, E-039, E-102).
 * - forTime: Runden selbst abschließen, optional mit Cap.
 * - amrap: feste Zeit, Runden per Tippen zählen.
 * - amrapUntilCap: AMRAP in der Restzeit, teilt die Uhr mit dem For-Time-Modul davor (E-102).
 * - everyX: EMOM/EXMOM, je Fenster die ganze Runde (E-039).
 * - intervals: Arbeit/Pause je Runde, z. B. Tabata 20/10 × 8.
 * - rest: Pause als eigenes Modul.
 */
export type Format =
  | { readonly kind: 'forTime'; readonly rounds: number; readonly capSec?: number }
  | { readonly kind: 'amrap'; readonly durationSec: number }
  | { readonly kind: 'amrapUntilCap' }
  | { readonly kind: 'everyX'; readonly intervalSec: number; readonly rounds: number }
  | {
      readonly kind: 'intervals';
      readonly workSec: number;
      readonly restSec: number;
      readonly rounds: number;
      /** Pause nach der letzten Runde streichen (FA-83). */
      readonly skipLastRest: boolean;
    }
  | { readonly kind: 'rest'; readonly durationSec: number };

/** Übergang zum nächsten Modul (E-102, FA-83). */
export type Transition =
  { readonly kind: 'direct' } | { readonly kind: 'rest'; readonly sec: number } | { readonly kind: 'countdown'; readonly sec: number };

export interface Module {
  readonly id: string;
  /** Rolle wie „Buy-in“, „Hauptteil“, „Finisher“. */
  readonly role: string;
  readonly title: string;
  readonly format: Format;
  /** Wiederholungsschema wie 21-15-9; bestimmt bei forTime die Rundenzahl (E-102). */
  readonly schema?: readonly number[];
  readonly entries: readonly Entry[];
  readonly transition: Transition;
}

export interface Workout {
  readonly id: string;
  readonly name: string;
  readonly description?: string;
  readonly modules: readonly Module[];
}
