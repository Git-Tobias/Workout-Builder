// Filter der Bibliothek (E-244), Sätze aus docs/spezifikation/bibliothek.md und start.md. Feste Testdaten statt Startbestand (P-09).
import { describe, expect, it } from 'vitest';
import { fitting } from '../../src/core/calendar/suggest';
import { builtinGear, newPlace, withGear } from '../../src/core/equipment/catalog';
import { feasibleAt } from '../../src/core/equipment/location';
import { blankExercise } from '../../src/core/library/edit';
import type { Exercise } from '../../src/core/library/exercise';
import { filterExercises, isFiltered, NO_FILTER } from '../../src/core/library/filter';
import { type CategoryFilter, needsNothing, only, toggleEquip, toggleFamily } from '../../src/core/library/tags';
import { RANGE_REPS } from '../../src/core/rules/ranges';
import type { Entry, Load, Module } from '../../src/core/timer/model';
import type { Category } from '../../src/core/workout/category';
import { newModule, newWorkout } from '../../src/core/workout/edit';
import {
  describeWorkouts,
  filterWorkouts,
  fitsMinutes,
  isFilteredWorkouts,
  NO_WORKOUT_FILTER,
  type SourcedWorkout,
  sortWorkouts,
  type WorkoutFilter,
} from '../../src/core/workout/find';

const ex = (name: string, x: Partial<Exercise> = {}): Exercise => ({ ...blankExercise(name), name, ...x });
const LIB: Exercise[] = [
  ex('Air Squat', { patterns: ['squat'] }),
  ex('Handstand Push-up', { patterns: ['pushV'], aliases: ['HSPU'] }),
  ex('Pull-up', { patterns: ['pullV'], equipment: 'pullupBar' }),
  ex('Run', { patterns: ['gait'], equipment: 'run', tempi: ['pace'] }),
  ex('Row', { equipment: 'rower', tempi: ['split500'] }),
  ex('KB Swing', { patterns: ['hinge'], equipment: 'kettlebell', aliases: ['Russian Swing'] }),
  ex('Deadlift', { patterns: ['hinge'], equipment: 'barbell' }),
  ex('Bar Hop', { patterns: ['jump'], second: 'barbell' }),
];

type Row = [name: string, value?: number | 'max', more?: { load?: Load; measure?: Entry['measure'] }];
const entry = ([name, value = 5, more = {}]: Row, i: number): Entry => ({
  id: `${i}`,
  name,
  exerciseId: name,
  measure: more.measure ?? 'reps',
  dose: value === 'max' ? { mode: 'max' } : { mode: 'fixed', value },
  ...(more.load ? { load: more.load } : {}),
});
const mod = (rows: Row[], x: Partial<Module> = {}): Module => ({ ...newModule('m'), entries: rows.map(entry), ...x });
const wod = (name: string, modules: Module[], source: SourcedWorkout['source'] = 'own'): SourcedWorkout => ({
  source,
  workout: { ...newWorkout(name, 'm', 0), name, modules },
});
const describeOne = (...modules: Module[]) => {
  const [w] = describeWorkouts([wod('W', modules)], LIB);
  if (!w) throw new Error('Workout fehlt');
  return w;
};
const found = (list: SourcedWorkout[], f: Partial<WorkoutFilter>) =>
  filterWorkouts(describeWorkouts(list, LIB), { ...NO_WORKOUT_FILTER, ...f }).map((w) => w.workout.name);

describe('„No Equipment“ (E-244)', () => {
  it('Übungen ohne Gerät und Laufen, nicht an der Stange und nicht mit weiterem Equipment', () => {
    const names = filterExercises(LIB, { ...NO_FILTER, equip: ['none'] }).map((e) => e.name);
    expect(names).toEqual(['Air Squat', 'Handstand Push-up', 'Run']);
    expect(needsNothing(ex('Bar Hop', { second: 'barbell' }))).toBe(false);
  });
  it('Workouts nur, wenn keine Übung etwas braucht', () => {
    const list = [
      wod('Hotel', [mod([['Air Squat'], ['Run', 400, { measure: 'meters' }]])]),
      wod('Stange', [mod([['Air Squat'], ['Pull-up']])]),
      wod('Weste', [mod([['Air Squat', 5, { load: { kg: 5, kind: 'added' } }]])]),
      wod('Unbekannt', [mod([['Air Squat'], ['Gelöscht']])]),
    ];
    expect(found(list, { equip: ['none'] })).toEqual(['Hotel']);
  });
  it('ein Zusatzgewicht zählt auch, wenn der Ort des Workouts es nicht hat', () => {
    // Dort gilt nur BW, das Ziel bleibt (E-163).
    const weste = wod('Weste', [mod([['Air Squat', 5, { load: { want: 10, kind: 'added' } }]])]);
    expect(found([weste], { equip: ['none'] })).toEqual([]);
  });
  it('steht bei Workouts allein: es wählt anderes Equipment ab und umgekehrt', () => {
    expect(toggleEquip(['kettlebell', 'erg'], 'none')).toEqual(['none']);
    expect(toggleEquip(['none'], 'kettlebell')).toEqual(['kettlebell']);
    expect(toggleEquip(['kettlebell'], 'erg')).toEqual(['kettlebell', 'erg']);
    expect(toggleEquip(['none'], 'none')).toEqual([]);
  });
});

