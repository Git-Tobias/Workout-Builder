import { describe, expect, it } from 'vitest';
import { START_EXERCISES } from '../../src/core/library/start-exercises';
import { buildPlan, type ModuleResult, replay, type TimerEvent } from '../../src/core/timer/engine';
import type { Module } from '../../src/core/timer/model';
import { newWorkout } from '../../src/core/workout/edit';
import { lapsIn } from '../../src/core/workout/laps';
import { parseWorkoutText } from '../../src/core/workout/text';

// Rundenzeiten auswerten (E-289), Sätze aus docs/spezifikation/danach.md.
let n = 0;
const moduleOf = (...lines: string[]): Module => {
  const r = parseWorkoutText(lines.join('\n'), { exercises: START_EXERCISES, equipLabel: () => undefined, newId: () => `i${++n}` });
  expect([...r.unknown, ...r.unread]).toEqual([]);
  return r.modules[0] as Module;
};
/** Ergebnis mit diesen Rundenzeiten in Sekunden. */
const result = (sec: readonly number[], over: Partial<ModuleResult> = {}): ModuleResult => {
  let t = 0;
  const splitsMs = sec.map((s) => (t += s * 1000));
  return { moduleIndex: 0, startMs: 0, endMs: t, splitsMs, rounds: sec.length, capped: false, skipped: false, ...over };
};
const pacing = (m: Module, sec: readonly number[], rounds = sec.length, over: Partial<ModuleResult> = {}) =>
  lapsIn(m, result(sec, over), rounds)?.pacing;
const cindy = () => moduleOf('AMRAP 20', '- 5x Pull-up', '- 10x Push-up');

describe('Rundenzeiten', () => {
  it('nennt schnellste und langsamste Runde und vergleicht die zweite Hälfte mit der ersten', () => {
    expect(pacing(cindy(), [60, 58, 66, 70])).toMatchObject({ fastest: 1, slowest: 3, trend: 'slower', byMs: 9000 });
    // Bei ungerader Zahl bleibt die mittlere außen vor.
    expect(pacing(cindy(), [60, 60, 200, 50, 50])).toMatchObject({ trend: 'faster', byMs: -10_000 });
  });
  it('unter 5 % Unterschied ist es gleichmäßig', () => {
    expect(pacing(cindy(), [100, 100, 104, 104])?.trend).toBe('even');
    expect(pacing(cindy(), [100, 100, 106, 106])?.trend).toBe('slower');
  });
  it('sind alle Runden gleich lang, gibt es keine schnellste', () => {
    const p = pacing(cindy(), [60, 60.4, 60]);
    expect(p?.trend).toBe('even');
    expect(p).not.toHaveProperty('fastest');
  });
  it('eine Runde ist keine Liste, zwei haben noch kein „zum Ende“', () => {
    expect(lapsIn(cindy(), result([60]), 1)).toBeUndefined();
    expect(lapsIn(cindy(), result([60, 70]), 2)).toEqual({ laps: [{ ms: 60_000 }, { ms: 70_000 }] });
  });
  it('mit Schema zählt das Tempo im Verhältnis zur Stufe', () => {
    const fran = moduleOf('21-15-9 For Time', '- Thruster', '- Pull-up');
    const laps = lapsIn(fran, result([126, 90, 63]), 3);
    expect(laps?.laps.map((l) => l.step)).toEqual([21, 15, 9]);
    expect(laps?.pacing).toMatchObject({ trend: 'slower' });
    expect(laps?.pacing?.byShare).toBeCloseTo(1 / 6);
    expect(laps?.pacing).not.toHaveProperty('fastest');
    expect(pacing(fran, [126, 90, 54])?.trend).toBe('even');
  });
  it('mit Faktor zählt die gerundete Menge, die man wirklich macht (B-266)', () => {
    const fran = moduleOf('21-15-9 For Time', '- Thruster', '- Pull-up');
    const withFactors = (m: Module, ...factors: number[]) =>
      ({ ...m, entries: m.entries.map((e, i) => ({ ...e, dose: { mode: 'schema', factor: factors[i] ?? 1 } })) }) as Module;
    // Mit × 0,5 sind es 11, 8 und 5 Wdh: 10 s je Wdh sind gleichmäßig.
    expect(pacing(withFactors(fran, 0.5, 0.5), [110, 80, 50])?.trend).toBe('even');
    // 21 und 11, 15 und 8, 9 und 5: fast dasselbe Verhältnis, also vergleichbar.
    expect(pacing(withFactors(fran, 1, 0.5), [320, 230, 140])?.trend).toBe('even');
    // 3, 2, 1 neben 2, 1, 1: Welche Übung wie viel ausmacht, weiß die App nicht.
    expect(pacing(withFactors(moduleOf('3-2-1 For Time', '- Thruster', '- Pull-up'), 1, 0.5), [50, 30, 20])).toBeUndefined();
  });
  it('verschiedene Aufgaben je Runde werden nicht verglichen', () => {
    // Fester Lauf neben den Stufen, „Max“, Gewicht je Runde, Einschub, Zeiten aus der Uhr.
    expect(pacing(moduleOf('21-15-9 For Time', '- Thruster', '- 400 m Run'), [200, 180, 150])).toBeUndefined();
    expect(pacing(moduleOf('3 Runden For Time', '- Max Pull-up', '- 200 m Run'), [90, 100, 110])).toBeUndefined();
    const ramp = moduleOf('3 Runden For Time', '- 5x Front Squat');
    const [first] = ramp.entries;
    if (!first) throw new Error('Übung fehlt');
    const heavier = { ...ramp, entries: [{ ...first, ramp: { by: 10, steps: [{ load: { kg: 60 } }, { load: { kg: 70 } }] } }] } as Module;
    expect(pacing(heavier, [40, 50, 60])).toBeUndefined();
    const insert = moduleOf('AMRAP 20', '- 5x Pull-up', '- 10x Burpee alle 4 min');
    expect(pacing(insert, [60, 60, 90], 3, { inserts: 1 })).toBeUndefined();
    expect(pacing(insert, [60, 60, 90], 3, { inserts: 0 })?.trend).toBe('slower');
    expect(pacing(moduleOf('3 Runden For Time', '- 30 s Plank'), [33, 33, 33])).toBeUndefined();
  });
  it('nicht sauber getippt: die Zeiten bleiben, ein Urteil gibt es nicht', () => {
    // Vergessen und gleich zweimal getippt.
    expect(lapsIn(cindy(), result([60, 125, 2, 62]), 4)).toEqual({ laps: [60, 125, 2, 62].map((s) => ({ ms: s * 1000 })) });
    // Die Zahl der Runden ist in „Danach“ korrigiert.
    expect(pacing(cindy(), [60, 60, 120, 62], 5)).toBeUndefined();
  });
  it('der Timer merkt sich auch im AMRAP, wann jede Runde fertig war; Zurückgenommenes zählt nicht', () => {
    const w = { ...newWorkout('w', 'm', 0), name: 'Test', modules: [cindy()] };
    const tap = (s: number): TimerEvent => ({ type: 'round', at: s * 1000 });
    const events: TimerEvent[] = [{ type: 'start', at: 0 }, tap(60), tap(65), { type: 'undo', at: 66_000, ref: 65_000 }, tap(130)];
    const view = replay(w, buildPlan(w, 0), events, 1_300_000);
    expect(view.results[0]).toMatchObject({ rounds: 2, splitsMs: [60_000, 130_000] });
  });
});
