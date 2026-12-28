// „Nächstes Mal“ (E-288), Sätze aus docs/spezifikation/danach.md.
import { describe, expect, it } from 'vitest';
import { byId } from '../../src/core/library/exercise';
import { START_EXERCISES } from '../../src/core/library/start-exercises';
import { fromPace, paceUnit, toPace } from '../../src/core/rules/pace';
import { RANGE_REPS, type Range } from '../../src/core/rules/ranges';
import { splitSides } from '../../src/core/timer/dose';
import type { ModuleResult } from '../../src/core/timer/engine';
import type { Entry, Format, Load, Module, Target, TempoKind, Workout } from '../../src/core/timer/model';
import type { HistoryEntry } from '../../src/core/workout/history';
import { applySteps, fitting, nextAmount, nextFor, nextPace, nextRounds, nextSchema, timesInRow } from '../../src/core/workout/next';
import { maxRepsAt, offerFor, pctAt, type RateItem, type Review, rateItems } from '../../src/core/workout/review';
import { adjustKey } from '../../src/core/workout/used-load';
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
  const offer = offerFor(it, ist, loads);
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
    expect(short(next(wo([entry('front-squat', 10, { ...RANGE, kg: 60 })]), 6, BAR))).toEqual(['62.5 kg', '11']);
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
        return [it, 6, offerFor(it, 6, KB), 28, { workout: w, own: undefined, lib }] as const;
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
  it('in Intervallen gibt der Timer die Haltezeit vor: keine andere Menge (B-297)', () => {
    const plank = (format: Format) => wo([entry('plank', 40, undefined, { measure: 'seconds' })], { format });
    const intervals = { workSec: 40, restSec: 20, skipLastRest: false } as const;
    expect(short(next(plank({ kind: 'intervals', rounds: 5, ...intervals }), 5))).toEqual([]);
    expect(short(next(plank(ROUNDS), 5))).toEqual(['45']);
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
    expect(short(nextFor(it1, 5, offerFor(it1, 5, KB), 20, c))).toEqual(['20 kg']);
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

describe('Schritt passend zur RPE (E-294)', () => {
  const squat = (reps: number, kg: number) => wo([entry('front-squat', reps, { ...RANGE, kg })]);
  const at = (w: Workout, ist: number, target: number, loads = BAR) => short(next(w, ist, loads, w, target))[0];

  it('höchstens rund 4 % je Stufe, mehr als drei zählen wie drei', () => {
    expect([7, 6, 5].map((ist) => at(squat(5, 75), ist, 8))).toEqual(['77.5 kg', '80 kg', '82.5 kg']);
    expect(at(squat(5, 75), 5, 10)).toBe('82.5 kg');
    expect([8, 9, 10].map((ist) => at(squat(5, 75), ist, 7))).toEqual(['72.5 kg', '70 kg', '70 kg']);
  });
  it('ist nur ein weiteres Gewicht da, eben dieses', () => {
    const [it] = rateItems(squat(5, 40), [result()], lib);
    expect(it && offerFor({ ...it, targetRpe: 8 }, 7, [40, 50])?.to).toBe(50);
  });
  it('dieselben Wdh passen danach zum Ziel, bei jeder Menge und RPE', () => {
    for (let reps = 1; reps <= 30; reps++)
      for (let target = 6; target <= 10; target++)
        for (let ist = 5; ist < target; ist++) {
          const it = { ...(rateItems(squat(reps, 80), [result()], lib)[0] as RateItem), targetRpe: target };
          const to = offerFor(it, ist, BAR)?.to ?? 0;
          const then = 10 - (maxRepsAt((pctAt(reps + 10 - ist) * to) / 80) - reps);
          expect(to).toBeGreaterThan(80);
          // Nur der eine kleinste Schritt darf darüber hinaus gehen.
          if (to > 82.5) expect([reps, target, ist, then < target + 1]).toEqual([reps, target, ist, true]);
        }
  });
  it('winzige Scheiben: nicht das nächste, sondern das passende', () => {
    const fine = Array.from({ length: 60 }, (_, i) => 20 + i * 1.25);
    expect(at(squat(5, 60), 6, 8, fine)).toBe('63.75 kg');
  });
  it('ohne Ausstattung mehrere Schritte der Langhantel', () => {
    const [it] = rateItems(squat(5, 75), [result()], lib);
    if (!it) throw new Error('keine Zeile');
    expect(offerFor({ ...it, targetRpe: 8 }, 5, undefined, 2.5)?.to).toBe(82.5);
    expect(offerFor({ ...it, targetRpe: 7 }, 8, undefined, 2.5)?.to).toBe(72.5);
  });
  it('Wdh: ab drei Stufen ein Fünftel', () => {
    const w = wo([entry('push-up', 20)]);
    expect([5, 6].map((ist) => short(next(w, ist, undefined, w, 8)))).toEqual([['24'], ['22']]);
    expect(short(next(w, 10))).toEqual(['16']);
  });
  it('m, s und cal: die kleinere Änderung zuerst', () => {
    const carry = (m: number) => wo([entry('farmer-carry', m, RANGE, { measure: 'meters' })]);
    expect(short(next(carry(20), 6, KB))).toEqual(['28 kg', '30']);
    expect(short(next(carry(100), 6, KB))).toEqual(['110', '28 kg']);
  });
});

describe('Tempo statt Strecke (E-296)', () => {
  const pace = (kind: TempoKind, sec: number): Target => ({ kind, per10: fromPace(paceUnit(kind), sec) });
  const shown = (t: Target | undefined) => t && toPace(paceUnit(t.kind), t.per10);
  const run = (over: Partial<Entry> = {}, id = 'run') => entry(id, 1000, undefined, { measure: 'meters', ...over });
  const nextOf = (w: Workout, ist: number, done = result(), over: object = {}) => {
    const [it] = rateItems(w, [done], lib, 80);
    if (!it) throw new Error('keine Zeile');
    return nextFor(it, ist, undefined, undefined, { workout: w, own: w, lib, results: [done], ...over });
  };

  it.each([
    ['pace', 270, false, 265, 275],
    ['pace', 270, true, 260, 280],
    ['pace', 292, false, 285, 300],
    ['split500', 120, false, 118, 122],
    ['split1000', 240, false, 235, 245],
  ] as const)('%s %i s, weit daneben: %s', (kind, sec, far, up, down) => {
    expect([true, false].map((x) => shown(nextPace(pace(kind, sec), x, far)))).toEqual([up, down]);
  });
  it('das Ziel-Tempo ändert sich, die Strecke nie', () => {
    const w = wo([run({ target: pace('pace', 270) }), entry('push-up', 10)]);
    const [only, ...rest] = nextOf(w, 6);
    expect(rest).toEqual([]);
    expect(only?.amount).toBeUndefined();
    expect(shown(only?.pace?.to)).toBe(265);
    const after = applySteps(w, only?.steps ?? []).modules[0]?.entries[0];
    expect([after?.dose, shown(after?.target)]).toEqual([{ mode: 'fixed', value: 1000 }, 265]);
  });
  it('ohne Ziel-Tempo zählt das gelaufene, wenn der Lauf allein in einem fertigen For Time steht', () => {
    // 5 Runden in 24:20 sind 4:52 je km.
    const alone = wo([run()]);
    const done = result({ endMs: 1_460_000 });
    const [only] = nextOf(alone, 6, done);
    expect([only?.pace?.from, shown(only?.pace?.to)]).toEqual([undefined, 285]);
    expect(shown(applySteps(alone, only?.steps ?? []).modules[0]?.entries[0]?.target)).toBe(285);
    // Pausen zwischen den Runden sind nicht gelaufen: 4 × 60 s ab.
    const paused = wo([run()], { format: { kind: 'forTime', rounds: 5, roundRestSec: 60 } });
    expect(shown(nextOf(paused, 6, result({ endMs: 1_700_000 }))[0]?.pace?.to)).toBe(285);
  });
  it('gelaufen ist, was unter „Geschafft“ steht, nicht das Geplante (B-283)', () => {
    // 2.500 statt 5.000 m in 24:20 sind 9:44 je km.
    const [only] = nextOf(wo([run()]), 9, result({ endMs: 1_460_000 }), { done: { adjust: { [adjustKey(0, 'run')]: -2500 } } });
    expect(shown(only?.pace?.to)).toBe(595);
  });
  it.each([
    ['mit anderen Übungen', wo([run(), entry('push-up', 10)]), result(), {}],
    ['nicht fertig', wo([run()]), result({ rounds: 3, capped: true }), {}],
    ['mit Ziel-RPE', wo([run({ rpe: 8 })]), result(), {}],
    ['kein eigenes Workout', wo([run({ target: pace('pace', 270) })]), result(), { own: undefined }],
    ['Meter fehlen', wo([run({ target: pace('pace', 270) })]), result(), { short: new Set(['run']) }],
    ['Plan mit anderem Tempo', wo([run({ target: pace('pace', 270) })]), result(), { own: wo([run({ target: pace('pace', 280) })]) }],
  ])('kein Vorschlag: %s', (_, w, done, over) => {
    expect(nextOf(w, 5, done, over)).toEqual([]);
  });
  it('gilt auch bei Zeit mit Ziel-Tempo; Kalorien wachsen in der Menge', () => {
    const row = (over: Partial<Entry>) => wo([entry('row', 60, undefined, over), entry('push-up', 10)]);
    expect(shown(nextOf(row({ measure: 'seconds', target: pace('split500', 120) }), 6)[0]?.pace?.to)).toBe(118);
    expect(nextOf(row({ measure: 'calories' }), 6)[0]?.amount?.to).toBe(66);
    // Auch mit Ziel-Tempo (B-289); nur Max-Kalorien haben keine Menge, die wachsen kann.
    const paced = { measure: 'calories', target: pace('split500', 120) } as const;
    expect(nextOf(row(paced), 6).map((o) => [o.amount?.to, o.pace])).toEqual([[66, undefined]]);
    expect(shown(nextOf(row({ ...paced, dose: { mode: 'max' } }), 6)[0]?.pace?.to)).toBe(118);
  });
});

describe('Schema (E-296)', () => {
  it('kein Vorschlag, wenn keine Übung dem Schema folgt (B-297)', () => {
    const w = wo([entry('push-up', 10)], { schema: [21, 15, 9], format: { kind: 'forTime', rounds: 3 } });
    expect(nextRounds(result({ rounds: 3 }), 6, {}, { workout: w, own: w, lib })).toBeUndefined();
  });
  it.each([
    [
      [21, 15, 9],
      [24, 18, 12],
      [18, 12, 6],
    ],
    [[10, 9, 8, 7, 6, 5, 4, 3, 2, 1], [11, 10, 9, 8, 7, 6, 5, 4, 3, 2], undefined],
    [
      [50, 40, 30, 20, 10],
      [55, 45, 35, 25, 15],
      [45, 35, 25, 15, 5],
    ],
    [
      [15, 12, 9],
      [18, 15, 12],
      [12, 9, 6],
    ],
    [
      [27, 21, 15, 9],
      [30, 24, 18, 12],
      [24, 18, 12, 6],
    ],
    [[1, 2, 3], [2, 3, 4], undefined],
    [[2.5, 1.5], [3.5, 2.5], undefined],
  ])('%j wird %j oder %j', (schema, up, down) => {
    expect([nextSchema(schema, true), nextSchema(schema, false)]).toEqual([up, down]);
  });

  const w = wo([entry('thruster', 0, RANGE, { dose: { mode: 'schema', factor: 1 } })], {
    schema: [21, 15, 9],
    format: { kind: 'forTime', rounds: 3 },
  });
  const ctx = (own = w) => ({ workout: w, own, lib });
  const all = result({ rounds: 3, endMs: 450_000 });

  it('alle Stufen geschafft und leicht: größere Stufen, mit neuer Dauer', () => {
    const next = nextRounds(all, 6, {}, ctx());
    expect(next).toMatchObject({ step: { kind: 'schema', from: [21, 15, 9], to: [24, 18, 12] }, sec: { from: 450, to: 540 } });
    const after = applySteps(w, next ? [next.step] : []);
    expect(after.modules[0]).toMatchObject({ schema: [24, 18, 12], format: { rounds: 3 } });
    expect(NEXT.schemaNow([21, 15, 9], next?.sec)).toBe('21-15-9, dann ≈ 9 statt 8 min');
  });
  it('nicht alle geschafft und sehr schwer: kleinere Stufen; sonst nichts', () => {
    expect(nextRounds(result({ rounds: 2, capped: true }), 9, {}, ctx())?.step).toMatchObject({ to: [18, 12, 6] });
    expect(nextRounds(all, 7, {}, ctx())).toBeUndefined();
    expect(nextRounds(result({ rounds: 2, capped: true }), 8, {}, ctx())).toBeUndefined();
  });
  it('über dem Cap oder mit anderem Schema im Original kein Vorschlag', () => {
    const capped = { ...w, modules: w.modules.map((m) => ({ ...m, format: { kind: 'forTime', rounds: 3, capSec: 500 } as const })) };
    expect(nextRounds(all, 5, {}, { workout: capped, own: capped, lib })).toBeUndefined();
    // Schneller als geschätzt: Auch wenn schon die Schätzung über dem Cap liegt, wächst die Zeit mit den Stufen (B-286).
    const slow = { ...capped, modules: capped.modules.map((m) => ({ ...m, format: { ...m.format, capSec: 120 } })) };
    expect(nextRounds({ ...all, endMs: 110_000 }, 5, {}, { workout: slow, own: slow, lib })).toBeUndefined();
    const other = { ...w, modules: w.modules.map((m) => ({ ...m, schema: [15, 12, 9] })) };
    expect(nextRounds(all, 5, {}, ctx(other))).toBeUndefined();
    expect(applySteps(other, [{ kind: 'schema', moduleId: 'm', from: [21, 15, 9], to: [24, 18, 12] }])).toBe(other);
  });
});

describe('Zum 2. Mal (E-295)', () => {
  const w = wo([entry('kb-swing', 10, RANGE)]);
  const [it2] = rateItems(w, [result()], lib);
  if (!it2) throw new Error('keine Zeile');
  const time = (rpe: number | undefined, workout = w, over: Partial<Review> = {}): HistoryEntry => ({
    id: 'h',
    workoutId: 'w',
    date: '2026-12-01',
    endedAt: 0,
    grossMs: 600_000,
    results: [result()],
    workout,
    review: { stars: 3, rpe: rpe === undefined ? {} : { [it2.key]: rpe }, targets: { [it2.key]: 7 }, extraReps: {}, ...over },
    v: 1,
  });
  const times = (...past: HistoryEntry[]) => timesInRow(it2, 5, w, past, lib);

  it('zählt gleiche Urteile hintereinander, heute mit', () => {
    expect(times()).toBe(1);
    expect(times(time(6), time(5))).toBe(3);
    expect(times(time(6), time(7), time(5))).toBe(2);
    expect(times(time(9))).toBe(1);
  });
  it('ohne RPE für die Übung zählt nicht und unterbricht nicht', () => {
    expect(times(time(undefined), time(6))).toBe(2);
  });
  it('andere Menge, anderes Gewicht oder anderes Workout beendet oder zählt nicht', () => {
    expect(times(time(6, wo([entry('kb-swing', 9, RANGE)])), time(6))).toBe(1);
    // Fünf statt drei Runden sind auch mehr (B-287).
    expect(times(time(6, wo(w.modules[0]?.entries as Entry[], { format: { kind: 'forTime', rounds: 3 } })), time(6))).toBe(1);
    expect(times(time(6, w, { loads: { [adjustKey(0, 'kb-swing')]: { kg: 20 } } }))).toBe(1);
    expect(times({ ...time(6), workoutId: 'anderes' }, time(6))).toBe(2);
  });
  it('anderer Ablauf der Seiten oder anderer Abstand ist eine andere Menge (B-290)', () => {
    const swing = (over: Partial<Entry>) => wo([entry('kb-swing', 10, RANGE, over)]);
    const now = swing({ sides: 'alternating' });
    const inRow = (before: Workout) => timesInRow(it2, 5, now, [time(6, before)], lib);
    expect([inRow(now), inRow(swing({ sides: 'perRound' }))]).toEqual([2, 1]);
    const every = (everySec: number) => swing({ insert: { everySec } });
    expect(timesInRow(it2, 5, every(60), [time(6, every(120))], lib)).toBe(1);
  });
  it('zwei Geräte statt eines sind ein anderes Gewicht, ein anderes Cap davor ist ein anderer Timer (B-292)', () => {
    const swings = (count?: number) => wo([entry('kb-swing', 10, { ...RANGE, ...(count ? { count } : {}) })]);
    expect([swings(1), swings(2)].map((before) => times(time(6, before)))).toEqual([2, 1]);
    // Der AMRAP in der Restzeit steht im zweiten Modul und teilt das Cap des ersten.
    const rest = (capSec: number): Workout => ({
      ...w,
      modules: [
        { ...(wo([entry('push-up', 10)], { format: { kind: 'forTime', rounds: 1, capSec } }).modules[0] as Module), id: 'davor' },
        wo([entry('kb-swing', 10, RANGE)], { format: { kind: 'amrapUntilCap' } }).modules[0] as Module,
      ],
    });
    const past = (capSec: number) => ({ ...time(6, rest(capSec)), results: [result(), result({ moduleIndex: 1 })] });
    expect([600, 900].map((cap) => timesInRow(it2, 5, rest(600), [past(cap)], lib))).toEqual([2, 1]);
  });
  it('reihum zählt, wie oft die Übung drankommt; eine geänderte Nachbarübung stört nicht (B-293)', () => {
    const tabata: Format = { kind: 'intervals', workSec: 40, restSec: 20, rounds: 10, skipLastRest: false };
    const round = (...others: Entry[]) => wo([entry('kb-swing', 10, RANGE), ...others], { format: tabata });
    const inRow = (now: Workout, before: Workout) => timesInRow(it2, 5, now, [time(6, before)], lib);
    expect(inRow(round(entry('push-up', 10)), round())).toBe(1);
    expect(inRow(round(entry('push-up', 11)), round(entry('push-up', 10)))).toBe(2);
  });
  it('stand die Übung damals öfter im Workout, war es mehr (B-291)', () => {
    const twice = wo([entry('kb-swing', 10, RANGE), entry('push-up', 10), entry('kb-swing', 10, RANGE, { id: 'zweite' })]);
    expect(times(time(6, twice), time(6))).toBe(1);
  });
  it('dazwischen mit anderem Gewicht geplant und bewertet beendet die Reihe, ohne RPE nicht (B-284)', () => {
    const heavier = wo([entry('kb-swing', 10, { ...RANGE, kg: 28 })]);
    const [other] = rateItems(heavier, [result()], lib);
    const between = (rpe: Review['rpe']) => time(undefined, heavier, { rpe, targets: { [other?.key ?? '']: 7 } });
    expect(times(between({ [other?.key ?? '']: 6 }), time(6))).toBe(1);
    expect(times(between({}), time(6))).toBe(2);
    // Steht die Übung zweimal im Workout, sagt die andere Zeile nichts über diese.
    expect(times(time(undefined, w, { rpe: { [other?.key ?? '']: 6 } }), time(6))).toBe(2);
  });
  it('fehlte damals etwas, zählt es für „zu schwer“, aber nicht für „zu leicht“ (B-288)', () => {
    const missing = { adjust: { [adjustKey(0, 'kb-swing')]: -10 } };
    expect(times(time(6, w, missing), time(6))).toBe(1);
    expect(timesInRow(it2, 9, w, [time(9, w, missing), time(9)], lib)).toBe(3);
  });
  it('„passt“ ist keine Reihe (B-285)', () => {
    expect(timesInRow(it2, 7, w, [time(7), time(7)], lib)).toBe(1);
  });
  it('so steht es da', () => {
    expect([NEXT.again(2, true), NEXT.again(3, false)]).toEqual(['zum 2. Mal zu leicht', 'zum 3. Mal zu schwer']);
  });
});

describe('Runden', () => {
  const ctx = (w: Workout, own: Workout | undefined = w) => ({ workout: w, own, lib });
  const w = wo([entry('push-up', 10)]);
  const at = (over: Partial<Module>) => wo([entry('push-up', 10)], over);

  it('alle geschafft und Gesamt-RPE bis 6: eine mehr, mit der Zeit von heute hochgerechnet', () => {
    expect(nextRounds(result(), 6, {}, ctx(w))).toEqual({
      step: { kind: 'rounds', moduleId: 'm', from: 5, to: 6, sec: 720 },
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
    ['Schema im EMOM', at({ schema: [21, 15, 9], format: { kind: 'everyX', intervalSec: 60, rounds: 9 } })],
    ['eine Runde', at({ format: { kind: 'forTime', rounds: 1 } })],
    ['EMOM im Wechsel', at({ format: { kind: 'everyX', intervalSec: 60, rounds: 10, turns: true } })],
    ['Warm-up', at({ role: 'Warm-up' })],
    ['Buy-in', at({ role: 'Buy-in' })],
  ])('%s: kein Vorschlag', (_, other) => {
    expect(nextRounds(result(), 5, {}, ctx(other))).toBeUndefined();
  });
  it('das Cap zählt auch im Original und in jedem künftigen Plan (B-282)', () => {
    const cap = (capSec: number) => at({ format: { kind: 'forTime', rounds: 5, capSec } });
    const next = (own: Workout) => nextRounds(result(), 6, {}, { workout: cap(800), own, lib });
    expect(next(cap(650))).toBeUndefined();
    const step = next(cap(800))?.step;
    if (!step) throw new Error('kein Vorschlag');
    expect(applySteps(cap(720), [step]).modules[0]?.format).toMatchObject({ rounds: 6 });
    const short = cap(650);
    expect(applySteps(short, [step])).toBe(short);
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