describe('Die Liste folgt dem Steckbrief wie das Briefing (B-196, P-29)', () => {
  const from = { range: 'Moderate', fromRange: true } as const;
  const one = (name: string, load: Load, x: Partial<Exercise>, bw?: number) => {
    const known = LIB.map((e) => (e.name === name ? { ...e, ...x } : e));
    const [w] = describeWorkouts([wod('W', [mod([[name, 5, { load }]])])], known, bw);
    if (!w) throw new Error('Workout fehlt');
    return w;
  };
  it('kommt im Bereich ein Zusatzgewicht dazu, ist es kein „No Equipment“ mehr', () => {
    const open: Load = { ...from, kind: 'bodyweight' };
    expect(one('Air Squat', open, {}, 80).equip).toContain('none');
    expect(one('Air Squat', open, { extras: ['vest'], bwTotals: { moderate: 90 } }, 80).equip).not.toContain('none');
  });
  it('fällt der Zusatz im Bereich weg, ist es wieder „No Equipment“', () => {
    expect(one('Air Squat', { ...from, kind: 'added', kg: 10, total: 90 }, { extras: ['vest'] }, 80).equip).toContain('none');
  });
  it('eine geänderte Anzahl gleichzeitig zählt auch für den Ort', () => {
    const { needs } = one('KB Swing', { ...from, kg: 20, count: 2 }, { equipmentCount: 1, weights: { moderate: 20 } });
    expect(needs.map((n) => n.equipmentCount)).toEqual([1]);
  });
});

describe('Kategorie eines Workouts (E-244)', () => {
  const RUN: Row = ['Run', 400, { measure: 'meters' }];
  const cases: [string, Module[], Category[]][] = [
    ['Laufen und Stationen', [mod([RUN, ['KB Swing', 21]])], ['hybrid']],
    ['Ergometer und Stationen, in getrennten Modulen', [mod([['Row', 500, { measure: 'meters' }]]), mod([['Air Squat', 50]])], ['hybrid']],
    ['nur Laufen und Rudern', [mod([RUN, ['Row', 500, { measure: 'meters' }]])], ['endurance']],
    ['nur Laufen ist kein Bodyweight', [mod([RUN])], ['endurance']],
    ['nur Körpergewicht, auch an der Stange', [mod([['Air Squat', 15], ['Pull-up']])], ['bodyweight']],
    ['schwer mit höchstens 8 Wdh (E-317)', [mod([['Deadlift', 8]])], ['power']],
    ['Klimmzug mit Zusatzgewicht', [mod([['Deadlift'], ['Pull-up', 5, { load: { kg: 10, kind: 'added' } }]])], ['power']],
    ['mehr als 8 Wdh', [mod([['Deadlift', 9]])], []],
    ['wenige Wdh, aber leichter Bereich', [mod([['Deadlift', 5, { load: { range: 'Light' } }]])], []],
    ['ein Teil ohne Gewicht: Power gilt nur für das ganze Workout', [mod([['Deadlift'], ['Air Squat']])], []],
    ['Max ohne Bereich ist nicht sicher schwer', [mod([['Deadlift', 'max']])], []],
    ['Max im schweren Bereich', [mod([['Deadlift', 'max', { load: { range: 'Heavy' } }]])], ['power']],
    ['unbekannte Übung passt nie zu „nur …“', [mod([['Air Squat'], ['Gelöscht']])], []],
    ['noch ohne Übungen', [mod([])], []],
  ];
  it.each(cases)('%s', (_, modules, categories) => {
    expect(describeOne(...modules).categories).toEqual(categories);
  });
  it('im Schema zählt der größte Satz', () => {
    const at = (schema: number[]) =>
      describeOne(
        mod([], {
          format: { kind: 'forTime', rounds: schema.length },
          schema,
          entries: [{ ...entry(['Deadlift'], 0), dose: { mode: 'schema', factor: 1 } }],
        }),
      ).categories;
    expect(at([8, 5, 3])).toEqual(['power']);
    expect(at([9, 6, 3])).toEqual([]);
  });
});

