// Inhalt der Testdaten (E-241): was angelegt wird. Wie daraus Einträge werden, steht in `build.ts`. Alle Namen und Werte sind
// ausgedacht, Lasten sind allgemeine Beispielwerte (E-007).
import type { WeekGoals } from '../../core/calendar/goals';
import type { Builtin } from '../../core/equipment/location';
import type { Pattern } from '../../core/library/exercise';
import type { Transition } from '../../core/timer/model';
import type { Review } from '../../core/workout/review';

export const BODYWEIGHTS: readonly (readonly [daysAgo: number, kg: number])[] = [
  [84, 82],
  [56, 81.5],
  [28, 80.5],
  [7, 80],
];

/** 1RM an der Langhantel; die Arbeitsgewichte folgen daraus wie im Steckbrief. */
export const BARBELL_1RM: Readonly<Record<string, number>> = {
  'back-squat': 110,
  'front-squat': 90,
  thruster: 65,
  deadlift: 140,
  'power-clean': 75,
  'hang-power-clean': 70,
  'strict-press': 50,
  'push-press': 65,
  'bench-press': 85,
};

/** Frühere 1RM (E-290): Wochen davor und wie viel kg weniger. */
export const PAST_1RM: readonly (readonly [weeks: number, less: number])[] = [
  [28, 12.5],
  [19, 7.5],
  [8, 5],
];

/** Bei Körpergewicht ein früheres Mal: so viel weniger Gesamtlast und Wdh. */
export const BODY_EARLIER = { weeks: 10, kg: 5, reps: 2 } as const;

/** Dieses 1RM ist älter als zwölf Wochen (E-109). */
export const OLD_1RM = 'deadlift';

/** Arbeitsgewichte schwer bis leicht. */
export const WEIGHTS: Readonly<Record<string, readonly [number, number, number, number]>> = {
  'kb-swing': [32, 24, 20, 16],
  'american-kb-swing': [28, 24, 20, 16],
  'single-arm-kb-swing': [24, 20, 16, 12],
  'goblet-squat': [28, 24, 20, 16],
  'double-kb-front-squat': [24, 20, 16, 12],
  'kb-gorilla-row': [24, 20, 16, 12],
  'single-arm-kb-clean-and-press': [20, 16, 12, 8],
  'kb-front-rack-lunge': [24, 20, 16, 12],
  'farmer-carry': [32, 24, 20, 16],
  'suitcase-carry': [32, 24, 20, 16],
  'db-snatch': [22.5, 15, 15, 10],
  'renegade-row': [22.5, 15, 10, 10],
  'db-step-up': [22.5, 15, 10, 10],
  'db-push-press': [22.5, 15, 10, 10],
  'wall-ball': [9, 9, 9, 6],
};

/** 1RM bei Körpergewicht als Zusatz. */
export const BODY_1RM: Readonly<Record<string, number>> = { 'pull-up': 30, 'chin-up': 32.5, dip: 40 };
/** Max-Wdh am Stück (E-267). */
export const BODY_MAX_REPS: Readonly<Record<string, number>> = { 'pull-up': 12, 'chin-up': 13, dip: 18, 'push-up': 35, 'air-squat': 60 };

export interface PlaceSpec {
  readonly name: string;
  readonly gear: readonly Builtin[];
  /** Gewicht × Stück; bei der Weste ihre Einsätze. */
  readonly items?: Partial<Record<Builtin, readonly (readonly [kg: number, count: number])[]>>;
  readonly plates?: readonly (readonly [kg: number, count: number])[];
  readonly rule?: readonly Builtin[];
}

