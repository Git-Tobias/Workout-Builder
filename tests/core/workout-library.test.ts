import { describe, expect, it } from 'vitest';
import { daysBetween } from '../../src/core/calendar/dates';
import { blankExercise } from '../../src/core/library/edit';
import type { BodyFocus, Exercise } from '../../src/core/library/exercise';
import { START_EXERCISES } from '../../src/core/library/start-exercises';
import type { TimerView } from '../../src/core/timer/engine';
import { SAMPLE_WORKOUTS } from '../../src/core/timer/samples';
import { newModule, newWorkout } from '../../src/core/workout/edit';
import { describeWorkouts, filterWorkouts, NO_WORKOUT_FILTER, workoutsWith } from '../../src/core/workout/find';
import { parseHistoryEntry, recordOf, usageByWorkout } from '../../src/core/workout/history';
import { parseWorkout } from '../../src/core/workout/schema';
import { startWorkouts } from '../../src/core/workout/start-workouts';

const stock = startWorkouts(START_EXERCISES, () => 'Gerät');
const all = describeWorkouts(
  [
    ...SAMPLE_WORKOUTS.map((workout) => ({ workout, source: 'sample' as const })),
    ...stock.map((s) => ({ workout: s.workout, source: s.group })),
  ],
  START_EXERCISES,
);
const names = (f: Partial<typeof NO_WORKOUT_FILTER>) => filterWorkouts(all, { ...NO_WORKOUT_FILTER, ...f }).map((w) => w.workout.name);

describe('Workout-Bibliothek: Suche und Filter (E-141)', () => {
  it('Startbestand besteht die Prüfung, mit der Kopien gespeichert werden', () => {
    for (const s of stock) expect(parseWorkout(s.workout).ok, s.workout.name).toBe(true);
  });
  it('ohne Filter alles in der gegebenen Reihenfolge', () => {
    expect(names({})).toEqual(all.map((w) => w.workout.name));
  });
  it('Suche findet Name und Übung, jedes Wort muss passen, Schreibweise egal', () => {
    expect(names({ query: 'fran' })).toEqual(['Fran']);
    expect(names({ query: 'thruster pullup' })).toEqual(expect.arrayContaining(['Fran', 'Jackie']));
    expect(names({ query: 'thruster pullup' })).not.toContain('Cindy');
    expect(names({ query: 'zzz' })).toEqual([]);
  });
  it('Herkunft und Muster: alle gewählten Muster müssen vorkommen', () => {
    expect(names({ sources: ['heroes'] })).toEqual(['Murph', 'Nate', 'DT', 'JT']);
    const pullSquat = names({ families: ['pull', 'squat'] });
    expect(pullSquat).toContain('Cindy');
    expect(pullSquat).not.toContain('Annie');
  });
  it('Body Focus und Equipment: jeder gewählte Tag kommt in einer Übung vor (E-169)', () => {
    expect(names({ equip: ['barbell', 'erg'] })).toEqual(['Jackie']);
    expect(names({ equip: ['kettlebell'] })).toContain('Helen');
    const upperBodyweight = names({ focus: ['upper'], equip: ['bodyweight'] });
    expect(upperBodyweight).toContain('Cindy');
    expect(upperBodyweight).not.toContain('DT');
  });
  it('Muster auch aus Zeit- und Strecken-Übungen (B-025): Murph hat Gait, Planks sind Core', () => {
    expect(all.find((w) => w.workout.name === 'Murph')?.families).toContain('gait');
    expect(all.find((w) => w.workout.name === 'E2MOM Core auf Zeit')?.families).toEqual(['core']);
    expect(names({ families: ['gait'] })).toEqual(expect.arrayContaining(['Helen', 'Murph', 'Nancy']));
  });
  it('Dauer und Muster sind geschätzt, Cindy dauert 20 min', () => {
    const cindy = all.find((w) => w.workout.name === 'Cindy');
    expect(Math.round((cindy?.sec ?? 0) / 60)).toBe(20);
    expect(cindy?.families).toEqual(expect.arrayContaining(['pull', 'push', 'squat']));
  });
});

describe('Body Focus bei Workouts: nur der Hauptfokus zählt (E-193, E-195)', () => {
  // Feste Testdaten statt Startbestand (P-09): je Übung ein Workout, dazu eines aus zwei Übungen.
  const exercise = (id: string, focus: Exercise['focus']) => ({ ...blankExercise(id), name: id, ...(focus ? { focus } : {}) });
  const lib = [
    exercise('press', ['upper']),
    exercise('swing', ['lower', 'core']),
    exercise('thruster', ['full']),
    exercise('situp', ['core']),
  ];
  const workout = (name: string, ...ids: string[]) => ({
    source: 'own' as const,
    workout: {
      ...newWorkout(name, 'm', 0),
      name,
      modules: [
        {
          ...newModule('m'),
          entries: ids.map((id) => ({
            id,
            name: id,
            exerciseId: id,
            measure: 'reps' as const,
            dose: { mode: 'fixed' as const, value: 5 },
          })),
        },
      ],
    },
  });
  const list = describeWorkouts(
    [
      workout('nur Press', 'press'),
      workout('nur Swing', 'swing'),
      workout('nur Thruster', 'thruster'),
      workout('Press und Swing', 'press', 'swing'),
      workout('Thruster und Sit-up', 'thruster', 'situp'),
    ],
    lib,
  );
  const found = (...focus: BodyFocus[]) => filterWorkouts(list, { ...NO_WORKOUT_FILTER, focus }).map((w) => w.workout.name);

  it('ein weiterer Body Focus zählt nicht: „Core“ findet Swings nicht', () => {
    expect(found('core')).toEqual(['Thruster und Sit-up']);
    expect(found('lower')).toEqual(['nur Swing', 'Press und Swing']);
  });
  it('Upper + Lower findet auch Full, mit Core dazu ebenso', () => {
    expect(found('upper', 'lower')).toEqual(['nur Thruster', 'Press und Swing', 'Thruster und Sit-up']);
    expect(found('upper', 'lower', 'core')).toEqual(['nur Thruster', 'Thruster und Sit-up']);
  });
  it('einzeln oder mit Core allein findet Upper kein Full', () => {
    expect(found('upper')).toEqual(['nur Press', 'Press und Swing']);
    expect(found('upper', 'core')).toEqual([]);
  });
});

