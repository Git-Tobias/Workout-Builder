// Startbestand der Workout-Bibliothek (E-036, E-118, Doku 15 „Startbestand“): KB-Komplexe, Benchmarks
// („The Girls“) und Hero-WODs als Vorlagen, damit die Bibliothek nicht leer startet. Geschrieben in der
// Text-Schreibweise (E-140) und beim Laden gelesen; Lasten sind die öffentlichen Rx-Angaben, nie Tobis Werte (E-007).
// Quelle: CrossFit-Benchmark-Archiv und Dan John (Doku referenzen/beispiel-workouts.md).
import type { Exercise } from '../library/exercise';
import type { Workout } from '../timer/model';
import { parseWorkoutText, type UnknownName } from './text';

export const START_GROUPS = ['kb', 'girls', 'heroes'] as const;
export type StartGroup = (typeof START_GROUPS)[number];

interface Spec {
  readonly id: string;
  readonly group: StartGroup;
  readonly text: string;
  readonly description?: string;
}

const SPECS: readonly Spec[] = [
  {
    id: 'std-humane-burpee',
    group: 'kb',
    text: '# Humane Burpee\nFor Time 5-4-3-2-1\n- 15x KB Swing\n- Goblet Squat\n- Push-up',
    description: 'Dan John: je Runde 15 Swings, dazu Goblet Squats und Push-ups von 5 abwärts.',
  },
  { id: 'std-cindy', group: 'girls', text: '# Cindy\nAMRAP 20\n- 5x Pull-up\n- 10x Push-up\n- 15x Air Squat' },
  { id: 'std-chelsea', group: 'girls', text: '# Chelsea\nEMOM x 30\n- 5x Pull-up\n- 10x Push-up\n- 15x Air Squat' },
  { id: 'std-helen', group: 'girls', text: '# Helen\n3 Runden For Time\n- 400 m Run\n- 21x American KB Swing w/ 24kg\n- 12x Pull-up' },
  { id: 'std-eva', group: 'girls', text: '# Eva\n5 Runden For Time\n- 800 m Run\n- 30x American KB Swing w/ 32kg\n- 30x Pull-up' },
  { id: 'std-fran', group: 'girls', text: '# Fran\nFor Time 21-15-9\n- Thruster w/ 42,5kg\n- Pull-up' },
  { id: 'std-karen', group: 'girls', text: '# Karen\nFor Time\n- 150x Wall Ball w/ 9kg' },
  { id: 'std-angie', group: 'girls', text: '# Angie\nFor Time\n- 100x Pull-up\n- 100x Push-up\n- 100x Sit-up\n- 100x Air Squat' },
  {
    id: 'std-barbara',
    group: 'girls',
    text: '# Barbara\n5 Runden For Time\n- 20x Pull-up\n- 30x Push-up\n- 40x Sit-up\n- 50x Air Squat',
    description: 'Original mit 3 min Pause nach jeder Runde; die Rundenpause stellst du im Timer von Hand.',
  },
  { id: 'std-annie', group: 'girls', text: '# Annie\nFor Time 50-40-30-20-10\n- Double Under\n- Sit-up' },
  { id: 'std-mary', group: 'girls', text: '# Mary\nAMRAP 20\n- 5x Handstand Push-up\n- 5x Pistol alternating\n- 15x Pull-up' },
  { id: 'std-jackie', group: 'girls', text: '# Jackie\nFor Time\n- 1000 m Row\n- 50x Thruster w/ 20kg\n- 30x Pull-up' },
  { id: 'std-nancy', group: 'girls', text: '# Nancy\n5 Runden For Time\n- 400 m Run\n- 15x Overhead Squat w/ 42,5kg' },
  {
    id: 'std-murph',
    group: 'heroes',
    text: '# Murph\nFor Time\n- 1600 m Run w/ +9kg Weight Vest\n- 100x Pull-up w/ +9kg Weight Vest\n- 200x Push-up w/ +9kg Weight Vest\n- 300x Air Squat w/ +9kg Weight Vest\n- 1600 m Run w/ +9kg Weight Vest',
    description: 'Mit Weste. Pull-ups, Push-ups und Squats darfst du beliebig aufteilen, z. B. 20 Runden 5-10-15.',
  },
  {
    id: 'std-nate',
    group: 'heroes',
    text: '# Nate\nAMRAP 20\n- 2x Ring Muscle-up\n- 4x Handstand Push-up\n- 8x American KB Swing w/ 32kg',
  },
  {
    id: 'std-dt',
    group: 'heroes',
    text: '# DT\n5 Runden For Time\n- 12x Deadlift w/ 70kg\n- 9x Hang Power Clean w/ 70kg\n- 6x Push Jerk w/ 70kg',
  },
  { id: 'std-jt', group: 'heroes', text: '# JT\nFor Time 21-15-9\n- Handstand Push-up\n- Ring Dip\n- Push-up' },
];

export interface StartWorkout {
  readonly group: StartGroup;
  readonly workout: Workout;
  /** Sollte leer sein; der Test prüft es für die Standard-Bibliothek. */
  readonly unknown: readonly UnknownName[];
}

/** Liest den Startbestand mit der Bibliothek; Kennungen sind fest, damit Verlauf und Planung sie wiederfinden. */
export function startWorkouts(exercises: readonly Exercise[], equipLabel: (e: Exercise) => string | undefined): StartWorkout[] {
  return SPECS.map((s) => {
    let n = 0;
    const parsed = parseWorkoutText(s.text, { exercises, equipLabel, newId: () => `${s.id}-${++n}` });
    return {
      group: s.group,
      unknown: parsed.unknown,
      workout: { id: s.id, name: parsed.name ?? s.id, ...(s.description ? { description: s.description } : {}), modules: parsed.modules },
    };
  });
}
