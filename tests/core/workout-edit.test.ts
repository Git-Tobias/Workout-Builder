import { describe, expect, it } from 'vitest';
import { gearFor, type Location, newGear } from '../../src/core/equipment/location';
import type { Exercise } from '../../src/core/library/exercise';
import type { Entry, Module, Workout } from '../../src/core/timer/model';
import { keepRange } from '../../src/core/workout/body';
import {
  atPlace,
  canShareCap,
  type EquipLabel,
  entryFrom,
  entryLoad,
  gapsOf,
  insertEntry,
  linkExercises,
  mapModule,
  move,
  moveEntry,
  newModule,
  newWorkout,
  problems,
  roundingAt,
  targetKg,
  withFormat,
  withLibrary,
  withTarget,
} from '../../src/core/workout/edit';
import { type StoredWorkout, StoredWorkoutSchema } from '../../src/core/workout/schema';
import { workoutToText } from '../../src/core/workout/text';
import { roundMark, roundReason } from '../../src/i18n/de';

const ex = (over: Partial<Exercise> = {}): Exercise => ({
  id: 'kb-swing',
  name: 'KB Swing',
  primary: 'hinge',
  secondary: [{ pattern: 'core', factor: 0.5 }],
  tempi: ['reps'],
  equipment: 'kettlebell',
  equipmentCount: 1,
  unilateral: false,
  tempo: { reps: 5 },
  weights: { heavy: 32, moderate: 22, light: 16 },
  source: 'standard',
  v: 1,
  ...over,
});
const withoutGear = ({ equipment: _, ...rest }: Exercise): Exercise => rest;

const home: Location = {
  id: 'l',
  name: 'Home',
  sets: [],
  rules: [],
  v: 3,
  gear: [{ ...newGear('g', 'kettlebell'), load: { kind: 'fixed' as const, items: [16, 20, 24].map((kg) => ({ kg, count: 1 })) } }],
};

describe('Editor: Einträge vorbelegen', () => {
  it('Dosis aus der Messart, Last aus dem Bereich der Wdh, gerundet auf den Ort', () => {
    const e = entryFrom(ex(), 'e1', newModule('m'), home, () => 'Kettlebell');
    expect(e).toMatchObject({ exerciseId: 'kb-swing', measure: 'reps', dose: { mode: 'fixed', value: 10 }, equipment: 'Kettlebell' });
    // 10 Wdh → Moderate 22 kg → am Ort abgerundet 20 kg; das Ziel bleibt (E-162).
    expect(e.load).toEqual({ range: 'Moderate', fromRange: true, kg: 20, want: 22 });
    expect(entryFrom(ex(), 'e1', newModule('m'), undefined, () => undefined).load).toEqual({
      range: 'Moderate',
      fromRange: true,
      kg: 22,
    });
  });
  it('mit Schema folgt der Eintrag dem Schema, Bereich nach Ø Wdh (21-15-9 → 15 → Light)', () => {
    const m: Module = { ...newModule('m', 'Hauptteil', 'forTime'), schema: [21, 15, 9] };
    const e = entryFrom(ex(), 'e1', m, undefined, () => undefined);
    expect(e.dose).toEqual({ mode: 'schema', factor: 1 });
    expect(e.load?.range).toBe('Light');
  });
  it('ohne Arbeitsgewichte keine Last; einseitig mit Seitenablauf; Zeit-Übung 30 s', () => {
    const plank = entryFrom(
      withoutGear(ex({ tempi: [], unilateral: true, sides: 'sequential' })),
      'e',
      newModule('m'),
      home,
      () => undefined,
    );
    expect(plank.load).toBeUndefined();
    expect(plank.sides).toBe('sequential');
    expect(plank.dose).toEqual({ mode: 'fixed', value: 30 });
    // „Einseitig“ allein reicht: ohne Vorwahl startet der Eintrag mit „nacheinander“ (E-169).
    expect(entryFrom(ex({ unilateral: true }), 'e', newModule('m'), undefined, () => undefined).sides).toBe('sequential');
  });
});

