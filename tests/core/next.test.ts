// „Nächstes Mal“ (E-288), Sätze aus docs/spezifikation/danach.md.
import { describe, expect, it } from 'vitest';
import { byId } from '../../src/core/library/exercise';
import { START_EXERCISES } from '../../src/core/library/start-exercises';
import { RANGE_REPS, type Range } from '../../src/core/rules/ranges';
import { splitSides } from '../../src/core/timer/dose';
import type { ModuleResult } from '../../src/core/timer/engine';
import type { Entry, Format, Load, Module, Workout } from '../../src/core/timer/model';
import { applySteps, fitting, nextAmount, nextFor, nextRounds, pctAt } from '../../src/core/workout/next';
import { maxRepsAt, offerFor, rateItems, verdictOf } from '../../src/core/workout/review';
import { NEXT } from '../../src/i18n/de';

const lib = byId(START_EXERCISES);
const KB = [16, 20, 24, 28, 32];
const BAR = Array.from({ length: 40 }, (_, i) => 20 + i * 2.5);
const RANGE: Load = { range: 'Moderate', fromRange: true, kg: 24 };

const entry = (id: string, value: number, load?: Load, over: Partial<Entry> = {}): Entry => ({
  id,
  exerciseId: id,
  name: lib.get(id)?.name ?? id,
  measure: 'reps',
  dose: { mode: 'fixed', value },
  ...(load ? { load } : {}),
  ...over,
});
const ROUNDS: Format = { kind: 'forTime', rounds: 5 };
const wo = (entries: Entry[], over: Partial<Module> = {}): Workout => ({
  id: 'w',
  name: 'Test',
  modules: [{ id: 'm', role: 'Hauptteil', title: '', format: ROUNDS, entries, transition: { kind: 'direct' }, ...over }],
});
const result = (over: Partial<ModuleResult> = {}): ModuleResult => ({
  moduleIndex: 0,
  startMs: 0,
  endMs: 600_000,
  splitsMs: [],
  rounds: 5,
  capped: false,
  skipped: false,
  ...over,
});

/** Vorschläge zur ersten Übung als „11 Wdh“, „28 kg“, „8 · 28 kg“. */
function next(w: Workout, ist: number, loads?: readonly number[], own: Workout | undefined = w, target?: number) {
  const row = rateItems(w, [result()], lib, 80)[0];
  if (!row) throw new Error('keine Zeile');
  const it = target === undefined ? row : { ...row, targetRpe: target };
  const offer = offerFor(it, verdictOf(ist, it), loads);
  return nextFor(it, ist, offer, offer?.to, { workout: w, own, lib });
}
const short = (options: ReturnType<typeof next>) =>
  options.map((o) => [o.amount?.to, o.load && `${o.load.kg} kg`].filter((x) => x !== undefined).join(' · '));

describe('Menge', () => {
  it.each([
    ['reps', 5, 6, 4],
    ['reps', 10, 11, 9],
    ['reps', 15, 17, 13],
    ['reps', 20, 22, 18],
    ['reps', 100, 110, 90],
    ['calories', 12, 13, 11],
    ['seconds', 30, 35, 25],
    ['seconds', 120, 130, 110],
    ['meters', 40, 50, 30],
    ['meters', 400, 450, 350],
    ['meters', 1000, 1100, 900],
  ] as const)('%s: %i wird %i oder %i', (measure, value, up, down) => {
    expect([nextAmount(measure, value, true), nextAmount(measure, value, false)]).toEqual([up, down]);
  });
  it('%1RM und Max-Wdh passen zueinander', () => {
    for (const max of [1, 3, 5.5, 10, 17.3, 30, 35.75]) expect(maxRepsAt(pctAt(max))).toBeCloseTo(max);
    expect(pctAt(60)).toBe(40);
  });
});