export const PLACES = {
  garage: {
    name: 'Garage',
    gear: ['kettlebell', 'dumbbell', 'pullupBar', 'rings', 'jumpRope', 'box', 'band', 'vest'],
    items: {
      kettlebell: [
        [8, 1],
        [12, 2],
        [16, 2],
        [20, 2],
        [24, 2],
        [28, 1],
        [32, 1],
      ],
      dumbbell: [
        [10, 2],
        [15, 2],
        [22.5, 2],
      ],
      vest: [[1, 10]],
    },
    plates: [
      [1.25, 4],
      [2.5, 4],
      [5, 2],
    ],
    // Ringe hängen an der Stange.
    rule: ['pullupBar', 'rings'],
  },
  box: {
    name: 'CrossFit Box',
    gear: [
      'barbell',
      'rack',
      'bench',
      'kettlebell',
      'dumbbell',
      'wallBall',
      'slamBall',
      'pullupBar',
      'rings',
      'climbingRope',
      'jumpRope',
      'box',
      'ghd',
      'rower',
      'airbike',
      'skiErg',
      'sled',
      'dipBelt',
      'vest',
      'band',
      'runSurface',
    ],
    items: {
      kettlebell: [
        [16, 4],
        [20, 4],
        [24, 4],
        [32, 2],
      ],
      dumbbell: [
        [15, 4],
        [22.5, 4],
      ],
      wallBall: [
        [6, 4],
        [9, 4],
      ],
      slamBall: [[12, 2]],
      vest: [[1, 10]],
    },
    plates: [
      [1.25, 4],
      [2.5, 4],
      [5, 6],
      [10, 6],
      [15, 4],
      [20, 8],
    ],
  },
  park: { name: 'Stadtpark', gear: ['runSurface', 'pullupBar', 'dipBar'] },
} satisfies Record<string, PlaceSpec>;
export type PlaceKey = keyof typeof PLACES;

export interface WorkoutSpec {
  /** In der Schreibweise von „Als Text“. */
  readonly text: string;
  readonly place?: PlaceKey;
  readonly description?: string;
  /** Übergänge nach den Modulen; der Text kennt sie nicht. */
  readonly transitions?: readonly Transition[];
  /** Notiz je Übung (E-049), nach dem Namen; der Text kennt auch sie nicht. */
  readonly notes?: Readonly<Record<string, string>>;
  /** Gewicht „Nach RPE“ statt aus dem Arbeitsgewicht. */
  readonly byRpe?: true;
  readonly draft?: true;
}

