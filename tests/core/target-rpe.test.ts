import { describe, expect, it } from 'vitest';
import type { Location } from '../../src/core/equipment/location';
import { newGear } from '../../src/core/equipment/location';
import type { Exercise } from '../../src/core/library/exercise';
import { type Entry, type Module, TARGET_RPES } from '../../src/core/timer/model';
import { keepRange } from '../../src/core/workout/body';
import {
  atPlace,
  defaultFormat,
  FORMAT_KINDS,
  isOpenRpe,
  newModule,
  newWorkout,
  rpeKg,
  rpeLoad,
  withRpe,
} from '../../src/core/workout/edit';
import { exerciseHistory } from '../../src/core/workout/exercise-history';
import type { HistoryEntry } from '../../src/core/workout/history';
import { draftOf, offerFor, ratedRows, rateItems, reviewOf, verdictOf } from '../../src/core/workout/review';
import { parseStoredWorkout } from '../../src/core/workout/schema';
import { parseWorkoutText, workoutToText } from '../../src/core/workout/text';
import { goalHint, goalLabel } from '../../src/i18n/de';

// Ziel-RPE je Übung und Gewicht „Nach RPE“ (E-211). Testwerte allgemein (E-007).
const base: Exercise = {
  id: 'front-squat',
  name: 'Front Squat',
  patterns: ['squat'],
  tempi: ['reps'],
  equipment: 'barbell',
  equipmentCount: 1,
  unilateral: false,
  tempo: { reps: 3 },
  source: 'standard',
  v: 1,
};
const squat: Exercise = { ...base, oneRm: { kg: 80, date: '2026-01-01' } };
const { equipment: _, ...bare } = base;
const pull: Exercise = { ...bare, id: 'pull-up', name: 'Pull-up', extras: ['dipBelt', 'band'], bwOneRm: { kg: 110, date: '2026-01-01' } };
const airSquat: Exercise = { ...bare, id: 'air-squat', name: 'Air Squat' };
const plank: Exercise = { ...bare, id: 'plank', name: 'Plank', tempi: [], tempo: {} };
const bike: Exercise = { ...bare, id: 'airbike', name: 'Airbike', equipment: 'airbike', tempi: ['calories'], tempo: { calories: 3 } };
const ALL = [squat, pull, airSquat, plank, bike];
const lib = new Map(ALL.map((e) => [e.id, e]));

const reps = (value: number) => ({ mode: 'fixed' as const, value });
const entry = (ex: Exercise, over: Partial<Entry> = {}): Entry => ({
  id: ex.id,
  exerciseId: ex.id,
  name: ex.name,
  measure: 'reps',
  dose: reps(8),
  ...over,
});
const m: Module = newModule('m');
const gym: Location = {
  id: 'gym',
  name: 'Gym',
  sets: [],
  rules: [],
  v: 3,
  gear: [{ ...newGear('g', 'barbell'), load: { kind: 'fixed', items: [40, 50, 60, 70].map((kg) => ({ kg, count: 1 })) } }],
};