describe('Editor: verändern und prüfen', () => {
  it('Format wechseln behält Übungen und Schema, Pause leert sie', () => {
    const m: Module = {
      ...newModule('m', 'Hauptteil', 'forTime'),
      schema: [21, 15, 9],
      entries: [entryFrom(ex(), 'e', newModule('x'), undefined, () => undefined)],
    };
    expect(withFormat(m, 'amrap')).toMatchObject({ format: { kind: 'amrap' }, schema: [21, 15, 9] });
    expect(withFormat(m, 'amrap').entries).toHaveLength(1);
    const rest = withFormat(m, 'rest');
    expect(rest.entries).toEqual([]);
    expect(rest.schema).toBeUndefined();
  });
  it('verschiebt innerhalb der Grenzen', () => {
    expect(move([1, 2, 3], 0, 1)).toEqual([2, 1, 3]);
    expect(move([1, 2, 3], 2, 1)).toEqual([1, 2, 3]);
    expect(move([1, 2, 3], 0, -1)).toEqual([1, 2, 3]);
  });
  it('meldet, was zum Starten fehlt', () => {
    let w = newWorkout('w', 'm1', 0);
    expect(problems(w).map((p) => p.kind)).toEqual(['noName']);
    w = { ...w, name: 'Test', modules: [newModule('a', 'Hauptteil', 'forTime'), newModule('b', 'Finisher', 'amrapUntilCap')] };
    expect(problems(w).map((p) => p.kind)).toEqual(['noEntries', 'noCap']);
    w = mapModule(w, 'a', (m) => ({
      ...m,
      format: { kind: 'forTime', rounds: 3, capSec: 900 },
      entries: [{ id: 'e', name: 'X', measure: 'reps', dose: { mode: 'schema', factor: 1 } }],
    }));
    expect(canShareCap(w, 1)).toBe(true);
    expect(problems(w).map((p) => p.kind)).toEqual(['schemaWithoutSchema']);
    expect(StoredWorkoutSchema.safeParse(w).success).toBe(true);
  });
});

describe('Editor: Beispiele verknüpfen', () => {
  it('findet Übungen über Name und Alias, unbekannte bleiben ohne Verknüpfung', () => {
    const w: Workout = {
      ...newWorkout('w', 'm', 0),
      modules: [
        {
          ...newModule('m'),
          entries: [
            { id: 'a', name: 'KB swing', measure: 'reps' as const, dose: { mode: 'max' as const } },
            { id: 'b', name: 'Russian KB Swing', measure: 'reps' as const, dose: { mode: 'max' as const } },
            { id: 'c', name: 'Unbekannt', measure: 'reps' as const, dose: { mode: 'max' as const } },
          ],
        },
      ],
    };
    const linked = linkExercises(w, [ex({ aliases: ['Russian KB Swing'] })]);
    expect(linked.modules[0]?.entries.map((e) => e.exerciseId)).toEqual(['kb-swing', 'kb-swing', undefined]);
  });
});

describe('Editor: Ziehen und Einfügen an eine Stelle', () => {
  const e = (id: string) => ({ id, name: id, measure: 'reps' as const, dose: { mode: 'fixed' as const, value: 10 } });
  const a: Module = { ...newModule('a', 'Hauptteil', 'forTime'), schema: [21, 15, 9], entries: [e('x'), e('y'), e('z')] };
  const b: Module = { ...newModule('b', 'Finisher'), entries: [e('q')] };
  const p: Module = newModule('p', 'Pause', 'rest');
  const w: StoredWorkout = { ...newWorkout('w', 'm', 0), modules: [a, b, p] };
  const names = (x: StoredWorkout, mid: string) => x.modules.find((m) => m.id === mid)?.entries.map((n) => n.id);

  it('innerhalb eines Moduls: nach unten zählt die Stelle vor dem Herausnehmen', () => {
    expect(names(moveEntry(w, 'a', 'x', { moduleId: 'a', index: 3 }), 'a')).toEqual(['y', 'z', 'x']);
    expect(names(moveEntry(w, 'a', 'z', { moduleId: 'a', index: 0 }), 'a')).toEqual(['z', 'x', 'y']);
    expect(moveEntry(w, 'a', 'y', { moduleId: 'a', index: 2 })).toBe(w);
  });
  it('in ein anderes Modul; Schema-Dosis wird ohne Schema im Ziel zur Ø-Menge', () => {
    const s = mapModule(w, 'a', (m) => ({
      ...m,
      entries: m.entries.map((x) => (x.id === 'y' ? { ...x, dose: { mode: 'schema' as const, factor: 2 } } : x)),
    }));
    const moved = moveEntry(s, 'a', 'y', { moduleId: 'b', index: 0 });
    expect(names(moved, 'a')).toEqual(['x', 'z']);
    expect(moved.modules[1]?.entries[0]).toMatchObject({ id: 'y', dose: { mode: 'fixed', value: 30 } });
  });
  it('Pausen nehmen nichts an; Einfügen klemmt die Stelle', () => {
    expect(moveEntry(w, 'a', 'x', { moduleId: 'p', index: 0 })).toBe(w);
    expect(names(insertEntry(w, e('n'), { moduleId: 'b', index: 9 }), 'b')).toEqual(['q', 'n']);
    expect(names(insertEntry(w, e('n'), { moduleId: 'p', index: 0 }), 'p')).toEqual([]);
  });
});

