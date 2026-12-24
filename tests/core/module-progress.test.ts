import { describe, expect, it } from 'vitest';
import { nextTurn } from '../../src/core/timer/dose';
import { buildPlan, replay, type TimerEvent } from '../../src/core/timer/engine';
import type { Entry, Format, Module, Transition, Workout } from '../../src/core/timer/model';
import { moduleProgress } from '../../src/core/timer/progress';

// Balken je Modul (docs/spezifikation/timer.md, E-210).
const entry = (id: string): Entry => ({ id, name: id, measure: 'reps', dose: { mode: 'fixed', value: 10 } });
const mod = (id: string, format: Format, over: Partial<Module> = {}): Module => ({
  id,
  role: 'Hauptteil',
  title: '',
  format,
  transition: { kind: 'direct' },
  entries: [entry('a')],
  ...over,
});
const finisher = mod('ende', { kind: 'amrap', durationSec: 60 });

/** Modul und Stand des Balkens nach `sec` Sekunden, ohne Vorlauf. */
function at(modules: Module[], sec: number, events: TimerEvent[] = [], prepSec = 0) {
  const w: Workout = { id: 'w', name: 'w', modules };
  const plan = buildPlan(w, prepSec * 1000);
  const v = replay(w, plan, [{ type: 'start', at: 0 }, ...events], sec * 1000);
  return { module: v.segment?.moduleIndex, progress: moduleProgress(w, plan, v) };
}
const round = (sec: number): TimerEvent => ({ type: 'round', at: sec * 1000 });

describe('moduleProgress', () => {
  it('füllt sich nach der Zeit, wenn das Ende feststeht', () => {
    expect(at([mod('a', { kind: 'amrap', durationSec: 100 }), finisher], 25).progress).toBeCloseTo(0.25);
    expect(at([mod('e', { kind: 'everyX', intervalSec: 60, rounds: 4 }), finisher], 90).progress).toBeCloseTo(90 / 240);
    const tabata: Format = { kind: 'intervals', workSec: 20, restSec: 10, rounds: 8, skipLastRest: false };
    expect(at([mod('t', tabata), finisher], 25).progress).toBeCloseTo(25 / 240);
    expect(at([mod('t', { ...tabata, skipLastRest: true }), finisher], 115).progress).toBeCloseTo(0.5);
    expect(at([mod('p', { kind: 'rest', durationSec: 60 }, { entries: [] }), finisher], 30).progress).toBeCloseTo(0.5);
  });

  it('füllt sich bei For Time mit jeder fertigen Runde, auch mit Cap, und lässt sich zurücknehmen', () => {
    const fran = [mod('f', { kind: 'forTime', rounds: 3, capSec: 600 }, { schema: [21, 15, 9] }), finisher];
    expect(at(fran, 90).progress).toBe(0);
    expect(at(fran, 90, [round(60)]).progress).toBeCloseTo(1 / 3);
    expect(at(fran, 200, [round(60), round(120)]).progress).toBeCloseTo(2 / 3);
    expect(at(fran, 90, [round(60), { type: 'undo', at: 80_000, ref: 60_000 }]).progress).toBe(0);
    expect(at([mod('c', { kind: 'forTime', rounds: 1 }), finisher], 300).progress).toBe(0);
    // In der Pause zwischen den Runden ist die Runde davor schon fertig.
    expect(at([mod('r', { kind: 'forTime', rounds: 2, roundRestSec: 30 }), finisher], 70, [round(60)]).progress).toBe(0.5);
  });

  it('teilt beim AMRAP in der Restzeit, was vom Cap übrig ist', () => {
    const mods = [mod('f', { kind: 'forTime', rounds: 1, capSec: 600 }), mod('r', { kind: 'amrapUntilCap' }), finisher];
    expect(at(mods, 200, [round(200)])).toEqual({ module: 1, progress: 0 });
    expect(at(mods, 400, [round(200)]).progress).toBeCloseTo(0.5);
  });

  it('ist im Vorlauf und im Übergang für das kommende Modul leer', () => {
    const rest: Transition = { kind: 'rest', sec: 30 };
    const mods = [mod('a', { kind: 'amrap', durationSec: 60 }, { transition: rest }), finisher];
    expect(at(mods, 5, [], 10)).toEqual({ module: 0, progress: 0 });
    expect(at(mods, 70)).toEqual({ module: 1, progress: 0 });
    expect(at(mods, 120)).toEqual({ module: 1, progress: 0.5 });
  });
});

it('Intervalle: jede Übung zeigt ihren nächsten Einsatz, nach dem letzten diesen (E-210)', () => {
  const m = mod(
    'i',
    { kind: 'intervals', workSec: 20, restSec: 10, rounds: 5, skipLastRest: false },
    { entries: [entry('a'), entry('b')] },
  );
  // Runden: a b a b a
  expect([nextTurn(m, 1, 0), nextTurn(m, 1, 1)]).toEqual([1, 1]);
  expect([nextTurn(m, 2, 0), nextTurn(m, 2, 1)]).toEqual([2, 1]);
  expect([nextTurn(m, 5, 0), nextTurn(m, 5, 1)]).toEqual([3, 2]);
});