describe('Gewicht „Nach RPE“', () => {
  it('kommt aus 1RM, Wdh und Ziel-RPE, auf 2,5 kg abgerundet', () => {
    const at = (value: number, rpe: number) => rpeLoad(squat, entry(squat, { dose: reps(value), rpe }), m, undefined).kg;
    expect(at(8, 7)).toBe(60);
    expect(at(8, 10)).toBe(65);
    expect(at(1, 10)).toBe(80);
    // Mehr als die Tabelle am Stück kennt: keine erfundene Last.
    expect(at(31, 6)).toBe(30);
    expect(at(32, 6)).toBeUndefined();
    expect(at(35, 10)).toBe(30);
    expect(at(36, 10)).toBeUndefined();
    // Mehr Wdh nie schwerer, höhere RPE nie leichter.
    for (const rpe of TARGET_RPES)
      for (let n = 1; n < 50; n++) {
        expect(at(n + 1, rpe) ?? 0).toBeLessThanOrEqual(at(n, rpe) ?? 0);
        if (rpe < 10) expect(at(n, rpe + 1) ?? 0).toBeGreaterThanOrEqual(at(n, rpe) ?? 0);
      }
  });
  it('nimmt bei einem Schema den Durchschnitt und rundet am Ort; das Ziel bleibt', () => {
    const ladder: Module = { ...newModule('m', 'Hauptteil', 'forTime'), schema: [21, 15, 9] };
    expect(rpeLoad(squat, entry(squat, { dose: { mode: 'schema', factor: 1 }, rpe: 7 }), ladder, undefined)).toEqual({
      byRpe: true,
      kg: 50,
    });
    // 21-15-9 × 0,5 sind 11-8-5, im Schnitt 8 Wdh und nicht 7,5.
    expect(rpeKg(squat, entry(squat, { dose: { mode: 'schema', factor: 0.5 }, rpe: 8 }), ladder)).toBe(
      rpeKg(squat, entry(squat, { rpe: 8 }), m),
    );
    expect(rpeLoad(squat, entry(squat, { rpe: 9 }), m, gym)).toEqual({ byRpe: true, kg: 60, want: 62.5 });
  });
  it('Körpergewicht: Gesamtlast aus dem 1RM, daraus der Zusatz; nie schwerer als gerechnet', () => {
    // 77,5 % von 110 kg = 85,25 kg, bei 80 kg Körpergewicht 5 kg dazu.
    expect(rpeLoad(pull, entry(pull, { rpe: 7 }), m, undefined, 80)).toEqual({ byRpe: true, kind: 'added', kg: 5, total: 85 });
    expect(rpeLoad(pull, entry(pull, { dose: reps(15), rpe: 7 }), m, undefined, 80)).toMatchObject({
      kind: 'assist',
      kg: 12.5,
      total: 67.5,
    });
    expect(rpeLoad(pull, entry(pull, { rpe: 7 }), m, undefined)).toEqual({ byRpe: true });
  });
  it('ohne passenden Zusatz bleibt BW, statt eine leichtere Last zu versprechen', () => {
    const jump: Exercise = { ...pull, extras: ['vest'] };
    expect(isOpenRpe(rpeLoad(jump, entry(jump, { dose: reps(20), rpe: 6 }), m, undefined, 80))).toBe(true);
    expect(rpeLoad(jump, entry(jump, { rpe: 7 }), m, undefined, 80)).toMatchObject({ kind: 'added', kg: 5 });
    // Genau Körpergewicht: BW ist die gerechnete Last.
    expect(rpeLoad(jump, entry(jump, { rpe: 7 }), m, undefined, 85)).toEqual({ byRpe: true, kind: 'bodyweight', total: 85 });
  });
  it('ohne 1RM, bei Max und bei Zeit gibt es nichts zu rechnen', () => {
    for (const [ex, over] of [
      [base, {}],
      [squat, { dose: { mode: 'max' } }],
      [squat, { measure: 'seconds' }],
    ] as const)
      expect(isOpenRpe(rpeLoad(ex, entry(ex, { rpe: 7, ...over }), m, undefined))).toBe(true);
  });
});