describe('Übungen', () => {
  it('Körpergewicht: mehr oder weniger Wdh, sonst nichts', () => {
    const w = wo([entry('push-up', 10)]);
    expect(short(next(w, 5))).toEqual(['11']);
    expect(short(next(w, 7))).toEqual([]);
    expect(short(next(w, 9))).toEqual(['9']);
    expect(short(next(wo([entry('push-up', 1)]), 9))).toEqual([]);
  });
  it('großer Sprung zum nächsten Gewicht: erst mehr Wdh, das Gewicht erst, wenn es mit weniger Wdh im Bereich passt', () => {
    const at = (reps: number) => short(next(wo([entry('goblet-squat', reps, RANGE)]), 6, KB));
    // 7 Wdh mit 28 kg wären RPE 9 und mehr; ab 12 Wdh passt es.
    expect([7, 8, 9, 10, 11, 12].map(at)).toEqual([['8'], ['9'], ['10'], ['11'], ['12'], ['7 · 28 kg']]);
    expect(short(next(wo([entry('goblet-squat', 12, RANGE)]), 5, KB))).toEqual(['8 · 28 kg']);
  });
  it('mit neuem Gewicht liegen die Wdh immer im Bereich, bei jeder Menge und RPE', () => {
    for (const range of ['Heavy', 'Moderate', 'Light', 'Volume'] as const) {
      const { min, max = Number.POSITIVE_INFINITY } = RANGE_REPS[range.toLowerCase() as Range];
      for (let reps = 1; reps <= 60; reps++)
        for (const ist of [5, 6]) {
          const options = next(wo([entry('goblet-squat', reps, { ...RANGE, range })]), ist, KB);
          for (const { amount, load } of options)
            if (amount && load) expect([reps, amount.to >= min && amount.to <= max && amount.to < reps]).toEqual([reps, true]);
        }
    }
  });
  it('ist das nächste Gewicht viel zu schwer, gehen die Wdh auch über den Bereich hinaus (B-277)', () => {
    expect(short(next(wo([entry('goblet-squat', 12, RANGE)]), 6, [24, 32]))).toEqual(['13']);
    expect(short(next(wo([entry('wall-ball', 75, { range: 'Volume', fromRange: true, kg: 6 })]), 6, [6, 9]))).toEqual(['83']);
    expect(short(next(wo([entry('goblet-squat', 5, { ...RANGE, range: 'Heavy' })]), 6, KB))).toEqual(['6']);
    // Auch wenn im vollen EMOM nicht mehr Wdh gehen, kommt das zu schwere Gewicht nicht.
    const full = wo([entry('goblet-squat', 7, RANGE)], { format: { kind: 'everyX', intervalSec: 5, rounds: 10 } });
    expect(short(next(full, 6, KB))).toEqual([]);
  });
  it('kleiner Sprung: das Gewicht zuerst, mit gleichen Wdh', () => {
    expect(short(next(wo([entry('front-squat', 10, { ...RANGE, kg: 60 })]), 5, BAR))).toEqual(['62.5 kg', '11']);
  });
  it('zu schwer: weniger Wdh zuerst, wenn das leichtere Gewicht zu leicht wäre', () => {
    expect(short(next(wo([entry('kb-swing', 10, RANGE)]), 8, KB))).toEqual(['9', '20 kg']);
    expect(short(next(wo([entry('front-squat', 10, { ...RANGE, kg: 60 })]), 9, BAR))).toEqual(['57.5 kg', '9']);
  });
  it('ohne schwereres Gewicht am Ort gehen die Wdh auch über den Bereich hinaus', () => {
    expect(short(next(wo([entry('kb-swing', 12, { ...RANGE, kg: 32 })]), 5, KB))).toEqual(['13']);
  });
  it('feste Workouts behalten ihre Wdh; das Gewicht bleibt als Arbeitsgewicht im Angebot', () => {
    const w = wo([entry('kb-swing', 10, RANGE)]);
    const [only, ...rest] = nextFor(
      ...(() => {
        const it = rateItems(w, [result()], lib)[0];
        if (!it) throw new Error('keine Zeile');
        return [it, 6, offerFor(it, 'light', KB), 28, { workout: w, own: undefined, lib }] as const;
      })(),
    );
    expect(rest).toEqual([]);
    expect(only).toMatchObject({ load: { kg: 28 }, offer: { from: 24, to: 28 }, steps: [] });
    expect(only?.amount).toBeUndefined();
  });
  it.each([
    ['Max', [entry('push-up', 0, undefined, { dose: { mode: 'max' } })], {}],
    ['Schema', [entry('push-up', 0, undefined, { dose: { mode: 'schema', factor: 1 } })], { schema: [21, 15, 9] }],
    ['verschiedene Mengen', [entry('push-up', 10), entry('push-up', 20, undefined, { id: 'zwei' })], {}],
  ] as const)('%s: keine andere Menge', (_, entries, over) => {
    expect(short(next(wo([...entries], over), 5))).toEqual([]);
  });
  it('Zusatz bzw. Gewicht eingetragen, obwohl keins geplant war: kein Vorschlag (B-278)', () => {
    for (const [id, load] of [
      ['push-up', { kind: 'added', kg: 10 }],
      ['goblet-squat', { kg: 24 }],
    ] as const) {
      const w = wo([entry(id, 10)]);
      const [it] = rateItems(w, [result()], lib, 80, { loads: { [`0|${id}`]: load } });
      if (!it) throw new Error('keine Zeile');
      expect(it.kg).toBe(load.kg);
      expect(short(nextFor(it, 5, undefined, undefined, { workout: w, own: w, lib }))).toEqual([]);
    }
  });
  it('anderes Gewicht als geplant: nur das Gewicht; fehlen Wdh, nicht mehr davon', () => {
    const w = wo([entry('kb-swing', 10, RANGE)]);
    const [it1] = rateItems(w, [result()], lib, 80, { loads: { '0|kb-swing': { kg: 16 } } });
    if (!it1) throw new Error('keine Zeile');
    const c = { workout: w, own: w, lib };
    expect(short(nextFor(it1, 5, offerFor(it1, 'light', KB), 20, c))).toEqual(['20 kg']);
    const [it2] = rateItems(w, [result()], lib);
    if (!it2) throw new Error('keine Zeile');
    expect(short(nextFor(it2, 6, undefined, undefined, { ...c, short: new Set(['kb-swing']) }))).toEqual([]);
  });
  it('dieselbe Übung zweimal mit gleicher Menge ändert sich an beiden Stellen', () => {
    const w = wo([entry('push-up', 10), entry('push-up', 10, undefined, { id: 'zwei' })]);
    const [option] = next(w, 5);
    expect(applySteps(w, option?.steps ?? []).modules[0]?.entries.map((e) => e.dose)).toEqual([
      { mode: 'fixed', value: 11 },
      { mode: 'fixed', value: 11 },
    ]);
  });
  it('nur für einen Tag angepasst: Das Original hat eine andere Menge und bleibt', () => {
    expect(short(next(wo([entry('push-up', 8)]), 5, undefined, wo([entry('push-up', 10)])))).toEqual([]);
  });
  it('im EMOM nur, solange die Runde ins Fenster passt', () => {
    const emom = (intervalSec: number) => wo([entry('push-up', 20)], { format: { kind: 'everyX', intervalSec, rounds: 10 } });
    const tempo = lib.get('push-up')?.tempo.reps ?? 0;
    const need = (20 / tempo) * 10;
    expect(short(next(emom(Math.ceil(need)), 5))).toEqual([]);
    expect(short(next(emom(Math.ceil(need * 1.2)), 5))).toEqual(['22']);
    expect(short(next(emom(Math.ceil(need)), 9))).toEqual(['18']);
  });
  it('im EMOM mit Schema zählt das vollste Fenster', () => {
    const plank = { ...entry('plank', 30), measure: 'seconds' } as const;
    const push = { ...entry('push-up', 1), dose: { mode: 'schema', factor: 1 } } as const;
    const tempo = lib.get('push-up')?.tempo.reps ?? 0;
    const at = (last: number) => wo([plank, push], { schema: [1, last], format: { kind: 'everyX', intervalSec: 60, rounds: 2 } });
    // 30 s Arbeit bleiben neben 30 s Plank.
    expect(short(next(at(Math.floor((30 * tempo) / 10)), 5))).toEqual([]);
    expect(short(next(at(2), 5))).toEqual(['35']);
  });
  it('im EMOM im Wechsel zählt das Fenster jeder Übung für sich', () => {
    const plank = (value: number) => ({ ...entry('plank', value), measure: 'seconds' }) as const;
    const turns = (first: Entry, value: number) =>
      wo([first, plank(value)], { format: { kind: 'everyX', intervalSec: 60, rounds: 10, turns: true } });
    const swing = entry('kb-swing', 10, RANGE);
    const plankAt = (w: Workout) => {
      const it = rateItems(w, [result()], lib).find((x) => x.exerciseId === 'plank');
      if (!it) throw new Error('keine Zeile');
      return short(nextFor(it, 5, undefined, undefined, { workout: w, own: w, lib }));
    };
    expect(plankAt(turns(swing, 60))).toEqual([]);
    expect(plankAt(turns(swing, 40))).toEqual(['45']);
    // Ist eine andere Übung schon zu lang, hindert das diese nicht.
    expect(plankAt(turns(entry('kb-swing', 200, RANGE), 40))).toEqual(['45']);
  });
  it('„nacheinander“ steht im Timer in zwei Zeilen und ändert die eine im Workout', () => {
    const own = wo([entry('kb-swing', 11, { range: 'Moderate', kg: 24 }, { sides: 'sequential' })]);
    const w = splitSides(own);
    expect(w.modules[0]?.entries).toHaveLength(2);
    const options = next(w, 5, KB, own);
    expect(short(options)).toEqual(['12', '7 · 28 kg']);
    const change = (i: number) => applySteps(own, options[i]?.steps ?? []).modules[0]?.entries[0];
    expect(change(0)).toMatchObject({ dose: { value: 12 }, sides: 'sequential' });
    expect(change(1)).toMatchObject({ dose: { value: 7 }, load: { kg: 28 } });
  });
  it('mehrere gewählte Vorschläge passen auch zusammen ins Fenster, der erste geht vor', () => {
    const hold = (id: string, value: number) => ({ ...entry(id, value), measure: 'seconds' }) as const;
    const own = wo([hold('plank', 30), hold('hollow-hold', 25)], { format: { kind: 'everyX', intervalSec: 60, rounds: 5 } });
    const more = (id: string, from: number) => ({
      steps: [{ kind: 'amount', entryIds: [id], measure: 'seconds', from, to: from + 5 } as const],
    });
    const [a, b] = [more('plank', 30), more('hollow-hold', 25)];
    const rounds = { steps: [{ kind: 'rounds', moduleId: 'm', from: 5, to: 6 } as const] };
    expect(fitting([a, b, rounds], { own, lib })).toEqual([a, rounds]);
    expect(fitting([b, a], { own, lib })).toEqual([b]);
    expect(fitting([a, b], { own: wo(own.modules[0]?.entries.slice() ?? []), lib })).toEqual([a, b]);
  });
  it('verschiedene Lasten unter einer RPE: kein Vorschlag, auch nicht für die Wdh', () => {
    const e = (id: string) => ({ ...entry('kb-swing', 10, RANGE), id });
    const one = wo([e('a')]);
    const [m] = one.modules;
    if (!m) throw new Error('kein Modul');
    const two = { ...one, modules: [m, { ...m, id: 'm2', entries: [e('b')] }] };
    const [it] = rateItems(two, [result(), { ...result(), moduleIndex: 1 }], lib, 80, { loads: { '1|b': { kg: 16 } } });
    if (!it) throw new Error('keine Zeile');
    expect(it.also).toHaveLength(1);
    expect(short(nextFor(it, 5, undefined, undefined, { workout: two, own: two, lib }))).toEqual([]);
  });
  it('von Hand eingetragenes Gewicht ändert das Workout, nicht das Arbeitsgewicht', () => {
    const w = wo([entry('kb-swing', 12, { range: 'Moderate', kg: 24 })]);
    const option = next(w, 5, KB).find((o) => o.load);
    expect(option?.offer).toBeUndefined();
    expect(applySteps(w, option?.steps ?? []).modules[0]?.entries[0]?.load).toEqual({ range: 'Moderate', kg: 28 });
    // Mehr Gewicht mit weniger Wdh gehört zusammen: Hat ein Plan andere Wdh, bleibt dort beides (B-279).
    const adapted = wo([entry('kb-swing', 15, { range: 'Moderate', kg: 24 })]);
    expect(applySteps(adapted, option?.steps ?? [])).toBe(adapted);
  });
});

