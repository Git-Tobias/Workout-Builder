import { beforeEach, expect, test } from 'vitest';
import { libraryFilter } from '../../src/app/library-filter.svelte';
import { NO_FILTER } from '../../src/core/library/filter';
import { NO_WORKOUT_FILTER } from '../../src/core/workout/find';

const { exercises, workouts } = libraryFilter;
beforeEach(() => libraryFilter.clear());

test('Muster gelten für beide Hälften, in beide Richtungen und auch beim Abwählen (E-276)', () => {
  workouts.value = { ...workouts.value, families: ['squat', 'push'] };
  expect(exercises.value.families).toEqual(['squat', 'push']);
  exercises.value = { ...exercises.value, families: ['push'] };
  expect(workouts.value.families).toEqual(['push']);
});

test('Die Richtung von Push und Pull gilt für beide Hälften, auch beide zugleich (E-283)', () => {
  workouts.value = { ...workouts.value, families: ['push'], directions: ['pushH', 'pushV'] };
  exercises.value = { ...exercises.value, query: 'press' };
  expect(exercises.value.directions).toEqual(['pushH', 'pushV']);
  expect(workouts.value.directions).toEqual(['pushH', 'pushV']);
  exercises.value = { ...exercises.value, directions: ['pushV'] };
  expect(workouts.value.directions).toEqual(['pushV']);
});

test('Suchtext und alle übrigen Filter merkt sich jede Hälfte für sich (E-276)', () => {
  const own = { query: 'fran', sources: ['girls'], minutes: 20, category: 'hybrid', timer: 'amrap', order: 'best' } as const;
  workouts.value = { ...workouts.value, ...own, equip: ['kettlebell'], focus: ['upper'] };
  expect(exercises.value).toEqual(NO_FILTER);
  exercises.value = { ...exercises.value, query: 'swing', equip: ['barbell'], focus: ['core'] };
  expect(workouts.value).toEqual({ ...NO_WORKOUT_FILTER, ...own, equip: ['kettlebell'], focus: ['upper'] });
});

test('No Equipment gilt für beide Hälften, wie dort angetippt (E-276)', () => {
  workouts.value = { ...workouts.value, equip: ['kettlebell'] };
  exercises.value = { ...exercises.value, equip: ['barbell'] };
  // Bei den Übungen reicht eines der gewählten, bei den Workouts steht No Equipment allein.
  exercises.value = { ...exercises.value, equip: ['barbell', 'none'] };
  expect(workouts.value.equip).toEqual(['none']);
  workouts.value = { ...workouts.value, equip: ['dumbbell'] };
  expect(exercises.value.equip).toEqual(['barbell']);
  workouts.value = { ...workouts.value, equip: ['none'] };
  expect(exercises.value.equip).toEqual(['barbell', 'none']);
});

test('Zurücksetzen leert die eigene Hälfte und das Gemeinsame, der Rest der anderen bleibt (E-276)', () => {
  workouts.value = { ...workouts.value, families: ['hinge'], equip: ['none'], minutes: 20 };
  exercises.value = NO_FILTER;
  expect(workouts.value).toEqual({ ...NO_WORKOUT_FILTER, minutes: 20 });
});

test('Neu geöffnet ist alles leer (E-276)', () => {
  workouts.value = { ...workouts.value, families: ['hinge'], minutes: 20 };
  exercises.value = { ...exercises.value, query: 'swing' };
  libraryFilter.clear();
  expect([exercises.value, workouts.value]).toEqual([NO_FILTER, NO_WORKOUT_FILTER]);
});
