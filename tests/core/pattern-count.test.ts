import { describe, expect, it } from 'vitest';
import { patternCounter } from '../../src/core/calendar/week';
import { countedFamilies, countedPatterns, type Exercise, familyOf, type Pattern } from '../../src/core/library/exercise';
import { splitSides } from '../../src/core/timer/dose';
import { buildPlan, type ModuleResult, replay, type TimerEvent } from '../../src/core/timer/engine';
import type { Entry, Format, Module, Workout } from '../../src/core/timer/model';
import { adjustTo, brokenEntries, doneEntries } from '../../src/core/workout/balance';
import { type HistoryEntry, parseHistoryEntry, recordOf, workedIn } from '../../src/core/workout/history';

// Zählung je Muster (E-202, E-204, B-131, B-132): was gemacht wurde, nicht was geschätzt war.
const exercise = (id: string, ...patterns: Pattern[]): Exercise =>
  ({
    id,
    name: id,
    patterns,
    tempi: ['reps'],
    equipmentCount: 1,
    unilateral: false,
    tempo: { reps: 5 },
    source: 'own',
    v: 1,
  }) as unknown as Exercise;
const swing = exercise('swing', 'hinge');
const press = exercise('press', 'pushV');
const thruster = exercise('thruster', 'squat', 'pushV');
const pushup = exercise('pushup', 'pushH');
const count = patternCounter([swing, press, thruster, pushup]);

const reps = (id: string, value: number, more: Partial<Entry> = {}): Entry => ({
  id,
  exerciseId: id,
  name: id,
  measure: 'reps',
  dose: { mode: 'fixed', value },
  ...more,
});
const mod = (format: Format, entries: Entry[], more: Partial<Module> = {}): Module => ({
  id: 'm',
  role: 'Hauptteil',
  title: '',
  format,
  entries,
  transition: { kind: 'direct' },
  ...more,
});
const result = (more: Partial<ModuleResult> = {}): ModuleResult => ({
  moduleIndex: 0,
  startMs: 0,
  endMs: 0,
  splitsMs: [],
  rounds: 0,
  capped: false,
  skipped: false,
  ...more,
});
function done(modules: Module[], results: ModuleResult[], extraReps: Record<string, number> = {}): HistoryEntry {
  const workout: Workout = { id: 'w', name: 'W', modules };
  return {
    id: 'h',
    workoutId: 'w',
    date: '2026-12-21',
    endedAt: 1,
    grossMs: 1,
    results,
    workout,
    review: { stars: 4, rpe: {}, extraReps },
    v: 1,
  };
}
function repsOf(e: HistoryEntry): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [p, a] of count.done(e).amounts) if (a.reps) out[familyOf(p)] = (out[familyOf(p)] ?? 0) + a.reps;
  return out;
}

describe('Welche Muster eine Übung zählt (E-204)', () => {
  it('jedes Muster voll; Push H und V sind ein Push', () => {
    expect(countedFamilies(swing)).toEqual(['hinge']);
    expect(countedFamilies(thruster)).toEqual(['squat', 'push']);
    expect(countedFamilies(exercise('x', 'pushH', 'pushV'))).toEqual(['push']);
    // Mit Richtung nur das erste, sonst zählte die Menge bei H und V doppelt.
    expect(countedPatterns(exercise('x', 'pushH', 'pushV'))).toEqual(['pushH']);
    expect(countedFamilies({ patterns: [] })).toEqual([]);
  });
  it('KB Swings geben keine Einheit und keine Wdh für Core, geplant wie gemacht (B-132)', () => {
    const m = mod({ kind: 'amrap', durationSec: 600 }, [reps('swing', 10)]);
    expect(count.planned({ id: 'w', name: 'W', modules: [m] }).families).toEqual(['hinge']);
    expect(count.done(done([m], [result({ rounds: 5 })])).families).toEqual(['hinge']);
  });
});