describe('Runden', () => {
  const ctx = (w: Workout, own: Workout | undefined = w) => ({ workout: w, own, lib });
  const w = wo([entry('push-up', 10)]);
  const at = (over: Partial<Module>) => wo([entry('push-up', 10)], over);

  it('alle geschafft und Gesamt-RPE bis 6: eine mehr, mit der Zeit von heute hochgerechnet', () => {
    expect(nextRounds(result(), 6, {}, ctx(w))).toEqual({
      step: { kind: 'rounds', moduleId: 'm', from: 5, to: 6 },
      sec: { from: 600, to: 720 },
    });
    expect(nextRounds(result(), 7, {}, ctx(w))).toBeUndefined();
    expect(nextRounds(result(), undefined, {}, ctx(w))).toBeUndefined();
  });
  it('nicht alle geschafft und ab RPE 9: eine weniger, mindestens zwei bleiben', () => {
    const capped = result({ capped: true, windowsDone: 3 });
    expect(nextRounds(capped, 9, {}, ctx(w))?.step).toMatchObject({ from: 5, to: 4 });
    expect(nextRounds(capped, 8, {}, ctx(w))).toBeUndefined();
    const two = at({ format: { kind: 'forTime', rounds: 2 } });
    expect(nextRounds(result({ capped: true, windowsDone: 1 }), 10, {}, ctx(two))).toBeUndefined();
  });
  it('nicht über das Cap hinaus', () => {
    expect(nextRounds(result(), 5, {}, ctx(at({ format: { ...ROUNDS, capSec: 700 } })))).toBeUndefined();
    expect(nextRounds(result(), 5, {}, ctx(at({ format: { ...ROUNDS, capSec: 720 } })))).toBeDefined();
  });
  it('feste Pausen zwischen den Runden dauern gleich lang, hochgerechnet wird nur die Arbeit (B-280)', () => {
    // 600 s mit vier Pausen zu 120 s: 24 s Arbeit je Runde, also 6 × 24 + 5 × 120.
    const rests = (capSec: number) => ctx(at({ format: { ...ROUNDS, roundRestSec: 120, capSec } }));
    expect(nextRounds(result(), 6, {}, rests(800))?.sec).toEqual({ from: 600, to: 744 });
    expect(nextRounds(result(), 6, {}, rests(730))).toBeUndefined();
  });
  it('EMOM: die Dauer steht fest', () => {
    const emom = at({ format: { kind: 'everyX', intervalSec: 60, rounds: 10 } });
    expect(nextRounds(result(), 5, {}, ctx(emom))).toMatchObject({ step: { from: 10, to: 11 }, sec: { from: 600, to: 660 } });
  });
  it.each([
    ['AMRAP', at({ format: { kind: 'amrap', durationSec: 600 } })],
    ['Schema', at({ schema: [21, 15, 9] })],
    ['eine Runde', at({ format: { kind: 'forTime', rounds: 1 } })],
    ['EMOM im Wechsel', at({ format: { kind: 'everyX', intervalSec: 60, rounds: 10, turns: true } })],
    ['Warm-up', at({ role: 'Warm-up' })],
    ['Buy-in', at({ role: 'Buy-in' })],
  ])('%s: kein Vorschlag', (_, other) => {
    expect(nextRounds(result(), 5, {}, ctx(other))).toBeUndefined();
  });
  it('feste Workouts behalten ihre Runden', () => {
    expect(nextRounds(result(), 5, {}, { workout: w, own: undefined, lib })).toBeUndefined();
  });
});