describe('Ziel-RPE wählen', () => {
  const set = (e: Entry, rpe: number | undefined, ex: Exercise = squat) => withRpe(e, rpe, ex, m, undefined, 80);
  it('springt nur auf „Nach RPE“, wenn noch kein Gewicht da ist', () => {
    expect(set(entry(squat), 7).load).toEqual({ byRpe: true, kg: 60 });
    expect(set(entry(squat, { load: { range: 'Moderate', fromRange: true } }), 7).load).toEqual({ byRpe: true, kg: 60 });
    const moderate = { range: 'Moderate', fromRange: true, kg: 50 } as const;
    expect(set(entry(squat, { load: moderate }), 7).load).toEqual(moderate);
    expect(set(entry(squat, { load: { kg: 40 } }), 7).load).toEqual({ kg: 40 });
    // „BW“ ist schon eine Last.
    expect(set(entry(pull), 7, pull).load).toBeUndefined();
    // Ohne 1RM behält ein leerer Bereich seinen Platz.
    expect(set(entry(base, { load: { range: 'Moderate', fromRange: true } }), 7, base).load).toEqual({
      range: 'Moderate',
      fromRange: true,
    });
  });
  it('„Ohne“ nach der Wahl bleibt „Ohne“; eine andere RPE rechnet neu', () => {
    const chosen = set(entry(squat), 7);
    expect(set(chosen, 9).load).toEqual({ byRpe: true, kg: 62.5 });
    const { load: _, ...without } = chosen;
    expect(set(without, 9)).toEqual({ ...without, rpe: 9 });
  });
  it('„Ohne“ bei der RPE nimmt auch „Nach RPE“ weg, nie ein anderes Gewicht', () => {
    expect(set(set(entry(squat), 7), undefined)).toEqual(entry(squat));
    expect(set(entry(squat, { rpe: 7, load: { kg: 40 } }), undefined)).toEqual(entry(squat, { load: { kg: 40 } }));
  });
  it('Ziel-Tempo und Ziel-RPE gelten nie zusammen', () => {
    const e = entry(bike, { measure: 'calories', target: { kind: 'calories', per10: 3 } });
    expect(set(e, 8, bike)).not.toHaveProperty('target');
    // „Ohne“ bei der RPE stand schon da und lässt das Ziel-Tempo in Ruhe.
    expect(set(e, undefined, bike)).toEqual(e);
  });
  it('von Hand geändertes Gewicht folgt nicht mehr', () => {
    const auto = { byRpe: true, kg: 60 } as const;
    expect(keepRange({ ...auto, kg: 65 }, auto)).toEqual({ kg: 65 });
    expect(keepRange({ kg: 60 }, auto)).toEqual(auto);
  });
});

describe('Das Gewicht folgt (P-29)', () => {
  const shown = (e: Entry, ex: Exercise, mod: Module = m, bw?: number) =>
    atPlace({ ...newWorkout('w', 'x', 0), modules: [{ ...mod, entries: [e] }] }, new Map([[ex.id, ex]]), undefined, () => undefined, bw)
      .modules[0]?.entries[0]?.load;
  const e = entry(squat, { rpe: 7, load: { byRpe: true, kg: 60 } });
  it('Wdh, 1RM und Körpergewicht', () => {
    expect(shown({ ...e, dose: reps(3) }, squat)?.kg).toBe(70);
    expect(shown(e, { ...squat, oneRm: { kg: 100, date: '2026-02-01' } })?.kg).toBe(77.5);
    const p = entry(pull, { rpe: 7, load: rpeLoad(pull, entry(pull, { rpe: 7 }), m, undefined, 80) });
    expect(shown(p, pull, m, 75)).toMatchObject({ kind: 'added', kg: 10, total: 85 });
    // Ohne Körpergewicht im Profil bleibt der Zusatz.
    expect(shown(p, pull)).toEqual(p.load);
  });
  it('kommt zurück, wenn wieder feste Wdh oder ein 1RM da sind, egal in welcher Reihenfolge', () => {
    const max = shown({ ...e, dose: { mode: 'max' } }, squat);
    expect(isOpenRpe(max)).toBe(true);
    expect(shown({ ...e, load: max as Entry['load'] & object }, squat)).toEqual({ byRpe: true, kg: 60 });
    const early = withRpe(entry(base), 7, base, m, undefined);
    expect(shown(early, base)).toEqual({ byRpe: true });
    expect(shown(early, squat)).toEqual({ byRpe: true, kg: 60 });
  });
});