describe('Kategorie Strength (E-318)', () => {
  const EMOM: Module['format'] = { kind: 'everyX', intervalSec: 180, rounds: 5 };
  const strong = (rows: Row[], format: Module['format'] = EMOM) => mod(rows, { format });
  const isStrength = (...modules: Module[]) => describeOne(...modules).categories.includes('strength');
  const lift = (load: Load, value: number | 'max' = 3): Row => ['Deadlift', value, { load }];

  it('höchstens 6 Wdh je Satz, so weit wie der Bereich Heavy', () => {
    expect(RANGE_REPS.heavy.max).toBe(6);
    expect(isStrength(strong([['Deadlift', 6]]))).toBe(true);
    expect(isStrength(strong([['Deadlift', 7]]))).toBe(false);
  });
  const timers: [string, Module['format'], boolean][] = [
    ['EMOM und „Alle 3:00“', EMOM, true],
    ['Intervalle mit Pause', { kind: 'intervals', workSec: 30, restSec: 90, rounds: 5, skipLastRest: true }, true],
    ['Intervalle ohne Pause', { kind: 'intervals', workSec: 30, restSec: 0, rounds: 5, skipLastRest: true }, false],
    [
      'ein Intervall, dessen einzige Pause gestrichen ist (B-318)',
      { kind: 'intervals', workSec: 30, restSec: 90, rounds: 1, skipLastRest: true },
      false,
    ],
    ['For Time mit Pause zwischen den Runden', { kind: 'forTime', rounds: 5, roundRestSec: 120 }, true],
    ['For Time mit nur einer Runde hat keine Pause', { kind: 'forTime', rounds: 1, roundRestSec: 120 }, false],
    ['For Time ohne Pause', { kind: 'forTime', rounds: 5 }, false],
    ['AMRAP', { kind: 'amrap', durationSec: 600 }, false],
  ];
  it.each(timers)('%s', (_, format, yes) => {
    expect(isStrength(strong([['Deadlift', 3]], format))).toBe(yes);
  });
  it('jedes Modul mit Übungen braucht die Pause, ein Modul „Pause“ gibt sie nicht', () => {
    const amrap = strong([['Deadlift', 3]], { kind: 'amrap', durationSec: 600 });
    const rest = strong([], { kind: 'rest', durationSec: 180 });
    expect(isStrength(strong([['Deadlift', 3]]), rest, strong([['Deadlift', 5]]))).toBe(true);
    expect(isStrength(strong([['Deadlift', 3]]), rest, amrap)).toBe(false);
  });
  it('nur Übungen mit Gewicht, auch mit Zusatzgewicht', () => {
    expect(isStrength(strong([['Pull-up', 3, { load: { kg: 20, kind: 'added' } }]]))).toBe(true);
    expect(
      isStrength(
        strong([
          ['Deadlift', 3],
          ['Pull-up', 3],
        ]),
      ),
    ).toBe(false);
  });
  it('ein gewählter Bereich muss Heavy sein, ohne Wdh muss er gewählt sein', () => {
    expect(isStrength(strong([lift({ range: 'Heavy' })]))).toBe(true);
    expect(isStrength(strong([lift({ range: 'Moderate' })]))).toBe(false);
    expect(isStrength(strong([lift({ range: 'Heavy' }, 'max')]))).toBe(true);
    expect(isStrength(strong([lift({ range: 'Moderate' }, 'max')]))).toBe(false);
    expect(isStrength(strong([lift({}, 'max')]))).toBe(false);
  });
  it('mit Gewicht je Runde zählt jede Runde, auch für Power (B-319)', () => {
    const known = LIB.map((e) => (e.name === 'Deadlift' ? { ...e, weights: { heavy: 100, moderate: 70, light: 40 } } : e));
    const ramped = (name: string, load: Load, by: number) => {
      const m = strong([[name, 3, { load }]], { ...EMOM, rounds: 2 });
      const [w] = describeWorkouts([wod('W', [{ ...m, entries: m.entries.map((e) => ({ ...e, ramp: { by, steps: [] } })) }])], known);
      return w?.categories;
    };
    expect(ramped('Deadlift', { range: 'Heavy', kg: 100 }, -5)).toEqual(['power', 'strength']);
    expect(ramped('Deadlift', { range: 'Heavy', kg: 100 }, -30)).toEqual(['power']);
    expect(ramped('Deadlift', { range: 'Moderate', kg: 70 }, -30)).toEqual([]);
    // Ab der zweiten Runde ohne Zusatz ist es nur noch Körpergewicht.
    expect(ramped('Pull-up', { kind: 'added', kg: 10 }, -10)).toEqual(['bodyweight']);
  });
  it('was unter Strength steht, steht auch unter Power', () => {
    expect(describeOne(strong([['Deadlift', 3]])).categories).toEqual(['power', 'strength']);
  });
});

