// Datenmodell eines Workouts: Module, Einträge, Last und Dosis. Übungen und Orte haben ihr eigenes (library, equipment).

/** Messart einer Übung: In dieser Einheit liest sie Zahlen und Schemas (E-049, E-102). */
export type Measure = 'reps' | 'seconds' | 'calories' | 'meters';

/** Dosis eines Eintrags: Schema des Moduls (optional mal Faktor) oder eigene feste Dosis (E-102). */
export type DoseSpec =
  { readonly mode: 'schema'; readonly factor: number } | { readonly mode: 'fixed'; readonly value: number } | { readonly mode: 'max' };

/** Arbeitsgewicht-Bereiche nach Wdh (E-071, E-074). */
export type WorkRange = 'Heavy' | 'Moderate' | 'Light' | 'Volume';

/**
 * Tempo einer Übung (E-160, E-169): jedes bringt seine Einheit mit. Wdh/10 s → Wdh; cal/min, cal/h → Kalorien;
 * m/10 s, min/500 m, min/1000 m, min/km → Meter. Zeit ist kein Tempo, sie geht immer.
 */
export const TEMPO_KINDS = ['reps', 'calories', 'calHour', 'meters', 'split500', 'split1000', 'pace'] as const;
export type TempoKind = (typeof TEMPO_KINDS)[number];

/** Ziel-Tempo eines Eintrags (E-160), gespeichert als Menge je 10 s in der Einheit des Tempos. */
export interface Target {
  readonly kind: TempoKind;
  readonly per10: number;
}

/** Ziel-RPE zur Wahl (E-211). */
export const TARGET_RPES = [6, 7, 8, 9, 10] as const;

/** Equipment, das bei Körpergewichtsübungen Zusatz gibt (E-156): Gewicht am Körper oder Bänder als Hilfe. */
export const EXTRA_TYPES = ['dipBelt', 'vest', 'backpack', 'carry', 'band'] as const;
export type ExtraType = (typeof EXTRA_TYPES)[number];

/**
 * Last einer Übung (E-124):
 * - external: Gewicht in der Hand bzw. auf der Stange („24 kg“)
 * - added: zusätzlich zum Körpergewicht, z. B. Weste, Rucksack, Dip-Gürtel („+10 kg“)
 * - assist: Entlastung, z. B. Band bei Pull-ups („−10 kg“)
 * Reines Körpergewicht hat keine Last; dann steht nichts da.
 */
export interface Load {
  readonly range?: WorkRange;
  /**
   * Last kommt aus dem Bereich im Steckbrief und folgt ihm (E-189): anderes Arbeitsgewicht, andere Anzahl, anderes
   * Körpergewicht. Fehlt bei allem, was von Hand oder als Text eingetragen ist.
   */
  readonly fromRange?: true;
  /**
   * „Nach RPE“ (E-211): Last aus 1RM, Wdh und Ziel-RPE; sie folgt allen dreien. Ohne Gewicht gibt es gerade nichts zu
   * rechnen (Max, Zeit, kein 1RM).
   */
  readonly byRpe?: true;
  /** Gewicht je Gerät bzw. Hand. */
  readonly kg?: number;
  /** Gewicht in der Hand (Standard), am Körper dazu, Hilfe (Band) oder nur Körpergewicht mit Bereich („BW“, E-157). */
  readonly kind?: 'external' | 'added' | 'assist' | 'bodyweight';
  /** Anzahl gleicher Geräte, z. B. 2 bei Double KB („2 × 16 kg“, E-127). Fehlt = 1. */
  readonly count?: number;
  /** Gesamtlast aus dem Bereich im Steckbrief (E-158), nie bei Zusatz von Hand (E-176). */
  readonly total?: number;
  /** Zusatz über dieses Equipment des Ortes (E-156); fehlt = das erste passende am Ort. */
  readonly via?: ExtraType;
  /** Gewähltes Equipment dieser Art am Ort, wenn es dort mehrere gibt (E-163); fehlt es am Ort, gilt das erste der Art. */
  readonly gearId?: string;
  /** Ziel-Gewicht (eingegeben oder ausgewählt), wenn `kg` am Ort gerundet davon abweicht (E-162); gerundet wird immer von hier. */
  readonly want?: number;
}

/**
 * Seitenablauf einseitiger Übungen (E-028, E-127). Die Dosis gilt immer je Seite (E-031, E-037).
 * - sequential: erst links, dann rechts, in derselben Runde; der Timer macht daraus zwei Zeilen (E-128)
 * - alternating: links und rechts im Wechsel je Wdh
 * - perRound: Seite je Runde wechseln (Runde 1 links, Runde 2 rechts …)
 */