export const WORKOUTS = {
  motor: {
    text: '# Montagsmotor\nAMRAP 12\n- 10 cal Row\n- 12x KB Swing\n- 8x Burpee',
    place: 'box',
    description: 'Gleichmäßig anfangen.',
  },
  treppe: { text: '# Thruster-Treppe\nFor Time 21-15-9, Cap 15\n- Thruster\n- Bar Facing Burpee', place: 'box' },
  fuenfer: {
    text: '# Schwere Fünfer\nWarm-up: 2 Runden For Time\n- 250 m Row\n- 10x Air Squat\nHauptteil: E3MOM x 5\n- 5x Front Squat @ RPE 8\n- 5x Pull-up w/ +10kg Dip Belt\nFinisher: For Time 10-8-6-4-2, Cap 6\n- Push Press\n- Toes-to-Bar',
    place: 'box',
    description: 'Erst schwer, dann schnell. Die Squats dürfen nie langsam werden.',
    transitions: [
      { kind: 'rest', sec: 120 },
      { kind: 'countdown', sec: 60 },
    ],
  },
  quartett: { text: '# Tabata-Quartett\n16 x 20/10\n- Max Push-up\n- Max Air Squat\n- Max Sit-up\n- Max Jumping Lunge' },
  karussell: {
    text: '# Kettlebell-Karussell\n4 Runden For Time, Pause 1\n- 8x Double KB Front Squat\n- 10x KB Gorilla Row alternating\n- 40 m Farmer Carry\n- 12x American KB Swing',
    place: 'garage',
    notes: { 'Farmer Carry': 'einmal zum Tor und zurück' },
  },
  seiten: {
    text: '# Links, rechts, links\nAMRAP 15\n- 8x Single Arm KB Swing je Seite\n- 5x Single Arm KB Clean & Press Seite je Runde\n- 12x KB Front Rack Lunge alternating\n- 20 m Suitcase Carry je Seite',
    place: 'garage',
  },
  halten: { text: '# Stillhalten\nE2MOM x 5\n- 30 s Plank\n- 30 s Hollow Hold\n- 15 s Side Plank je Seite' },
  gaenge: {
    text: '# Drei Gänge\nBuy-in: For Time, Cap 4\n- 500 m Row @ 2:05/500m\nPause 2\nHauptteil: 3 Runden For Time, Cap 12\n- 12x Box Jump\n- 9x Hang Power Clean\n- 6x Chest to Bar Pull-up\nFinisher: AMRAP in der Restzeit\n- 10x Wall Ball\n- 10x Sit-up',
    place: 'box',
  },
  park: { text: '# Tempo im Park\n5 Runden For Time, Pause 1:30\n- 800 m Run @ 4:30/km', place: 'park' },
  hyrox: {
    text: '# Hyrox zum Üben\nFor Time, Cap 60\n- 1000 m Run\n- 1000 m SkiErg\n- 1000 m Run\n- 50 m Sled Push w/ 60kg\n- 1000 m Run\n- 50 m Sled Pull w/ 40kg\n- 1000 m Run\n- 1000 m Row\n- 1000 m Run\n- 200 m Farmer Carry\n- 75x Wall Ball',
    place: 'box',
  },
  giftig: { text: '# Kurz und giftig\nFor Time, Cap 8\n- 30 cal Airbike\n- 20x Burpee Box Jump Over', place: 'box' },
  hantel: {
    text: '# Kurzhantel-Kreisel\n3 Runden For Time\n- 10x DB Snatch alternating\n- 8x Renegade Row alternating\n- 12x DB Step-up alternating\n- 10x DB Push Press',
    place: 'garage',
  },
  zug: { text: '# Zug um Zug\nEMOM x 12\n- 4x Pull-up w/ -15kg Band\n- 6x V-up', place: 'garage' },
  wechsel: { text: '# Mal dies, mal das\nEMOM x 16 im Wechsel\n- 12x Wall Ball\n- 12 cal Row', place: 'box' },
  gefuehl: { text: '# Nach Gefühl\nE2MOM x 6\n- 3x Deadlift @ RPE 8\n- 6x Strict Press @ RPE 7', place: 'box', byRpe: true },
  sonntag: {
    text: '# Langer Sonntag mit Weste, Rudern und Laufen und allem, was sonst zu kurz kommt\nAMRAP 40\n- 400 m Run w/ +10kg Weight Vest\n- 500 m Row\n- 20x Walking Lunge alternating\n- 10x Ring Row',
    place: 'box',
  },
  hotel: { text: '# Hotelzimmer\nAMRAP 10\n- 10x Push-up\n- 15x Air Squat\n- 10x V-up', description: 'Geht überall, ganz ohne Equipment.' },
  ringe: { text: '# Ringe und Stange\nAMRAP 8\n- 5x Chin-up\n- 5x Ring Dip', place: 'garage' },
  rudern: { text: '# Rudern am Stück\nFor Time\n- 5000 m Row', place: 'garage' },
  tafel: { text: '# Von der Tafel abgeschrieben\n3 Runden For Time\n- 10x Devil Press\n- 200 m Run\n- 15x Sit-up' },
  leiter: {
    text: '# Jede Runde schwerer\n4 Runden For Time, Pause 2\n- 5x Deadlift w/ 60kg +10kg je Runde\n- 8x Burpee',
    place: 'box',
  },
  einschub: {
    text: '# Alle 3 Minuten Burpees\nAMRAP 15\n- 10x KB Swing w/ 24kg\n- 10x Push-up\n- 8x Burpee alle 3 min',
    place: 'garage',
  },
  kuerzer: {
    text: '# Stationen, jede Runde kürzer\nIntervalle 60-45-30, Pause 15\n- Max Burpee\n- Max KB Swing w/ 24kg\n- Max Row',
    place: 'box',
  },
  uhr: { text: '# Nur die Uhr: 5 × 3 Minuten\nTimer: 5 x 180/60' },
  entwurf: { text: '# Noch in Arbeit\nE4MOM x 4\n- 8x Bench Press', place: 'box', draft: true },
  namenlos: { text: 'AMRAP 9\n- 9x Goblet Squat', draft: true },
} satisfies Record<string, WorkoutSpec>;
export type WorkoutKey = keyof typeof WORKOUTS;
/** Test-Workout oder Kennung aus dem Katalog. */
export type Source = WorkoutKey | `std-${string}` | `sample-${string}`;

/** Wie ein Mal ablief; ohne Angabe alles wie geplant. */
export interface Run {
  readonly source: Source;
  /** Gegenüber der geschätzten Zeit: unter 1 schneller. */
  readonly pace?: number;
  /** Vorzeitig beendet nach diesem Teil der Zeit. */
  readonly stop?: number;
  /** Nachgetragen mit diesen Minuten statt mit Timer. */
  readonly minutes?: number;
  /** Fehlt sie, ist das Mal nicht bewertet. */
  readonly review?: Omit<Review, 'rpe' | 'extraReps' | 'adjust' | 'loads' | 'targets' | 'guesses' | 'rounds'>;
  /** Gefühlte RPE je Übung neben dem Ziel, reihum. */
  readonly felt?: readonly number[];
  /** Wdh der angefangenen Runde. */
  readonly extra?: number;
  /** Übung mit weniger oder mehr Wdh. */
  readonly adjust?: readonly [exerciseId: string, reps: number];
  /** Übung mit anderem Gewicht als geplant. */
  readonly used?: readonly [exerciseId: string, kg: number];
  /** Damals geplantes Gewicht. */
  readonly was?: readonly [exerciseId: string, kg: number];
  /** War an diesem Tag geplant. */
  readonly planned?: true;
}