describe('Gemachte Wdh kommen aus dem Ergebnis (B-131)', () => {
  it('AMRAP: Runden × Wdh und die angefangene Runde in der Reihenfolge der Übungen', () => {
    const m = mod({ kind: 'amrap', durationSec: 1200 }, [reps('swing', 15), reps('pushup', 10)]);
    expect(repsOf(done([m], [result({ rounds: 6 })], { 0: 5 }))).toEqual({ hinge: 95, push: 60 });
    expect(repsOf(done([m], [result({ rounds: 6 })], { 0: 18 }))).toEqual({ hinge: 105, push: 63 });
    // Mehr Wdh als eine Runde hat: Die nächste Runde zählt weiter, nichts geht verloren.
    expect(repsOf(done([m], [result({ rounds: 0 })], { 0: 30 }))).toEqual({ hinge: 20, push: 10 });
  });
  it('For Time: fertig zählt alles, nach Cap oder Abbruch nur die abgeschlossenen Runden', () => {
    const m = mod({ kind: 'forTime', rounds: 3, capSec: 300 }, [reps('thruster', 0, { dose: { mode: 'schema', factor: 1 } })], {
      schema: [21, 15, 9],
    });
    expect(repsOf(done([m], [result({ splitsMs: [1, 2, 3] })]))).toEqual({ squat: 45, push: 45 });
    expect(repsOf(done([m], [result({ splitsMs: [1, 2], capped: true })]))).toEqual({ squat: 36, push: 36 });
    expect(repsOf(done([m], [result({ skipped: true })]))).toEqual({});
  });
  it('EMOM und Intervalle: nach vorzeitigem Ende nur die vollen Runden der gelaufenen Zeit', () => {
    const emom = mod({ kind: 'everyX', intervalSec: 60, rounds: 10 }, [reps('press', 5)]);
    expect(repsOf(done([emom], [result({ endMs: 600_000 })]))).toEqual({ push: 50 });
    expect(repsOf(done([emom], [result({ endMs: 250_000, skipped: true })]))).toEqual({ push: 20 });
    // Reihum: Runde 1 und 3 Swing, Runde 2 Press; 20 s Arbeit + 10 s Pause, Ende direkt nach der dritten Arbeit.
    const tabata = mod({ kind: 'intervals', workSec: 20, restSec: 10, rounds: 8, skipLastRest: false }, [
      reps('swing', 8),
      reps('press', 5),
    ]);
    expect(repsOf(done([tabata], [result({ endMs: 80_000, skipped: true })]))).toEqual({ hinge: 16, push: 5 });
  });
  it('EMOM und Intervalle: der Timer zählt die Runden, auch mit übersprungener Pause und „Runde fertig“ (B-133)', () => {
    // Wie in der App: Timer laufen lassen, Ergebnis speichern und wieder lesen.
    const run = (m: Module, events: TimerEvent[]) => {
      const workout: Workout = { id: 'w', name: 'W', modules: [m] };
      const all: TimerEvent[] = [{ type: 'start', at: 0 }, ...events];
      const view = replay(workout, buildPlan(workout, 0), all, all.at(-1)?.at ?? 0);
      const saved = parseHistoryEntry(recordOf(workout, view, 'h', 1, '2026-12-21'));
      if (!saved.ok) throw new Error('Eintrag nicht lesbar');
      return repsOf(saved.value);
    };
    const tabata = mod({ kind: 'intervals', workSec: 20, restSec: 10, rounds: 8, skipLastRest: false }, [reps('swing', 8)]);
    // Erste Pause bei 20 s übersprungen, Ende nach der zweiten Arbeit bzw. mitten in ihr.
    expect(
      run(tabata, [
        { type: 'next', at: 20_000 },
        { type: 'finish', at: 40_000 },
      ]),
    ).toEqual({ hinge: 16 });
    expect(
      run(tabata, [
        { type: 'next', at: 20_000 },
        { type: 'finish', at: 39_000 },
      ]),
    ).toEqual({ hinge: 8 });
    expect(run(tabata, [{ type: 'finish', at: 10_000 }])).toEqual({});
    const emom = mod({ kind: 'everyX', intervalSec: 60, rounds: 10 }, [reps('press', 5)]);
    // Im dritten Fenster „Runde fertig“, dann beendet; zurückgenommen zählt es nicht.
    expect(
      run(emom, [
        { type: 'round', at: 150_000 },
        { type: 'finish', at: 160_000 },
      ]),
    ).toEqual({ push: 15 });
    expect(
      run(emom, [
        { type: 'round', at: 150_000 },
        { type: 'undo', at: 152_000, ref: 150_000 },
        { type: 'finish', at: 160_000 },
      ]),
    ).toEqual({ push: 10 });
  });
  it('korrigierte Runden und „+ Wdh“ gelten bei jedem Timer, höchstens die geplanten (E-205)', () => {
    const m = mod({ kind: 'forTime', rounds: 3, capSec: 300 }, [reps('swing', 10), reps('press', 5)]);
    const capped = done([m], [result({ splitsMs: [1], capped: true })], { 0: 12 });
    const fix = (rounds?: number) => ({
      ...capped,
      review: { ...capped.review, ...(rounds === undefined ? {} : { rounds: { 0: rounds } }) },
    });
    expect(repsOf(fix() as HistoryEntry)).toEqual({ hinge: 20, push: 7 });
    expect(repsOf(fix(2) as HistoryEntry)).toEqual({ hinge: 30, push: 12 });
    // Alle Runden geschafft: Es gibt keine angefangene mehr.
    expect(repsOf(fix(3) as HistoryEntry)).toEqual({ hinge: 30, push: 15 });
    expect(repsOf(fix(9) as HistoryEntry)).toEqual({ hinge: 30, push: 15 });
    // Auch ein regulär durchgelaufenes EMOM.
    const emom = done([mod({ kind: 'everyX', intervalSec: 60, rounds: 10 }, [reps('press', 5)])], [result({ endMs: 600_000 })]);
    expect(repsOf({ ...emom, review: { stars: 4, rpe: {}, extraReps: {}, rounds: { 0: 8 } } })).toEqual({ push: 40 });
  });
  it('Abweichung je Übung bleibt, wenn sich die Runden ändern; auf 0 gesetzt zählt sie nicht als Einheit (E-205)', () => {
    const m = mod({ kind: 'everyX', intervalSec: 60, rounds: 8 }, [reps('swing', 12), reps('pushup', 10)]);
    const e = (adjust: Record<string, number>, rounds: Record<string, number> = {}): HistoryEntry => ({
      ...done([m], [result({ endMs: 480_000 })]),
      review: { stars: 4, rpe: {}, extraReps: {}, rounds, adjust },
    });
    expect(repsOf(e({ '0|pushup': -6 }))).toEqual({ hinge: 96, push: 74 });
    expect(repsOf(e({ '0|pushup': -6 }, { 0: 7 }))).toEqual({ hinge: 84, push: 64 });
    expect(repsOf(e({ '0|pushup': 4 }))).toEqual({ hinge: 96, push: 84 });
    expect(count.done(e({ '0|pushup': -100 })).families).toEqual(['hinge']);
    expect(repsOf(e({ '0|pushup': -100 }))).toEqual({ hinge: 96 });
    // Ein anderes Modul mit derselben Übung ist nicht gemeint.
    expect(repsOf(e({ '1|pushup': -6 }))).toEqual({ hinge: 96, push: 80 });
  });
  it('Intervalle mit beiden Seiten nacheinander: jede Seite gehört zu ihrer Übung (B-140)', () => {
    const m = mod({ kind: 'intervals', workSec: 20, restSec: 10, rounds: 2, skipLastRest: false }, [
      reps('press', 5, { sides: 'sequential' }),
    ]);
    const e = done([m], [result({ endMs: 60_000 })]);
    expect(doneEntries(m, new Map([[press.id, press]]), workedIn(e, 0))).toMatchObject([{ full: 5, done: 5 }]);
    expect(count.done(e).families).toEqual(['push']);
  });

  // Jede Übung mit eigenem Muster, dazu eine zweimal: Was die Karte je Übung zeigt, muss die Summe je Muster ergeben.
  const formats: [string, Format][] = [
    ['For Time', { kind: 'forTime', rounds: 3, capSec: 600 }],
    ['EMOM', { kind: 'everyX', intervalSec: 60, rounds: 7 }],
    ['Intervalle', { kind: 'intervals', workSec: 25, restSec: 10, rounds: 7, skipLastRest: false }],
    ['AMRAP', { kind: 'amrap', durationSec: 600 }],
  ];
  const sides = [undefined, 'sequential', 'alternating', 'perRound'] as const;
  const doses = [{ mode: 'fixed', value: 5 }, { mode: 'schema', factor: 1 }, { mode: 'max' }] as const;
  const cases = formats.flatMap(([name, f]) =>
    sides.flatMap((s) => doses.map((d) => [name, s ?? 'ohne Seiten', d.mode, f, s, d] as const)),
  );
  it.each(cases)('Karte und Fortschritt zeigen dieselbe Zahl: %s, %s, %s (B-140, B-141)', (_n, _s, _d, format, s, dose) => {
    const own = (id: string, ex: Exercise): Entry => reps(id, 5, { exerciseId: ex.id, dose, ...(s ? { sides: s } : {}) });
    const m = mod(format, [own('a', swing), own('b', press), own('c', swing)], dose.mode === 'schema' ? { schema: [21, 15, 9] } : {});
    const lib = new Map([swing, press].map((x) => [x.id, { ...x, tempo: { reps: 3 } } as Exercise]));
    const counter = patternCounter([...lib.values()]);
    const base = done([m], [result({ rounds: 3, endMs: 600_000 })]);
    const rows = (e: HistoryEntry) => doneEntries(m, lib, workedIn(e, 0));
    for (const rounds of [1, 2, 3]) {
      const start: HistoryEntry = { ...base, review: { stars: 4, rpe: {}, extraReps: {}, rounds: { 0: rounds } } };
      for (const target of [1, 4, 33]) {
        const adjust = Object.fromEntries(rows(start).map((d) => [`0|${d.entry.id}`, adjustTo(d, target)]));
        const e = { ...start, review: { ...start.review, adjust } } as HistoryEntry;
        expect(rows(e).map((d) => d.done)).toEqual([target, target, target]);
        const amounts = counter.done(e).amounts;
        expect([amounts.get('hinge')?.reps, amounts.get('pushV')?.reps]).toEqual([2 * target, target]);
      }
      if (dose.mode === 'max') continue;
      const shown = rows(start);
      const sum = (id: string) => shown.filter((d) => d.entry.exerciseId === id).reduce((n, d) => n + d.done, 0);
      const amounts = counter.done(start).amounts;
      expect(amounts.get('pushV')?.reps ?? 0).toBe(sum('press'));
      // Zwei Zeilen „Seite je Runde“ mit je 2,5 Wdh runden jede für sich.
      expect(Math.abs((amounts.get('hinge')?.reps ?? 0) - sum('swing'))).toBeLessThanOrEqual(s === 'perRound' ? 1 : 0);
    }
  });
  it('auf 0 korrigierte Runden zählen nicht als Einheit; ein nicht getippter Timer schon (B-137)', () => {
    const m = mod({ kind: 'intervals', workSec: 20, restSec: 10, rounds: 8, skipLastRest: false }, [reps('swing', 12), reps('pushup', 10)]);
    const full = done([m], [result({ endMs: 240_000 })]);
    const fix = (rounds: number): HistoryEntry => ({ ...full, review: { stars: 4, rpe: {}, extraReps: {}, rounds: { 0: rounds } } });
    expect(count.done(fix(0)).families).toEqual([]);
    expect(count.done(fix(0)).patterns).toEqual([]);
    // Reihum: Nach einer Runde war nur die erste Übung dran.
    expect(count.done(fix(1)).families).toEqual(['hinge']);
    const amrap = mod({ kind: 'amrap', durationSec: 600 }, [reps('swing', 10)]);
    expect(count.done(done([amrap], [result()])).families).toEqual(['hinge']);
  });
  it('Module, die nicht mehr dran waren, zählen weder Wdh noch Einheit', () => {
    const first = mod({ kind: 'everyX', intervalSec: 60, rounds: 2 }, [reps('press', 5)]);
    const second = mod({ kind: 'amrap', durationSec: 600 }, [reps('swing', 10)], { id: 'n' });
    const e = done([first, second], [result({ endMs: 120_000 })]);
    expect(count.done(e).families).toEqual(['push']);
    expect(repsOf(e)).toEqual({ push: 10 });
  });
  it('Meter und Zeit zählen aus vollen Runden, mit Richtung (E-203)', () => {
    const m = mod({ kind: 'amrap', durationSec: 600 }, [
      reps('swing', 200, { measure: 'meters' }),
      reps('pushup', 30, { measure: 'seconds' }),
      reps('press', 10),
    ]);
    const { amounts, patterns } = count.done(done([m], [result({ rounds: 2 })], { 0: 4 }));
    expect(patterns).toEqual(['hinge', 'pushH', 'pushV']);
    expect(Object.fromEntries(amounts)).toEqual({
      hinge: { reps: 0, meters: 400, seconds: 0 },
      pushH: { reps: 0, meters: 0, seconds: 60 },
      pushV: { reps: 24, meters: 0, seconds: 0 },
    });
  });
  it('„+ Wdh“ zählt beide Seiten einzeln, das Muster die Menge je Seite (E-031, B-223)', () => {
    const entries = (sides: Entry['sides'] & string) => [reps('press', 5, { sides }), reps('swing', 10)];
    // Eine Runde 5/5, dazu 12 Wdh: noch einmal 5/5 und 2 Swings.
    for (const s of ['sequential', 'alternating'] as const) {
      const w = splitSides({ id: 'w', name: 'W', modules: [mod({ kind: 'amrap', durationSec: 600 }, entries(s))] });
      expect(repsOf(done([...w.modules], [result({ rounds: 1 })], { 0: 12 }))).toEqual({ push: 10, hinge: 12 });
    }
  });
  it('Die Karte zeigt einseitige Übungen je Seite, angepasst wird auch je Seite (E-031, E-205)', () => {
    const lib = new Map([[press.id, press]]);
    const rows = (sides: Entry['sides'] & string, adjust = 0) => {
      const { modules } = splitSides({
        id: 'w',
        name: 'W',
        modules: [mod({ kind: 'forTime', rounds: 4 }, [reps('press', 10, { sides })])],
      });
      return modules.flatMap((m) => doneEntries(m, lib, { rounds: 4, adjust: () => adjust }));
    };
    expect(rows('sequential').map((d) => [d.entry.side, d.done])).toEqual([
      ['L', 40],
      ['R', 40],
    ]);
    const [both] = rows('alternating');
    expect(both).toMatchObject({ full: 40, done: 40 });
    if (!both) return;
    // Gespeichert wird die Abweichung in einzelnen Wdh, wie bei „+ Wdh“.
    expect(adjustTo(both, 37)).toBe(-6);
    expect(rows('alternating', -6)).toMatchObject([{ full: 40, done: 37 }]);
    // Seite je Runde: 2 × links, 2 × rechts.
    expect(rows('perRound')).toMatchObject([{ full: 20, done: 20 }]);
  });
  it('Gespeicherte Anpassungen gelten weiter: 5 Wdh in einer Runde „Seite je Runde“, auf 0 korrigiert, zählen nicht (B-223)', () => {
    const m = mod({ kind: 'forTime', rounds: 1 }, [reps('press', 5, { sides: 'perRound' })]);
    const e = (adjust: number): HistoryEntry => ({
      ...done([m], [result({ rounds: 1 })]),
      review: { stars: 4, rpe: {}, extraReps: {}, adjust: { '0|press': adjust } },
    });
    expect(count.done(e(-5)).families).toEqual([]);
    expect(repsOf(e(-5))).toEqual({});
    const [row] = doneEntries(m, new Map([[press.id, press]]), workedIn(e(0), 0));
    if (!row) return;
    expect(row).toMatchObject({ full: 3, done: 3 });
    // Zurück auf dem Ausgangswert ist nichts angepasst; auf 0 bleibt nichts übrig.
    expect([adjustTo(row, 3), adjustTo(row, 0)]).toEqual([undefined, -5]);
    // Eine einzelne fehlende Wdh verschwindet in der gerundeten Zahl, der Satz gilt trotzdem als nicht geschafft (B-138).
    const both = mod({ kind: 'forTime', rounds: 1 }, [reps('press', 5, { sides: 'alternating' })]);
    const lib = new Map([[press.id, press]]);
    expect(brokenEntries(both, lib, { rounds: 1, adjust: () => -1 }, 1).map((x) => x.id)).toEqual(['press']);
    expect(brokenEntries(both, lib, { rounds: 1, adjust: () => 0 }, 1)).toEqual([]);
  });
});