describe('Dauer, Timer und Sammlung (E-244)', () => {
  it('Dauer rechnet mit den gerundeten Minuten der Zeile, auch in den Vorschlägen (B-192)', () => {
    expect(fitsMinutes(20 * 60 + 29, 20)).toBe(true);
    expect(fitsMinutes(20 * 60 + 30, 20)).toBe(false);
    const item = { ...describeOne(mod([['Air Squat']])), sec: 20 * 60 + 10 };
    expect(fitting([item], 20, [], [])).toEqual([item]);
    expect(fitting([item], 15, [], [])).toEqual([]);
  });
  it('ein leerer Entwurf hat noch keine Dauer und passt zu keiner', () => {
    expect(found([wod('Leer', [])], { minutes: 60 })).toEqual([]);
  });
  it('Timer: jedes Format im Workout zählt, die Restzeit als AMRAP, eine Pause nicht', () => {
    const w = describeOne(
      mod([['Air Squat']], { format: { kind: 'forTime', rounds: 3 } }),
      mod([], { format: { kind: 'rest', durationSec: 60 } }),
      mod([['Air Squat']], { format: { kind: 'amrapUntilCap' } }),
    );
    expect(w.timers).toEqual(['forTime', 'amrap']);
  });
  it('mehrere Sammlungen: eine davon reicht', () => {
    const list = [wod('A', [mod([['Air Squat']])]), wod('B', [mod([['Air Squat']])], 'girls'), wod('C', [mod([['Air Squat']])], 'heroes')];
    expect(found(list, { sources: ['girls', 'heroes'] })).toEqual(['B', 'C']);
    expect(found(list, { sources: ['girls', 'heroes'], category: 'bodyweight', timer: 'amrap' })).toEqual(['B', 'C']);
    expect(found(list, { sources: ['girls'], category: 'hybrid' })).toEqual([]);
  });
  it('eigene Sammlung: auch neben festen reicht eine, die feste bleibt (E-273)', () => {
    const one = (name: string, source: 'own' | 'girls', collections: string[]) => ({
      ...wod(name, [mod([['Air Squat']])], source),
      collections,
    });
    const list = [one('A', 'own', ['c1']), one('B', 'girls', ['c1', 'c2']), one('C', 'girls', []), one('D', 'own', [])];
    expect(found(list, { sources: ['c1'] })).toEqual(['A', 'B']);
    expect(found(list, { sources: ['c2', 'own'] })).toEqual(['A', 'B', 'D']);
    expect(found(list, { sources: ['girls'] })).toEqual(['B', 'C']);
  });
  it('wo nur eines gewählt sein kann, ersetzt die neue Wahl die alte', () => {
    expect(only([10], 20)).toEqual([20]);
    expect(only([20], 20)).toEqual([]);
  });
});