export interface FreeRun {
  readonly free: string;
  readonly patterns: readonly Pattern[];
  readonly minutes: number;
  readonly review: Pick<Review, 'stars' | 'sessionRpe' | 'note'>;
}

type At = readonly [week: number, weekday: number, run: Run | FreeRun];

/** Vergangene Wochen, 0 = Montag; Woche −7 bleibt ohne Training. */
export const PAST: readonly At[] = [
  [
    -52,
    5,
    { source: 'std-murph', pace: 1.1, review: { stars: 5, scale: 'scaled', sessionRpe: 10, note: 'Ohne Weste, dafür mit Freunden.' } },
  ],
  [-31, 2, { source: 'std-cindy', pace: 1.2, extra: 5, review: { stars: 3, scale: 'scaled', sessionRpe: 8 } }],
  [-27, 1, { source: 'std-fran', pace: 1.4, review: { stars: 2, scale: 'rx', sessionRpe: 10, again: true } }],
  [-23, 4, { source: 'hotel', pace: 1.1, extra: 12, review: { stars: 4, sessionRpe: 7, note: 'Dienstreise.' } }],
  [-19, 3, { source: 'std-helen', pace: 1.15, review: { stars: 4, sessionRpe: 9 } }],
  [-15, 0, { source: 'motor', pace: 1.2, extra: 14, review: { stars: 3, sessionRpe: 8 } }],
  [-12, 0, { source: 'motor', pace: 1.15, extra: 3, review: { stars: 3, sessionRpe: 8, fun: 3 }, felt: [1] }],
  [-12, 2, { source: 'halten', review: { stars: 4, sessionRpe: 6 } }],
  [-12, 5, { source: 'park', pace: 1.1, review: { stars: 4, sessionRpe: 8 } }],
  [
    -11,
    1,
    { source: 'treppe', pace: 1.4, review: { stars: 2, sessionRpe: 10, note: 'Zu schnell gestartet.' }, felt: [2], was: ['thruster', 40] },
  ],
  [-11, 3, { source: 'karussell', pace: 1.1, review: { stars: 5, sessionRpe: 8 }, felt: [0, 1, 0, 0] }],
  [-11, 5, { source: 'std-cindy', pace: 1.05, extra: 8, review: { stars: 4, sessionRpe: 8 } }],
  [
    -10,
    0,
    { source: 'fuenfer', pace: 1.1, review: { stars: 4, sessionRpe: 8, easyRpe: { 0: 4 } }, felt: [0, 0, -1], was: ['front-squat', 60] },
  ],
  [-10, 2, { source: 'hotel', extra: 20, review: { stars: 3, sessionRpe: 6 } }],
  [-10, 4, { source: 'giftig', pace: 1.1, review: { stars: 1, sessionRpe: 10, again: false, note: 'Nie wieder.' } }],
  [-10, 6, { free: 'Schwimmen', patterns: [], minutes: 40, review: { sessionRpe: 5 } }],
  [-9, 0, { source: 'motor', pace: 1.05, extra: 18, review: { stars: 4, sessionRpe: 8 }, felt: [0] }],
  [-9, 2, { source: 'hantel', pace: 1.1, review: { stars: 4, sessionRpe: 7 }, felt: [-1, 0, 0, 1] }],
  [-9, 5, { source: 'std-annie', pace: 1.1, review: { stars: 4, sessionRpe: 8 } }],
  [-8, 1, { source: 'seiten', pace: 1.1, extra: 10, review: { stars: 3, sessionRpe: 7, flow: 2 }, felt: [0, 1] }],
  [-8, 3, { source: 'std-dt', pace: 1.2, review: { stars: 4, sessionRpe: 9 }, felt: [0, 1, 1] }],
  [-8, 5, { free: 'Yoga-Kurs', patterns: ['core'], minutes: 60, review: { stars: 4, sessionRpe: 5 } }],
  [-6, 0, { source: 'zug', review: { stars: 3, sessionRpe: 6 }, felt: [-1] }],
  [-6, 2, { source: 'treppe', pace: 1.1, review: { stars: 3, sessionRpe: 9 }, used: ['thruster', 35], felt: [0] }],
  [-6, 5, { source: 'sonntag', stop: 0.6, extra: 0, review: { stars: 2, sessionRpe: 8, note: 'Regen, nach 24 Minuten abgebrochen.' } }],
  [
    -5,
    0,
    { source: 'fuenfer', review: { stars: 5, sessionRpe: 8, easyRpe: { 0: 4 }, stimulus: 5 }, felt: [0, 0, 0], was: ['front-squat', 62.5] },
  ],
  [-5, 2, { source: 'karussell', review: { stars: 4, sessionRpe: 8 }, felt: [0, 0] }],
  [-5, 3, { source: 'quartett', review: { stars: 4, sessionRpe: 9 } }],
  [-5, 5, { source: 'park', pace: 1.05, review: { stars: 4, sessionRpe: 8 } }],
  [-4, 2, { source: 'halten', review: { stars: 4, sessionRpe: 5 } }],
  [-4, 5, { source: 'hotel', pace: 0.95, extra: 9, review: { stars: 4, sessionRpe: 5 } }],
  [-3, 0, { source: 'motor', pace: 1, extra: 22, review: { stars: 4, sessionRpe: 8, fun: 4, stimulus: 5 }, felt: [0], planned: true }],
  [-3, 1, { source: 'gaenge', pace: 0.95, extra: 12, review: { stars: 5, sessionRpe: 9, again: true }, felt: [0, 0, -1] }],
  [-3, 3, { source: 'std-helen', pace: 1, review: { stars: 5, sessionRpe: 9 } }],
  [-3, 5, { source: 'hantel', minutes: 18, review: { stars: 3, sessionRpe: 7, note: 'Uhr vergessen, nachgetragen.' } }],
  [-2, 0, { source: 'gefuehl', review: { stars: 4, sessionRpe: 7 }, felt: [-1, 0] }],
  [-2, 2, { source: 'seiten', extra: 16, review: { stars: 4, sessionRpe: 7 }, felt: [0, -1], planned: true }],
  [-2, 4, { source: 'std-fran', pace: 1.1, review: { stars: 4, sessionRpe: 10, again: true }, felt: [0] }],
  [
    -2,
    6,
    {
      source: 'hyrox',
      minutes: 54,
      review: { stars: 5, sessionRpe: 9, fun: 5, times: { 0: 3_142_000 }, note: 'Schlitten war der härteste Teil.' },
    },
  ],
  [
    -1,
    0,
    {
      source: 'fuenfer',
      pace: 0.95,
      review: { stars: 5, sessionRpe: 8, easyRpe: { 0: 4 }, stimulus: 5, flow: 4 },
      felt: [-1, 0, 0],
      planned: true,
    },
  ],
  [-1, 2, { source: 'giftig', pace: 0.95, review: { stars: 3, again: true } }],
  [-1, 4, { source: 'treppe', review: { stars: 4, sessionRpe: 9 }, felt: [0], planned: true }],
  [-1, 4, { source: 'halten' }],
  [
    -1,
    6,
    {
      free: 'Wanderung mit Rucksack und viel zu viel Kuchen',
      patterns: ['gait', 'carry'],
      minutes: 150,
      review: { stars: 5, sessionRpe: 5 },
    },
  ],
];