describe('Ort je Workout (E-154)', () => {
  // Beschriftung wie in i18n, nur kürzer: Gerät am Ort, sonst die Art.
  const label: EquipLabel = (e, loc) => (loc && gearFor(loc, e) ? 'KB am Ort' : e.equipment);
  const lib = new Map([
    ['kb-swing', ex()],
    ['thruster', ex({ id: 'thruster', name: 'Thruster', equipment: 'barbell' })],
  ]);
  const w = (): StoredWorkout => {
    const base = newWorkout('w', 'Test', 1);
    const m = newModule('m');
    const swing = { ...entryFrom(ex(), 'e1', m, undefined, () => undefined), load: { range: 'Moderate' as const, kg: 22 } };
    const thr = entryFrom(ex({ id: 'thruster', name: 'Thruster', equipment: 'barbell' }), 'e2', m, undefined, () => undefined);
    return { ...base, modules: [{ ...m, entries: [swing, thr] }] };
  };

  it('Ort setzen rundet Lasten auf die Gewichte dort, ohne Ort gilt wieder das Ziel und der Ort fällt weg (E-162)', () => {
    const at = atPlace(w(), lib, home, label);
    expect(at.place).toBe('l');
    expect(at.modules[0]?.entries[0]?.load?.kg).toBe(20);
    // Ohne Equipment am Ort (Barbell) bleibt die Last.
    expect(at.modules[0]?.entries[1]?.load).toEqual(w().modules[0]?.entries[1]?.load);
    const none = atPlace(at, lib, undefined, label);
    expect('place' in none).toBe(false);
    expect(none.modules[0]?.entries[0]?.load).toEqual({ range: 'Moderate', kg: 22 });
    expect(StoredWorkoutSchema.safeParse(at).success).toBe(true);
    expect(StoredWorkoutSchema.safeParse(none).success).toBe(true);
  });

  it('Runden vom Ziel aus: anderer Ort mit Aufrunden rechnet vom Ziel, nicht vom gerundeten Wert (E-162)', () => {
    const at = atPlace(w(), lib, home, label);
    expect(at.modules[0]?.entries[0]?.load).toEqual({ range: 'Moderate', kg: 20, want: 22 });
    const up: Location = { ...home, id: 'u', gear: home.gear.map((g) => ({ ...g, rounding: 'up' as const })) };
    expect(atPlace(at, lib, up, label).modules[0]?.entries[0]?.load).toEqual({ range: 'Moderate', kg: 24, want: 22 });
    // Ziel genau vorhanden: kein Ziel gespeichert.
    expect(withTarget({ range: 'Heavy' }, 24, 24)).toEqual({ range: 'Heavy', kg: 24 });
    expect(targetKg({ kg: 20, want: 22 })).toBe(22);
    // „Als Text“ schreibt das Ziel.
    expect(workoutToText(at)).toContain('22kg');
    expect(StoredWorkoutSchema.safeParse(at).success).toBe(true);
  });

  it('Kennzeichnung und Begründung einer Rundung (E-162)', () => {
    const swing = ex();
    expect(roundingAt(swing, home, { kg: 20, want: 22 })).toMatchObject({ target: 22, used: 20, below: 20, above: 24 });
    expect(roundingAt(swing, home, { kg: 20 })).toBeUndefined();
    expect(roundMark({ kg: 20, want: 22 })).toEqual({ short: '↓22', spoken: 'abgerundet von 22 kg' });
    expect(roundMark({ kg: 24, want: 22 })?.short).toBe('↑22');
    expect(roundReason(swing, home, { kg: 20, want: 22 })).toBe('Ziel 22 kg · Home: Kettlebell 20 oder 24 kg, abgerundet');
    expect(roundReason(swing, home, { kg: 24, want: 30 })).toBe('Ziel 30 kg · Home: Kettlebell höchstens 24 kg, abgerundet');
    expect(roundReason(swing, home, { kg: 16, want: 12 })).toBe('Ziel 12 kg · Home: Kettlebell mindestens 16 kg, aufgerundet');
    expect(roundReason(swing, undefined, { kg: 20, want: 22 })).toBeUndefined();
  });

  it('Bereitlegen: Gerät so beschriftet, wie es am Ort genutzt wird (B-049)', () => {
    expect(atPlace(w(), lib, home, label).modules[0]?.entries[0]?.equipment).toBe('KB am Ort');
    expect(atPlace(w(), lib, undefined, label).modules[0]?.entries[1]?.equipment).toBe('barbell');
  });

  it('Double aus dem Eintrag zählt beim Runden, nicht der Steckbrief (B-051)', () => {
    const double = w();
    const m = double.modules[0];
    const first = m?.entries[0];
    if (!m || !first) throw new Error('leer');
    const two = { ...double, modules: [{ ...m, entries: [{ ...first, load: { range: 'Moderate' as const, kg: 22, count: 2 } }] }] };
    // Am Ort gibt es 16, 20, 24 je einmal: kein Paar möglich, also bleibt 2 × 22 stehen statt 2 × 20.
    expect(atPlace(two, lib, home, label).modules[0]?.entries[0]?.load).toEqual({ range: 'Moderate', kg: 22, count: 2 });
    expect(atPlace(w(), lib, home, label).modules[0]?.entries[0]?.load?.kg).toBe(20);
  });

  it('„Am Ort fehlt“ nennt jede Art einmal; ohne Ort fehlt nichts', () => {
    expect(gapsOf(w(), lib, home).missing).toEqual([{ kind: 'barbell', count: 1 }]);
    expect(gapsOf(w(), lib, undefined)).toEqual({ missing: [], rules: [] });
  });
});