describe('Anwenden', () => {
  const w = wo([entry('kb-swing', 10, RANGE), entry('push-up', 10)]);
  it('ändert nur, was noch so dasteht, sonst bleibt es dasselbe Workout', () => {
    const steps = [
      { kind: 'amount', entryIds: ['push-up'], measure: 'reps', from: 10, to: 11 },
      { kind: 'rounds', moduleId: 'm', from: 5, to: 6 },
    ] as const;
    const after = applySteps(w, steps);
    expect(after.modules[0]?.format).toMatchObject({ rounds: 6 });
    expect(after.modules[0]?.entries[0]).toBe(w.modules[0]?.entries[0]);
    expect(applySteps(after, steps)).toBe(after);
    expect(applySteps(w, [])).toBe(w);
  });
  it('Runden nur, wo sie auch im angepassten Plan frei sind (B-281)', () => {
    const step = { kind: 'rounds', moduleId: 'm', from: 6, to: 7 } as const;
    const emom = { kind: 'everyX', intervalSec: 60, rounds: 6 } as const;
    const plan = (over: Partial<Module>) => wo([entry('kb-swing', 10), entry('push-up', 10)], over);
    expect(applySteps(plan({ format: emom }), [step]).modules[0]?.format).toMatchObject({ rounds: 7 });
    const turns = plan({ format: { ...emom, turns: true } });
    expect(applySteps(turns, [step])).toBe(turns);
  });
  it('ein Gewicht aus dem Bereich bleibt an ihm hängen', () => {
    const step = { kind: 'load', entryIds: ['kb-swing'], from: 24, load: { kg: 28 } } as const;
    expect(applySteps(w, [step])).toBe(w);
  });
});

it('Dauer mit einer Runde mehr: gerundete Minuten, gleiche nur einmal', () => {
  expect(NEXT.roundsNow(5, { from: 760, to: 912 })).toBe('5, mit einer mehr ≈ 15 statt 13 min');
  expect(NEXT.roundsNow(2, { from: 50, to: 75 })).toBe('2, mit einer mehr ≈ 1 min');
  expect(NEXT.roundsNow(5)).toBe('5, nicht alle geschafft');
});