/** Die laufende Woche: Vor heute gemacht oder verpasst, ab heute steht hier nichts mehr. */
export const THIS_WEEK: readonly (readonly [weekday: number, run: Run | 'missed'])[] = [
  [0, { source: 'motor', pace: 0.95, extra: 4, review: { stars: 5, sessionRpe: 8, fun: 5 }, felt: [-1], planned: true }],
  [1, { source: 'quartett', review: { stars: 4, sessionRpe: 8 } }],
  [2, 'missed'],
  [
    3,
    {
      source: 'gaenge',
      pace: 0.9,
      extra: 6,
      review: { stars: 4, sessionRpe: 9 },
      felt: [0, 0, 0],
      adjust: ['chest-to-bar-pull-up', -4],
      planned: true,
    },
  ],
  [4, { source: 'seiten', pace: 0.95, extra: 5, review: { stars: 4, sessionRpe: 7 }, felt: [0] }],
  [5, { source: 'std-cindy', pace: 0.95, extra: 3, review: { stars: 4, sessionRpe: 8 } }],
];

/** Verpasst: in der letzten Woche immer, in dieser am Mittwoch. */
export const MISSED: readonly [lastWeekday: number, lastWeek: Source, thisWeek: Source] = [5, 'park', 'std-annie'];

/** Ab heute, in Tagen; morgen bleibt frei. */
export const AHEAD: readonly (readonly [days: number, source: Source])[] = [
  [0, 'karussell'],
  [2, 'giftig'],
  [2, 'halten'],
  [5, 'sonntag'],
  [8, 'std-dt'],
  [10, 'fuenfer'],
  [16, 'gefuehl'],
  [24, 'hyrox'],
];