describe('Anzeige', () => {
  const mod = (kind: (typeof FORMAT_KINDS)[number]): Module => ({ ...m, format: defaultFormat(kind) });
  it('nennt bei Max das Ende, außer der Timer beendet den Satz', () => {
    const max = entry(airSquat, { dose: { mode: 'max' }, rpe: 8 });
    for (const kind of FORMAT_KINDS.filter((k) => k !== 'rest'))
      expect(goalLabel(max, mod(kind))).toBe(kind === 'intervals' ? 'Ziel-RPE 8' : 'bis RPE 8');
    expect(goalLabel(entry(airSquat, { rpe: 7 }), m)).toBe('Ziel-RPE 7');
    expect(goalLabel(entry(airSquat), m)).toBeUndefined();
  });
  it('sagt in einem Satz, was sie hier heißt', () => {
    const hint = (ex: Exercise, over: Partial<Entry>, kind: (typeof FORMAT_KINDS)[number] = 'amrap') =>
      goalHint(8, entry(ex, over), mod(kind), ex);
    expect(hint(squat, {})).toBe('Am Ende ungefähr: hart');
    expect(hint(plank, { measure: 'seconds' })).toBe('Am Ende ungefähr: hart');
    expect(hint(bike, { measure: 'calories' })).toBe('Tempo frei wählen, am Ende ungefähr: hart');
    expect(hint(airSquat, { dose: { mode: 'max' } }, 'intervals')).toBe('Tempo frei wählen, am Ende ungefähr: hart');
    expect(hint(airSquat, { dose: { mode: 'max' } })).toBe('Aufhören bei ungefähr: hart');
  });
});

