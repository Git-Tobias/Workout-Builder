import type { Workout } from './model';

// Beispiel-Workouts für Meilenstein 1, bis Editor und Bibliothek kommen (Meilenstein 2).
// Lasten sind allgemeine Beispielwerte (übliche KB-Größen), keine persönlichen Werte (E-007).

const direct = { kind: 'direct' } as const;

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
            equipment: 'Kettlebell',
          },
          { id: 'e2', name: 'Pull-up', measure: 'reps', dose: { mode: 'schema', factor: 1 } },
          { id: 'e3', name: 'Double Under', measure: 'reps', dose: { mode: 'schema', factor: 2 } },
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
          { id: 'e5', name: 'KB Swing', measure: 'reps', dose: { mode: 'fixed', value: 8 }, load: { range: 'Moderate', kg: 24 } },
          {
            id: 'e6',
            name: 'Push-up',
            measure: 'reps',
            dose: { mode: 'fixed', value: 10 },
            load: { range: 'Moderate', kg: 10, kind: 'added' },
            equipment: 'Weste',
          },
          { id: 'e7', name: 'KB Swing', measure: 'reps', dose: { mode: 'fixed', value: 15 }, load: { range: 'Light', kg: 16 } },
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
        entries: [{ id: 'e1', name: 'Airbike', measure: 'calories', dose: { mode: 'max' } }],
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
            cue: 'Hüfte explosiv, Arme locker',
          },
          { id: 'e3', name: 'Push-up', measure: 'reps', dose: { mode: 'fixed', value: 10 } },
          {
            id: 'e4',
            name: 'Goblet Squat',
            measure: 'reps',
            dose: { mode: 'fixed', value: 10 },
            load: { range: 'Moderate', kg: 24 },
            equipment: 'Kettlebell',
          },
        ],
      },
      {
        id: 'm3',
        role: 'Buy-out',
        title: 'For Time',
        format: { kind: 'forTime', rounds: 1, capSec: 3 * 60 },
        transition: direct,
        entries: [{ id: 'e5', name: 'Airbike', measure: 'calories', dose: { mode: 'fixed', value: 20 } }],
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
            equipment: 'Band',
          },
          { id: 'e2', name: 'Toes-to-Bar', measure: 'reps', dose: { mode: 'fixed', value: 10 } },
          { id: 'e3', name: 'KB Gorilla Row', measure: 'reps', dose: { mode: 'fixed', value: 12 }, load: { range: 'Moderate', kg: 20 } },
          { id: 'e4', name: 'Plank', measure: 'seconds', dose: { mode: 'fixed', value: 30 } },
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
          { id: 'e1', name: 'Plank', measure: 'seconds', dose: { mode: 'fixed', value: 40 } },
          { id: 'e2', name: 'Hollow Hold', measure: 'seconds', dose: { mode: 'fixed', value: 30 } },
          { id: 'e3', name: 'Wall Sit', measure: 'seconds', dose: { mode: 'fixed', value: 30 } },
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