/** Eigene Sammlungen, auch mit mitgelieferten Workouts (E-273). */
export const COLLECTIONS: readonly (readonly [name: string, sources: readonly Source[]])[] = [
  ['Urlaub', ['park', 'std-cindy']],
  ['Hyrox-Vorbereitung', ['hyrox', 'motor']],
  ['Tests', ['std-fran', 'std-murph', 'std-cindy']],
];

/** Gespeicherte Module (E-285), eins davon geht nicht in der Garage. */
export const MODULES: readonly (readonly [name: string, text: string])[] = [
  ['Ganzer Körper', 'Warm-up: 3 Runden For Time\n- 8x Goblet Squat w/ 12kg\n- 8x Push-up\n- 30 s Plank'],
  ['Rudern und Mobilisieren', 'Warm-up: 2 Runden For Time\n- 250 m Row\n- 10x Air Squat\n- 10x Push-up'],
  ['Swing-Leiter', 'Hauptteil: For Time 21-15-9, Cap 10\n- KB Swing w/ 24kg\n- Burpee'],
  ['Core zum Schluss', 'Finisher: 3 Runden For Time\n- 15x V-up\n- 30 s Hollow Hold'],
  ['Zwanzig Minuten Seilspringen und Ausfallschritte im Wechsel', 'Finisher: Tabata\n- Max Single Under\n- Max Reverse Lunge'],
  ['Locker ausklingen', 'Cool-down: 2 Runden For Time\n- 100x Single Under\n- 30 s Plank'],
];

/** Ziele je Woche; davor und danach keine. */
export const GOALS: readonly (readonly [week: number, goals: Omit<WeekGoals, 'week' | 'v'>])[] = [
  [-5, { atp: 'Base 1 · W3 · Build', units: 4, minutes: 100, patterns: { squat: { units: 2 }, pull: { units: 2 }, gait: { units: 1 } } }],
  [-4, { atp: 'Base 1 · W4 · Deload', units: 2, minutes: 20, patterns: { core: { units: 2 } } }],
  [
    -3,
    {
      atp: 'Base 2 · W1 · Build',
      units: 4,
      minutes: 90,
      patterns: { squat: { units: 1 }, hinge: { units: 3 }, push: { units: 2 }, pull: { units: 2, reps: 100 }, core: { units: 1 } },
    },
  ],
  [-2, { atp: 'Base 2 · W2 · Build', units: 4, minutes: 100, patterns: { squat: { units: 2 }, hinge: { units: 3 }, push: { units: 2 } } }],
  [
    -1,
    {
      atp: 'Base 2 · W3 · Build',
      units: 5,
      minutes: 200,
      patterns: { squat: { units: 2, reps: 150 }, hinge: { units: 2 }, push: { units: 2 }, pull: { units: 2 }, core: { units: 1 } },
    },
  ],
  [
    0,
    {
      atp: 'Base 2 · W4 · Peak',
      units: 5,
      minutes: 120,
      patterns: {
        squat: { units: 2, reps: 200 },
        lunge: { units: 1 },
        hinge: { units: 3 },
        push: { units: 2, reps: 150 },
        pull: { units: 2 },
        core: { units: 1 },
        carry: { units: 1 },
        gait: { units: 1 },
      },
    },
  ],
  [
    1,
    {
      atp: 'Base 3 · W1 · Schwerpunkt Klimmzüge, Laufen und Beine',
      units: 5,
      minutes: 120,
      patterns: { squat: { units: 2 }, hinge: { units: 2 }, pull: { units: 3, reps: 120 }, gait: { units: 2 } },
    },
  ],
  [2, { atp: 'Base 3 · W2 · Build', units: 4, minutes: 110, patterns: {} }],
];