describe('Sortieren (FA-97, E-258)', () => {
  const list = describeWorkouts(
    ['Neu', 'Gestern', 'Alt', 'Nie', 'Uralt'].map((name) => {
      const x = wod(name, [mod([['Run']])]);
      return { ...x, workout: { ...x.workout, id: name } };
    }),
    LIB,
  );
  const last: Record<string, { date: string; stars?: number }> = {
    Neu: { date: '2026-12-26', stars: 4 },
    Gestern: { date: '2026-12-25' },
    Alt: { date: '2026-11-01', stars: 5 },
    Uralt: { date: '2025-12-31', stars: 4 },
  };
  const names = (order: 'longAgo' | 'best') => sortWorkouts(list, order, (id) => last[id]).map((w) => w.workout.name);

  it('„Lange nicht gemacht“: das älteste letzte Mal zuerst, nie Gemachtes am Ende', () => {
    expect(names('longAgo')).toEqual(['Uralt', 'Alt', 'Gestern', 'Neu', 'Nie']);
  });
  it('„Beste zuerst“: nach Sternen, dann was länger her ist; nicht Bewertetes am Ende', () => {
    expect(names('best')).toEqual(['Alt', 'Uralt', 'Neu', 'Gestern', 'Nie']);
  });
  it('ohne Verlauf bleibt die Reihenfolge, und die Wahl zählt wie ein Filter', () => {
    expect(sortWorkouts(list, 'best', () => undefined)).toEqual(list);
    expect(isFilteredWorkouts({ ...NO_WORKOUT_FILTER, order: 'longAgo' })).toBe(true);
  });
});

describe('Suche (B-191)', () => {
  const names = (query: string) => filterExercises(LIB, { ...NO_FILTER, query }).map((e) => e.name);
  it('Übungen: Reihenfolge der Wörter und weitere Namen egal, jedes Wort muss vorkommen', () => {
    expect(names('swing kb')).toEqual(['KB Swing']);
    expect(names('kb russian')).toEqual(['KB Swing']);
    expect(names('swing squat')).toEqual([]);
  });
  it('zuerst Namen, die so beginnen, dann am Stück, dann nur mit allen Wörtern', () => {
    const lib = [ex('Alpha Sit L'), ex('Wall Sit'), ex('L Sit')];
    expect(filterExercises(lib, { ...NO_FILTER, query: 'l sit' }).map((e) => e.name)).toEqual(['L Sit', 'Wall Sit', 'Alpha Sit L']);
  });
  it('Workouts finden sich auch über weitere Namen ihrer Übungen', () => {
    expect(found([wod('A', [mod([['Handstand Push-up']])]), wod('B', [mod([['Air Squat']])])], { query: 'hspu' })).toEqual(['A']);
  });
  it('Leerzeichen und Satzzeichen allein sind keine Suche', () => {
    expect(names(' - ')).toHaveLength(LIB.length);
    expect(isFiltered({ ...NO_FILTER, query: ' ' })).toBe(false);
    expect(isFilteredWorkouts({ ...NO_WORKOUT_FILTER, query: ' ' })).toBe(false);
  });
});

describe('Weiteres Equipment ohne Gerät (E-245, B-193)', () => {
  it('zählt am Ort: ohne Barbell nicht machbar', () => {
    const { needs } = describeOne(mod([['Bar Hop']]));
    const park = withGear(newPlace('p', 'Park'), builtinGear('kettlebell'));
    expect(feasibleAt(needs, park)).toBe(false);
    expect(feasibleAt(needs, withGear(park, builtinGear('barbell')))).toBe(true);
  });
});

describe('Favoriten (E-279)', () => {
  const names = (f: Partial<typeof NO_FILTER>, lib = LIB) => filterExercises(lib, { ...NO_FILTER, ...f }).map((e) => e.name);
  const marked = LIB.map((e) =>
    e.name === 'Run' || e.name === 'KB Swing' || e.name === 'Handstand Push-up' ? { ...e, mine: true as const } : e,
  );

  it('stehen vorn, beide Teile nach Name', () => {
    expect(names({}, marked)).toEqual(['Handstand Push-up', 'KB Swing', 'Run', 'Air Squat', 'Bar Hop', 'Deadlift', 'Pull-up', 'Row']);
  });
  it('auch bei Suche und Muster: vorn, selbst wenn eine andere besser zur Suche passt', () => {
    expect(names({ query: 'pu' }, marked)).toEqual(['Handstand Push-up', 'Pull-up']);
    expect(names({ query: 'pu' })).toEqual(['Pull-up', 'Handstand Push-up']);
    expect(names({ families: ['hinge'] }, marked)).toEqual(['KB Swing', 'Deadlift']);
  });
  it('der Filter zeigt nur sie und verbindet sich mit den anderen', () => {
    expect(names({ mine: true }, marked)).toEqual(['Handstand Push-up', 'KB Swing', 'Run']);
    expect(names({ mine: true, families: ['hinge'] }, marked)).toEqual(['KB Swing']);
    expect(names({ mine: true })).toEqual([]);
    expect([isFiltered({ ...NO_FILTER, mine: true }), isFiltered(NO_FILTER)]).toEqual([true, false]);
  });
});