describe('Workout folgt dem Steckbrief (E-188, E-189, P-29)', () => {
  const { weights: _, ...bare } = ex();
  const w = (load: Entry['load'], over: Partial<Entry> = {}): StoredWorkout => {
    const m = newModule('m');
    const { load: _, ...e } = entryFrom(bare, 'e', m, undefined, () => undefined);
    return { ...newWorkout('w', 'Test', 1), modules: [{ ...m, entries: [{ ...e, ...(load ? { load } : {}), ...over }] }] };
  };
  const label: EquipLabel = (e) => e.equipment;
  const shown = (x: StoredWorkout, e: Exercise, loc?: Location, bw?: number) => withLibrary(x, [e], loc, label, bw).modules[0]?.entries[0];
  const from = { range: 'Moderate', fromRange: true } as const;

  it('B-120: ein Bereich ohne Gewicht holt es aus dem Steckbrief, am Ort gerundet', () => {
    const open = entryFrom(bare, 'e', newModule('m'), undefined, () => undefined).load;
    expect(open).toEqual(from);
    expect(shown(w(open), ex())?.load).toEqual({ ...from, kg: 22 });
    expect(shown(w(open), ex(), home)?.load).toEqual({ ...from, kg: 20, want: 22 });
    expect(shown(w(open), bare)?.load).toEqual(from);
  });

  it('B-121: ein geändertes Arbeitsgewicht und eine geänderte Anzahl kommen an', () => {
    const old = w({ ...from, kg: 22 });
    expect(shown(old, ex({ weights: { moderate: 26 } }))?.load).toEqual({ ...from, kg: 26 });
    expect(shown(old, ex({ equipmentCount: 2 }))?.load).toEqual({ ...from, kg: 22, count: 2 });
    // Im Steckbrief entfernt: wieder ohne Gewicht.
    expect(shown(old, bare)?.load).toEqual(from);
  });

  it('von Hand eingetragenes Gewicht und „Ohne“ bleiben fest', () => {
    for (const load of [{ range: 'Moderate', kg: 24 } as const, { kg: 24, count: 2 }, undefined])
      expect(shown(w(load), ex())?.load).toEqual(load);
    // Gleiches Gewicht folgt weiter, ein anderes ist von Hand.
    expect(keepRange({ ...from, kg: 22 }, { ...from, kg: 22 })).toEqual({ ...from, kg: 22 });
    expect(keepRange({ ...from, kg: 24 }, { ...from, kg: 22 })).toEqual({ range: 'Moderate', kg: 24 });
    expect(keepRange({ kg: 22, count: 2 }, { ...from, kg: 22 })).toEqual({ kg: 22, count: 2 });
  });

  it('B-122: Körpergewicht: neue Gesamtlast kommt an, „Ohne“ und Einträge ohne Bereich bleiben nur BW', () => {
    const pull = (total?: number) => withoutGear(ex({ extras: ['dipBelt'], ...(total ? { bwTotals: { moderate: total } } : {}) }));
    const open = entryLoad(pull(), 'Moderate', undefined, 80);
    expect(open).toEqual({ ...from, kind: 'bodyweight' });
    expect(shown(w(open), pull(90), undefined, 80)?.load).toEqual({ ...from, kind: 'added', kg: 10, total: 90 });
    const ten = entryLoad(pull(90), 'Moderate', undefined, 80);
    expect(shown(w(ten), pull(100), undefined, 80)?.load).toEqual({ ...from, kind: 'added', kg: 20, total: 100 });
    // Ohne Körpergewicht im Profil bleibt der Zusatz.
    expect(shown(w(ten), pull(100))?.load).toEqual(ten);
    const byHand = { range: 'Moderate', kind: 'bodyweight' } as const;
    expect(shown(w(byHand), pull(90), undefined, 80)?.load).toEqual(byHand);
    expect(shown(w(undefined), pull(90), undefined, 80)?.load).toBeUndefined();
  });

  it('B-123: Name, Hinweis und Equipment kommen aus dem Steckbrief, auch wenn dort etwas entfernt wurde', () => {
    const old = w(undefined, { name: 'Swing alt', cue: 'alt', equipment: 'Kettlebell' });
    expect(shown(old, ex({ name: 'Swing neu', cue: 'Hüfte', equipment: 'dumbbell' }))).toMatchObject({
      name: 'Swing neu',
      cue: 'Hüfte',
      equipment: 'dumbbell',
    });
    expect(shown(old, ex())).not.toHaveProperty('cue');
    // Gelöschte Übung: der Eintrag bleibt, wie er war.
    expect(shown(old, ex({ id: 'andere', name: 'Andere' }))).toMatchObject({ name: 'Swing alt', cue: 'alt', equipment: 'Kettlebell' });
  });

  it('B-124: eine später angelegte Übung wird vorbelegt wie eine neu eingefügte', () => {
    const { modules, ...rest } = w(undefined);
    const typed = { ...rest, modules: modules.map((m) => ({ ...m, entries: m.entries.map(({ exerciseId: _, ...e }) => e) })) };
    expect(shown(typed, ex({ unilateral: true }))).toMatchObject({
      exerciseId: 'kb-swing',
      load: { ...from, kg: 22 },
      sides: 'sequential',
    });
    // Körpergewicht mit Gesamtlast genauso.
    const pull = withoutGear(ex({ extras: ['dipBelt'], bwTotals: { moderate: 90 } }));
    expect(shown(typed, pull, undefined, 80)?.load).toEqual({ ...from, kind: 'added', kg: 10, total: 90 });
    // Eine Last aus dem Text bleibt.
    const heavy = { ...typed, modules: typed.modules.map((m) => ({ ...m, entries: m.entries.map((e) => ({ ...e, load: { kg: 40 } })) })) };
    expect(shown(heavy, ex())?.load).toEqual({ kg: 40 });
  });
});