describe('Verlauf (E-141)', () => {
  const w = all[0]?.workout ?? { id: 'w', name: 'W', modules: [] };
  const result = { moduleIndex: 0, startMs: 0, endMs: 600_000, splitsMs: [], rounds: 0, capped: false, skipped: false };
  const view = { status: 'done', workoutMs: 610_000, results: [result] } as unknown as TimerView;

  it('nur ein beendetes Workout mit Ergebnis wird behalten, und der Eintrag besteht die Prüfung', () => {
    const r = recordOf(w, view, 'r1', 1_000, '2026-12-17');
    expect(r).toMatchObject({ workoutId: w.id, grossMs: 610_000, date: '2026-12-17', v: 1 });
    expect(parseHistoryEntry(r).ok).toBe(true);
    expect(recordOf(w, { ...view, results: [] } as TimerView, 'r2', 1, '2026-12-17')).toBeUndefined();
    expect(recordOf(w, { ...view, status: 'running' } as TimerView, 'r3', 1, '2026-12-17')).toBeUndefined();
  });
  it('ungültige Einträge fallen durch', () => {
    const r = recordOf(w, view, 'r1', 1_000, '2026-12-17');
    expect(parseHistoryEntry({ ...r, date: '17.12.2026' }).ok).toBe(false);
    expect(parseHistoryEntry({ ...r, grossMs: -1 }).ok).toBe(false);
  });
  it('wie oft und wann zuletzt, je Workout', () => {
    const base = { id: 'x', workoutId: 'x', date: '', endedAt: 0, grossMs: 0, results: [], workout: w, v: 1 as const };
    const rec = (id: string, date: string) => ({ ...base, id, date, workoutId: id.slice(0, 1) });
    const u = usageByWorkout([rec('a1', '2026-12-10'), rec('a2', '2026-12-15'), rec('a3', '2026-12-01'), rec('b1', '2026-11-30')]);
    expect(u.get('a')).toEqual({ count: 3, last: '2026-12-15' });
    expect(u.get('b')).toEqual({ count: 1, last: '2026-11-30' });
  });
  it('Tage zwischen zwei Daten, über Monats- und Jahreswechsel und die Zeitumstellung', () => {
    expect(daysBetween('2026-12-15', '2026-12-17')).toBe(2);
    expect(daysBetween('2026-12-31', '2027-01-01')).toBe(1);
    expect(daysBetween('2026-03-28', '2026-03-30')).toBe(2);
  });
});

describe('Steckbrief „In Workouts“ (E-182)', () => {
  const entry = { id: 'e', name: 'Front Squat', measure: 'reps', dose: { mode: 'fixed', value: 5 } } as const;
  const wod = (id: string, ...entries: { id: string; name: string; exerciseId?: string }[]) => ({
    source: 'own' as const,
    workout: {
      id,
      name: id,
      modules: [
        {
          id: 'm',
          role: '',
          title: '',
          format: { kind: 'amrap', durationSec: 60 } as const,
          transition: { kind: 'direct' } as const,
          entries: entries.map((e) => ({ ...entry, ...e })),
        },
      ],
    },
  });
  const ids = (list: ReturnType<typeof wod>[], id: string) => workoutsWith(list, START_EXERCISES, id).map((w) => w.workout.id);
  it('findet die Übung in jedem Modul, je Workout einmal, in der Reihenfolge der Liste', () => {
    const twice = wod(
      'b',
      { id: '1', name: 'Front Squat', exerciseId: 'front-squat' },
      { id: '2', name: 'Front Squat', exerciseId: 'front-squat' },
    );
    const other = wod('x', { id: '1', name: 'Back Squat', exerciseId: 'back-squat' });
    expect(ids([twice, other, wod('a', { id: '1', name: 'Front Squat', exerciseId: 'front-squat' })], 'front-squat')).toEqual(['b', 'a']);
  });
  it('ein Eintrag ohne Verknüpfung zählt über den Namen, ein verknüpfter nur über die Übung', () => {
    const list = [
      wod('name', { id: '1', name: 'front squat' }),
      wod('renamed', { id: '1', name: 'Front Squat', exerciseId: 'back-squat' }),
    ];
    expect(ids(list, 'front-squat')).toEqual(['name']);
    expect(ids(list, 'back-squat')).toEqual(['renamed']);
  });
  it('kennt den Startbestand: Thruster in Fran, nicht in Cindy', () => {
    const list = stock.map((s) => ({ workout: s.workout, source: s.group }));
    const found = workoutsWith(list, START_EXERCISES, 'thruster').map((w) => w.workout.name);
    expect(found).toContain('Fran');
    expect(found).not.toContain('Cindy');
  });
});