describe('Push und Pull nach Richtung (E-283)', () => {
  const all = [
    ...LIB,
    ex('Ring Row', { patterns: ['pullH'], equipment: 'rings' }),
    ex('Push-up', { patterns: ['pushH'] }),
    ex('Muscle-up', { patterns: ['pushV', 'pullV'], equipment: 'rings' }),
  ];
  const names = (f: Partial<typeof NO_FILTER>) => filterExercises(all, { ...NO_FILTER, ...f }).map((e) => e.name);
  it('Übungen: ohne Richtung beide, sonst nur die gewählte', () => {
    expect(names({ families: ['pull'] })).toEqual(['Muscle-up', 'Pull-up', 'Ring Row']);
    expect(names({ families: ['pull'], directions: ['pullV'] })).toEqual(['Muscle-up', 'Pull-up']);
    expect(names({ families: ['pull'], directions: ['pullH'] })).toEqual(['Ring Row']);
  });
  it('Übungen: Push und Pull je mit eigener Richtung müssen beide passen', () => {
    expect(names({ families: ['push', 'pull'], directions: ['pushV', 'pullV'] })).toEqual(['Muscle-up']);
    expect(names({ families: ['push', 'pull'], directions: ['pushH', 'pullV'] })).toEqual([]);
  });
  it('Übungen: beide Richtungen, von den Workouts übernommen, zeigen beides', () => {
    expect(names({ families: ['pull'], directions: ['pullH', 'pullV'] })).toEqual(names({ families: ['pull'] }));
  });
  it('Workouts: jede gewählte Richtung kommt vor, auch in verschiedenen Übungen', () => {
    const list = [
      wod('Beide', [mod([['Pull-up'], ['Ring Row']])]),
      wod('Nur vertikal', [mod([['Pull-up']])]),
      wod('Nur zum Aufwärmen', [mod([['Ring Row']], { role: 'Warm-up' }), mod([['Pull-up']])]),
    ];
    const hits = (directions: WorkoutFilter['directions']) =>
      filterWorkouts(describeWorkouts(list, all), { ...NO_WORKOUT_FILTER, families: ['pull'], directions }).map((w) => w.workout.name);
    expect(hits([])).toHaveLength(3);
    expect(hits(['pullH'])).toEqual(['Beide']);
    expect(hits(['pullH', 'pullV'])).toEqual(['Beide']);
  });
  it('wer das Muster abwählt, wählt auch seine Richtung ab, die andere bleibt', () => {
    const chosen = { families: ['push', 'pull'], directions: ['pushV', 'pullH'] } as const;
    expect(toggleFamily(chosen, 'push')).toEqual({ families: ['pull'], directions: ['pullH'] });
    expect(toggleFamily(chosen, 'squat')).toEqual({ families: ['push', 'pull', 'squat'], directions: ['pushV', 'pullH'] });
  });
});

describe('Kategorien der Übungen (E-278, E-304)', () => {
  const all = [
    ex('Row', { equipment: 'rower', categories: ['warmup'] }),
    ex('Goblet Squat', { patterns: ['squat'], categories: ['warmup', 'mobility'] }),
    ex('Box Jump', { patterns: ['jump'], categories: ['explosive'] }),
    ex('KB Swing', { patterns: ['hinge'], categories: ['explosive', 'grip'] }),
    ex('Back Squat', { patterns: ['squat'] }),
  ];
  const names = (categories: CategoryFilter[], f: Partial<typeof NO_FILTER> = {}) =>
    filterExercises(all, { ...NO_FILTER, ...f, categories }).map((e) => e.name);
  it('alle gewählten müssen passen, auch zusammen mit anderen Filtern', () => {
    expect(names(['warmup'])).toEqual(['Goblet Squat', 'Row']);
    expect(names(['warmup', 'mobility'])).toEqual(['Goblet Squat']);
    expect(names(['explosive'], { families: ['hinge'] })).toEqual(['KB Swing']);
    expect(names(['mobility', 'grip'])).toEqual([]);
  });
  it('„Ohne Sprünge“ folgt aus dem Muster Jump, auch bei Übungen ohne Kategorie', () => {
    expect(names(['noJump'])).toEqual(['Back Squat', 'Goblet Squat', 'KB Swing', 'Row']);
    expect(names(['explosive', 'noJump'])).toEqual(['KB Swing']);
  });
  it('zählt als Filter', () => {
    expect(isFiltered({ ...NO_FILTER, categories: ['noJump'] })).toBe(true);
  });
});