describe('„Als Text“', () => {
  let n = 0;
  const read = (line: string) =>
    parseWorkoutText(`AMRAP 12:\n- ${line}`, { exercises: ALL, equipLabel: () => undefined, newId: () => `i${n++}` }).modules[0]
      ?.entries[0];
  it.each([
    ['8x Front Squat w/ 60kg @ RPE 7', 7, 60],
    ['8x Front Squat w/ 60kg @7', 7, 60],
    ['8x Front Squat @7 w/ 60kg', 7, 60],
    ['8x Front Squat @ 60 kg', undefined, 60],
    ['8x Front Squat @ 7,5 kg', undefined, 7.5],
    ['8x Front Squat @ 60kg @RPE 9', 9, 60],
    ['8 Front Squat 60kg bis RPE 8', 8, 60],
    ['8 Front Squat 60kg Ziel-RPE 8', 8, 60],
    ['8 Front Squat 60kg RPE 12', 10, 60],
    ['8 Front Squat 60kg RPE 3', 6, 60],
    ['8 Front Squat @ RPE 7', 7, 60],
  ])('%s', (line, rpe, kg) => {
    const e = read(line);
    expect(e).toMatchObject({ name: 'Front Squat', dose: reps(8) });
    expect([e?.rpe, e?.load?.kg]).toEqual([rpe, kg]);
  });
  it('lässt Lasten, Tempo und Seiten in Ruhe; steht beides da, gilt die RPE', () => {
    expect(read('20 cal Airbike @ 18cal/min')).toMatchObject({ target: { kind: 'calories' } });
    expect(read('20 cal Airbike @ 18cal/min')).not.toHaveProperty('rpe');
    const both = read('20 cal Airbike @ 18cal/min @ RPE 8');
    expect(both).toMatchObject({ name: 'Airbike', rpe: 8 });
    expect(both).not.toHaveProperty('target');
    expect(read('8x Front Squat @7 je Seite')).toMatchObject({ rpe: 7, sides: 'sequential' });
  });
  it('schreibt sie so, wie sie gelesen wird', () => {
    const w = { ...newWorkout('w', 'x', 0), modules: [{ ...m, entries: [entry(squat, { rpe: 7, load: { byRpe: true, kg: 60 } })] }] };
    expect(workoutToText(w)).toContain('- 8x Front Squat w/ 60kg @ RPE 7');
  });
  it('Ziel-RPE im Text löschen lässt das Gewicht stehen, das dort noch steht; ändern rechnet neu', () => {
    const w = { ...newWorkout('w', 'x', 0), modules: [{ ...m, entries: [entry(squat, { rpe: 7, load: { byRpe: true, kg: 60 } })] }] };
    const edited = (change: (t: string) => string) =>
      parseWorkoutText(change(workoutToText(w)), { exercises: ALL, equipLabel: () => undefined, newId: () => `i${n++}`, before: w.modules })
        .modules[0]?.entries[0];
    expect(edited((t) => t)).toMatchObject({ rpe: 7, load: { byRpe: true, kg: 60 } });
    const gone = edited((t) => t.replace(' @ RPE 7', ''));
    expect(gone).not.toHaveProperty('rpe');
    expect(gone?.load).toEqual({ kg: 60 });
    expect(edited((t) => t.replace('60kg', '65kg'))?.load).not.toHaveProperty('byRpe');
  });
  it('Ziel-RPE im Text ergänzen rechnet das Gewicht wie im Blatt; „Ohne“ danach bleibt', () => {
    const add = (e: Entry, from: string, to: string) => {
      const w = { ...newWorkout('w', 'x', 0), modules: [{ ...m, entries: [e] }] };
      const text = workoutToText(w);
      expect(text).toContain(from);
      const o = { exercises: ALL, equipLabel: () => undefined, newId: () => `i${n++}`, before: w.modules };
      return parseWorkoutText(text.replace(from, to), o).modules[0]?.entries[0];
    };
    const line = '8x Front Squat';
    expect(add(entry(squat), line, `${line} @ RPE 7`)?.load).toEqual({ byRpe: true, kg: 60 });
    expect(add(entry(squat, { load: { range: 'Moderate', fromRange: true } }), line, `${line} @ RPE 7`)?.load).toEqual({
      byRpe: true,
      kg: 60,
    });
    expect(add(entry(squat, { load: { kg: 40 } }), '40kg', '40kg @ RPE 7')?.load).toEqual({ kg: 40 });
    const without = add(entry(squat, { rpe: 7 }), 'RPE 7', 'RPE 8');
    expect(without).toMatchObject({ rpe: 8 });
    expect(without).not.toHaveProperty('load');
  });
  it.each(['10 Air Squat @RPE 7-8', '10 Air Squat RPE 7–8', '10 Air Squat @ 7 RPE', '10 Air Squat (RPE 7)', '10 Air Squat, RPE 7.'])(
    'übliche Schreibweise: %s',
    (line) => expect(read(line)).toMatchObject({ name: 'Air Squat', rpe: 7 }),
  );
  it('gespeichert wird nur 6 bis 10', () => {
    const w = (rpe: number) => ({ ...newWorkout('w', 'x', 0), modules: [{ ...m, entries: [entry(squat, { rpe })] }] });
    for (const rpe of TARGET_RPES) expect(parseStoredWorkout(w(rpe)).ok).toBe(true);
    for (const rpe of [0, 5, 7.5, 11]) expect(parseStoredWorkout(w(rpe)).ok).toBe(false);
  });
});

