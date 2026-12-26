import type { Workout } from './model';

// Beispiel-Workouts, die jede Timer-Art und jeden Seitenablauf einmal zeigen (Bibliothek „Beispiele“).
// Lasten sind allgemeine Beispielwerte (übliche KB-Größen), keine persönlichen Werte (E-007).
// Übungen stehen mit Namen und Equipment da; catalog.ts verknüpft sie mit den Startübungen (E-127).

const direct = { kind: 'direct' } as const;
const KB = 'Kettlebell';
const BAR = 'Pull-up Bar';

export const SAMPLE_WORKOUTS: readonly Workout[] = [
  {
    id: 'sample-21-15-9-finisher',
    name: '21-15-9 & Swing-Finisher',
    description: 'Teil 1 schnell, Sätze möglichst am Stück. Im Finisher gleichmäßig weiterarbeiten.',
    modules: [
      {
        id: 'm1',
        role: 'Hauptteil',
        title: 'For Time',
        format: { kind: 'forTime', rounds: 3, capSec: 15 * 60 },
        schema: [21, 15, 9],
        transition: direct,
        entries: [
          {
            id: 'e1',
            name: 'Goblet Squat',
            measure: 'reps',
            dose: { mode: 'schema', factor: 1 },
            load: { range: 'Light', kg: 16 },
            equipment: KB,
          },
          { id: 'e2', name: 'Pull-up', measure: 'reps', dose: { mode: 'schema', factor: 1 }, equipment: BAR },
          { id: 'e3', name: 'Double Under', measure: 'reps', dose: { mode: 'schema', factor: 2 }, equipment: 'Jump Rope' },
          { id: 'e4', name: 'Run', measure: 'meters', dose: { mode: 'fixed', value: 200 } },
        ],
      },
      {
        id: 'm2',
        role: 'Finisher',
        title: 'AMRAP in der Restzeit',
        format: { kind: 'amrapUntilCap' },
        transition: direct,
        entries: [
          {
            id: 'e5',
            name: 'KB Swing',
            measure: 'reps',
            dose: { mode: 'fixed', value: 8 },
            load: { range: 'Moderate', kg: 24 },
            equipment: KB,
          },
          {
            id: 'e6',
            name: 'Push-up',
            measure: 'reps',
            dose: { mode: 'fixed', value: 10 },
            load: { range: 'Moderate', kg: 10, kind: 'added' },
            equipment: 'Weight Vest',
          },
          {
            id: 'e7',
            name: 'KB Swing',
            measure: 'reps',
            dose: { mode: 'fixed', value: 15 },
            load: { range: 'Light', kg: 16 },
            equipment: KB,
          },
        ],
      },
    ],
  },
  {
    id: 'sample-kb-hinge-push',
    name: 'KB Hinge & Push',
    description: 'Buy-in kurz und hart, AMRAP gleichmäßig, Buy-out alles geben.',
    modules: [
      {
        id: 'm1',
        role: 'Buy-in',
        title: 'Tabata 8 × 20/10',
        format: { kind: 'intervals', workSec: 20, restSec: 10, rounds: 8, skipLastRest: true },
        transition: { kind: 'rest', sec: 60 },
        entries: [{ id: 'e1', name: 'Airbike', measure: 'calories', dose: { mode: 'max' }, equipment: 'Airbike' }],
      },
      {
        id: 'm2',
        role: 'Hauptteil',
        title: 'AMRAP 20',
        format: { kind: 'amrap', durationSec: 20 * 60 },
        transition: { kind: 'countdown', sec: 30 },
        entries: [
          {
            id: 'e2',
            name: 'KB Swing',
            measure: 'reps',
            dose: { mode: 'fixed', value: 15 },
            load: { range: 'Light', kg: 20 },
            equipment: KB,
            cue: 'Hüfte explosiv, Arme locker',
          },
          { id: 'e3', name: 'Push-up', measure: 'reps', dose: { mode: 'fixed', value: 10 } },
          {
            id: 'e4',
            name: 'Goblet Squat',
            measure: 'reps',
            dose: { mode: 'fixed', value: 10 },
            load: { range: 'Moderate', kg: 24 },
            equipment: KB,
          },
        ],
      },
      {
        id: 'm3',
        role: 'Buy-out',
        title: 'For Time',
        format: { kind: 'forTime', rounds: 1, capSec: 3 * 60 },
        transition: direct,
        entries: [{ id: 'e5', name: 'Airbike', measure: 'calories', dose: { mode: 'fixed', value: 20 }, equipment: 'Airbike' }],
      },
    ],
  },
  {
    id: 'sample-e3mom-pull-core',
    name: 'E3MOM Pull & Core',
    description: 'Je Fenster die ganze Runde, der Rest des Fensters ist Pause.',
    modules: [
      {
        id: 'm1',
        role: 'Hauptteil',
        title: 'E3MOM × 8',
        format: { kind: 'everyX', intervalSec: 180, rounds: 8 },
        transition: direct,
        entries: [
          {
            id: 'e1',
            name: 'Pull-up',
            measure: 'reps',
            dose: { mode: 'fixed', value: 8 },
            load: { range: 'Moderate', kg: 10, kind: 'assist' },
            equipment: `${BAR} + Band`,
          },
          { id: 'e2', name: 'Toes-to-Bar', measure: 'reps', dose: { mode: 'fixed', value: 10 }, equipment: BAR },
          {
            id: 'e3',
            name: 'KB Gorilla Row',
            measure: 'reps',
            dose: { mode: 'fixed', value: 6 },
            load: { range: 'Moderate', kg: 20, count: 2 },
            equipment: KB,
            sides: 'alternating',
          },
          { id: 'e4', name: 'Plank', measure: 'seconds', dose: { mode: 'fixed', value: 30 } },
        ],
      },
    ],
  },
  {
    id: 'sample-single-double',
    name: 'Einseitig & Double KB',
    description: 'Seiten je Runde wechseln; die Zeit-Übung am Ende schließt die Runde von selbst ab.',
    modules: [
      {
        id: 'm1',
        role: 'Hauptteil',
        title: '3 Runden For Time',
        format: { kind: 'forTime', rounds: 3, capSec: 12 * 60 },
        transition: { kind: 'rest', sec: 60 },
        entries: [
          {
            id: 'e1',
            name: 'Double KB Front Squat',
            measure: 'reps',
            dose: { mode: 'fixed', value: 10 },
            load: { range: 'Moderate', kg: 16, count: 2 },
            equipment: KB,
          },
          {
            id: 'e2',
            name: 'Single Arm KB Swing',
            measure: 'reps',
            dose: { mode: 'fixed', value: 8 },
            load: { range: 'Moderate', kg: 16 },
            equipment: KB,
            sides: 'sequential',
          },
          { id: 'e3', name: 'Side Plank', measure: 'seconds', dose: { mode: 'fixed', value: 20 }, sides: 'sequential' },
        ],
      },
      {
        id: 'm2',
        role: 'Finisher',
        title: 'EMOM × 6',
        format: { kind: 'everyX', intervalSec: 60, rounds: 6 },
        transition: direct,
        entries: [
          {
            id: 'e4',
            name: 'Single Arm KB Clean & Press',
            measure: 'reps',
            dose: { mode: 'fixed', value: 5 },
            load: { range: 'Heavy', kg: 16 },
            equipment: KB,
            sides: 'perRound',
          },
          { id: 'e5', name: 'Air Squat', measure: 'reps', dose: { mode: 'fixed', value: 10 } },
        ],
      },
    ],
  },
  {
    id: 'sample-e2mom-core-hold',
    name: 'E2MOM Core auf Zeit',
    description: 'Nur Haltezeiten: Der Timer wählt die Übungen selbst, der Rest des Fensters ist Pause.',
    modules: [
      {
        id: 'm1',
        role: 'Hauptteil',
        title: 'E2MOM × 4',
        format: { kind: 'everyX', intervalSec: 120, rounds: 4 },
        transition: direct,
        entries: [
          { id: 'e1', name: 'Plank', measure: 'seconds', dose: { mode: 'fixed', value: 30 } },
          { id: 'e2', name: 'Hollow Hold', measure: 'seconds', dose: { mode: 'fixed', value: 30 } },
          { id: 'e3', name: 'Side Plank', measure: 'seconds', dose: { mode: 'fixed', value: 20 }, sides: 'sequential' },
        ],
      },
    ],
  },
  {
    id: 'timer-tabata',
    name: 'Nur Timer: Tabata',
    description: 'Ohne Übungen: Der Timer zeigt die Schritte, du füllst sie selbst.',
    modules: [
      {
        id: 'm1',
        role: 'Timer',
        title: 'Tabata 8 × 20/10',
        format: { kind: 'intervals', workSec: 20, restSec: 10, rounds: 8, skipLastRest: true },
        transition: direct,
        entries: [],
      },
    ],
  },
];