export type SideFlow = 'sequential' | 'alternating' | 'perRound';
export type Side = 'L' | 'R';

/** Last und Gerät einer Runde, wenn das Gewicht je Runde steigt oder sinkt. */
export interface RampStep {
  readonly load: Load;
  readonly equipment?: string;
}

/** Gewicht je Runde (E-262): `by` kg schwerer, negativ leichter; `steps` sind die Runden ab der zweiten, am Ort gerundet. */
export interface Ramp {
  readonly by: number;
  readonly steps: readonly RampStep[];
}

/** Einschub (E-264): alle `everySec` ab Beginn des Moduls statt in jeder Runde; `sec` = geschätzte Dauer, erst beim Start gesetzt. */
export interface Insert {
  readonly everySec: number;
  readonly sec?: number;
}

export interface Entry {
  readonly id: string;
  /** Übung aus der Bibliothek; fehlt bei Beispielen und Text ohne Treffer. */
  readonly exerciseId?: string;
  readonly name: string;
  readonly measure: Measure;
  readonly dose: DoseSpec;
  /** Last, aus dem Arbeitsgewicht der Übung (E-070) oder von Hand. */
  readonly load?: Load;
  /** Jede Runde schwerer oder leichter; `load` ist dann die erste. */
  readonly ramp?: Ramp;
  /** Höchstens einer je Modul, immer der letzte Eintrag; Runden kommen nur aus `roundModule`. */
  readonly insert?: Insert;
  /** Gerät aus dem Steckbrief (E-127): steht immer unter dem Namen, sobald die Übung eins hat. */
  readonly equipment?: string;
  /** Nur bei einseitigen Übungen (Steckbrief „unilateral“); fehlt = beidseitig. */
  readonly sides?: SideFlow;
  /** Feste Seite dieser Zeile; entsteht aus „nacheinander“ (siehe `splitSides`, E-128). */
  readonly side?: Side;
  /** Zeit-Übungen: kurze Vorbereitung vor der Haltezeit in Sekunden (Standard aus den Einstellungen, E-123). */
  readonly prepSec?: number;
  /** Dauerhafter Hinweis aus dem Steckbrief, im Timer klein (E-049). */
  readonly cue?: string;
  /** Notiz nur für dieses Workout (E-049). */
  readonly note?: string;
  /** Ziel-Tempo aus dem Editor (E-160); nur dann zeigt der Timer eins. */
  readonly target?: Target;
  /** Ziel-RPE (E-211): ungefähre Anstrengung am Ende. Nie zusammen mit einem Ziel-Tempo. */
  readonly rpe?: number;
}

/**
 * Timer-Format eines Moduls (E-012, E-014, E-039, E-102).
 * - forTime: Runden selbst abschließen, optional mit Cap und Pause zwischen den Runden (E-186).
 * - amrap: feste Zeit, Runden per Tippen zählen.
 * - amrapUntilCap: AMRAP in der Restzeit, teilt die Uhr mit dem For-Time-Modul davor (E-102).
 * - everyX: EMOM/EXMOM, je Fenster die ganze Runde (E-039) oder im Wechsel eine Übung (E-255).
 * - intervals: Arbeit/Pause je Runde, z. B. Tabata 20/10 × 8.
 * - rest: Pause als eigenes Modul.
 */
export type Format =
  | {
      readonly kind: 'forTime';
      readonly rounds: number;
      readonly capSec?: number;
      /** Pause zwischen den Runden, nicht nach der letzten; gelesen über `roundRest`. */
      readonly roundRestSec?: number;
    }
  | { readonly kind: 'amrap'; readonly durationSec: number }
  | { readonly kind: 'amrapUntilCap' }
  | {
      readonly kind: 'everyX';
      readonly intervalSec: number;
      readonly rounds: number;
      /** Im Wechsel: je Fenster eine Übung, reihum; gelesen über `takesTurns`. */
      readonly turns?: true;
    }
  | {
      readonly kind: 'intervals';
      readonly workSec: number;
      readonly restSec: number;
      /** Mit `stepSec` die Stufen; die Runden zählt immer `roundCount`. */
      readonly rounds: number;
      /** So viel länger (oder negativ kürzer) ist die Arbeit je Stufe (E-265); gelesen über `workIn`. */
      readonly stepSec?: number;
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
  /** Ort, dessen Gewichte gelten (E-154); fehlt = kein Ort. */
  readonly place?: string;
  /** Nur für einen Start leichter oder schwerer gemacht (E-298); steht nie im eigenen Workout oder Plan. */
  readonly today?: 'lighter' | 'heavier';
}