describe('Danach', () => {
  const done = [{ moduleIndex: 0, startMs: 0, endMs: 60_000, splitsMs: [], rounds: 1, capped: false, skipped: false }];
  const w = (...entries: Entry[]) => ({
    ...newWorkout('w', 'x', 0),
    modules: [{ ...m, entries: entries.map((e, i) => ({ ...e, id: `e${i}` })) }],
  });
  it('vergleicht mit der gewählten Ziel-RPE statt mit der gerechneten', () => {
    const load = { range: 'Moderate', kg: 60 } as const;
    expect(rateItems(w(entry(squat, { load, rpe: 9 })), done, lib)[0]).toMatchObject({ targetRpe: 9 });
    expect(rateItems(w(entry(squat, { load })), done, lib)[0]).toMatchObject({ targetRpe: 6 });
  });
  it('auch ohne Last eine Zeile, aber ohne Angebot; ohne Ziel-RPE gilt @7 (E-288)', () => {
    const max = { dose: { mode: 'max' }, rpe: 8 } as const;
    const items = rateItems(w(entry(airSquat, max), entry(bike, { measure: 'calories', rpe: 7 }), entry(plank)), done, lib, 80);
    expect(items.map((i) => [i.name, i.targetRpe, i.load])).toEqual([
      ['Air Squat', 8, { kind: 'bodyweight' }],
      ['Airbike', 7, {}],
      ['Plank', 7, { kind: 'bodyweight' }],
    ]);
    for (const it of items) expect(offerFor(it, 10, [10, 20], 2.5)).toBeUndefined();
  });
  it('gewählt ist nur eine Richtung: erst zwei Stufen daneben ist zu leicht oder zu schwer (E-212)', () => {
    const load = { range: 'Moderate', kg: 60 } as const;
    const [chosen] = rateItems(w(entry(squat, { load, rpe: 7 })), done, lib);
    const [computed] = rateItems(w(entry(squat, { load })), done, lib);
    if (!chosen || !computed) throw new Error('keine Zeile');
    expect([5, 6, 7, 8, 9].map((ist) => verdictOf(ist, chosen))).toEqual(['light', 'ok', 'ok', 'ok', 'heavy']);
    // Gerechnet ist das Ziel 6: Unter RPE 8 ist im MetCon nichts zu schwer (E-294).
    expect([5, 6, 7, 8].map((ist) => verdictOf(ist, computed))).toEqual(['light', 'ok', 'ok', 'heavy']);
    expect(offerFor(chosen, 8, [40, 60, 70])).toBeUndefined();
    expect(offerFor(chosen, 9, [40, 60, 70])).toMatchObject({ to: 40 });
  });
  it('„Nach RPE“ ändert kein Arbeitsgewicht (E-077)', () => {
    const [it] = rateItems(w(entry(squat, { rpe: 7, load: { byRpe: true, kg: 60 } })), done, lib);
    expect(it).toMatchObject({ kg: 60, moved: 60, targetRpe: 7 });
    if (it) expect(offerFor(it, 5, [40, 60, 70])).toBeUndefined();
  });
  it('gleiche Last mit zwei Zielen sind zwei Zeilen, auch auf der Ergebnis-Seite und im Verlauf', () => {
    const load = { range: 'Moderate', kg: 60 } as const;
    const workout = w(entry(squat, { load, rpe: 7 }), entry(squat, { load, rpe: 9 }), entry(bike, { measure: 'calories', rpe: 8 }));
    const items = rateItems(workout, done, lib);
    expect(items.map((i) => i.targetRpe)).toEqual([7, 9, 8]);
    const rpe = Object.fromEntries(items.map((i, n) => [i.key, [5, 9, 8][n] as number]));
    const review = reviewOf({ ...draftOf(), stars: 4, rpe }, Object.fromEntries(items.map((i) => [i.key, i.targetRpe])), {});
    if (!review) throw new Error('keine Bewertung');
    expect(ratedRows(workout, done, review).map((r) => [r.name, r.load.kg, r.rpe, r.verdict])).toEqual([
      ['Front Squat', 60, 5, 'light'],
      ['Front Squat', 60, 9, 'ok'],
      ['Airbike', undefined, 8, 'ok'],
    ]);
    const past: HistoryEntry = {
      id: 'h',
      workoutId: 'w',
      date: '2026-01-02',
      endedAt: 1,
      grossMs: 1,
      results: done,
      workout,
      review,
      v: 1,
    };
    const sets = (id: string) => exerciseHistory([past], id)[0]?.sets.map((s) => [s.load.kg, s.rpe]);
    expect(sets('front-squat')).toEqual([
      [60, 5],
      [60, 9],
    ]);
    expect(sets('airbike')).toEqual([[undefined, 8]]);
    // Nur eine bewertet: gleiche Last nur einmal.
    const first = items[0]?.key ?? '';
    const once = { ...past, review: { ...review, rpe: { [first]: 8 } } };
    expect(exerciseHistory([once], 'front-squat')[0]?.sets).toHaveLength(1);
  });
});
