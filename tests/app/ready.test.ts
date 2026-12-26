import { describe, expect, it } from 'vitest';
import { builtinGear, newPlace, withGear } from '../../src/core/equipment/catalog';
import type { Location } from '../../src/core/equipment/location';
import { START_EXERCISES } from '../../src/core/library/start-exercises';
import type { Workout } from '../../src/core/timer/model';
import { needs } from '../../src/core/workout/balance';
import { atPlace, linkExercises } from '../../src/core/workout/edit';
import { startWorkouts } from '../../src/core/workout/start-workouts';
import { parseWorkoutText } from '../../src/core/workout/text';
import { equipLabelAt, exerciseEquipLabel, gearParts, needLabel } from '../../src/i18n/de';

const lib = new Map(START_EXERCISES.map((e) => [e.id, e]));
const ready = (w: Workout, loc?: Location) =>
  needs(atPlace(linkExercises(w, START_EXERCISES), lib, loc, equipLabelAt), lib, (e) => gearParts(e, lib.get(e.exerciseId ?? ''), loc)).map(
    (n) => `${needLabel(n)}: ${n.names.join(', ')}`,
  );
const text = (t: string): Workout => ({
  id: 'w',
  name: 'W',
  modules: parseWorkoutText(t, { exercises: START_EXERCISES, equipLabel: exerciseEquipLabel, newId: () => 'i' }).modules,
});

// B-091: Der Zusatz hing an jeder Übung („Pull-up Bar 9 kg“), Push-ups mit Weste fehlten.
describe('Bereitlegen (E-174)', () => {
  const murph = startWorkouts(START_EXERCISES, exerciseEquipLabel).find((s) => s.workout.name === 'Murph')?.workout;
  if (!murph) throw new Error('Murph fehlt');
  const vest = 'Run, Pull-up, Push-up, Air Squat';

  it('Murph ohne Ort: die Weste ist ein Punkt mit allen Übungen, die Stange wiegt nichts', () => {
    expect(ready(murph)).toEqual(['Running: Run', `Weight Vest 9 kg: ${vest}`, 'Pull-up Bar: Pull-up']);
  });
  it('am Ort mit dem Namen und dem Gewicht von dort', () => {
    const v = { ...builtinGear('vest'), load: { kind: 'fixed' as const, items: [{ kg: 10, count: 1 }] } };
    const loc = withGear(withGear(newPlace('p', 'Home Gym'), builtinGear('pullupBar')), v);
    expect(ready(murph, loc)).toEqual(['Running: Run', `Weight Vest 10 kg: ${vest}`, 'Pull-up Bar: Pull-up']);
  });
  it('Zusatz fehlt am Ort: kein Punkt dafür', () => {
    expect(ready(murph, withGear(newPlace('p', 'Park'), builtinGear('pullupBar')))).toEqual(['Running: Run', 'Pull-up Bar: Pull-up']);
  });
  it('weiteres Equipment ist ein eigener Punkt; einfach und doppelt genutzte Kettlebells stehen zusammen', () => {
    expect(ready(text('AMRAP 10\n- 10x DB Step-up w/ 2x15kg\n- 10x KB Swing w/ 24kg\n- 5x Double KB Swing w/ 2x16kg'))).toEqual([
      'Dumbbell 2 × 15 kg: DB Step-up',
      'Plyo Box: DB Step-up',
      'Kettlebell 24 · 2 × 16 kg: KB Swing, Double KB Swing',
    ]);
  });
  it('ohne eingetragenes Gewicht nennt der Punkt die Stückzahl', () => {
    expect(ready(text('AMRAP 10\n- 50 m Farmer Carry'))).toEqual(['2 × Kettlebell: Farmer Carry']);
  });
});
