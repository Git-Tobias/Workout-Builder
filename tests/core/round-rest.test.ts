import { describe, expect, it } from 'vitest';
import { cuesBetween } from '../../src/core/timer/cues';
import { roundRest } from '../../src/core/timer/dose';
import { buildPlan, lapsOf, replay, type TimerEvent } from '../../src/core/timer/engine';
import type { Format, Module, Workout } from '../../src/core/timer/model';
import { moduleSec } from '../../src/core/workout/balance';
import { parseHistoryEntry, recordOf } from '../../src/core/workout/history';
import { parseWorkout } from '../../src/core/workout/schema';
import { parseWorkoutText, workoutToText } from '../../src/core/workout/text';

// Pause zwischen den Runden bei For Time (E-186).
const S = 1000;
const forTime = (over: Partial<Extract<Format, { kind: 'forTime' }>> = {}, module: Partial<Module> = {}): Workout => ({
  id: 'w',
  name: 'Test',
  modules: [
    {
      id: 'm',
      role: 'Hauptteil',
      title: '',
      format: { kind: 'forTime', rounds: 3, roundRestSec: 60, ...over },
      transition: { kind: 'direct' },
      entries: [{ id: 'e', name: 'Push-up', measure: 'reps', dose: { mode: 'fixed', value: 10 } }],
      ...module,
    },
  ],
});
const first = (w: Workout) => w.modules[0] as Module;
const start: TimerEvent = { type: 'start', at: 0 };
const round = (sec: number): TimerEvent => ({ type: 'round', at: sec * S });
const next = (sec: number): TimerEvent => ({ type: 'next', at: sec * S });
const run = (w: Workout, events: TimerEvent[], sec: number) => replay(w, buildPlan(w, 0), events, sec * S);

describe('Pause zwischen den Runden: Ablauf', () => {
  it('steht zwischen den Runden, nicht nach der letzten; auch mit Schema', () => {
    const kinds = (w: Workout) => buildPlan(w, 0).map((s) => s.kind);
    expect(kinds(forTime())).toEqual(['work', 'rest', 'work', 'rest', 'work']);
    expect(kinds(forTime({ rounds: 1 }, { schema: [21, 15] }))).toEqual(['work', 'rest', 'work']);
    expect(kinds(forTime({ rounds: 1 }))).toEqual(['work']);
    expect(roundRest(first(forTime({ rounds: 1 })))).toBe(0);
  });

  it('zählt herunter und startet die nächste Runde von selbst; Rundenzeiten ohne Pause', () => {
    const w = forTime();
    const events = [start, round(100)];
    const resting = run(w, events, 130);
    expect(resting).toMatchObject({ segment: { kind: 'rest', round: 1 }, phase: 'rest', countsDown: true, clockMs: 30 * S });
    expect(run(w, events, 161)).toMatchObject({ segment: { kind: 'work', round: 2 }, countsDown: false, clockMs: 161 * S });
    expect(cuesBetween(run(w, events, 156.5), run(w, events, 157.5))).toContain('tick');

    const done = run(w, [...events, round(250), next(260), round(330)], 331);
    expect(done.status).toBe('done');
    const r = done.results[0];
    if (!r) throw new Error('Ergebnis fehlt');
    expect(r).toMatchObject({ endMs: 330 * S, splitsMs: [100 * S, 250 * S, 330 * S], roundStartsMs: [0, 160 * S, 260 * S] });
    expect(lapsOf(r)).toEqual([100 * S, 90 * S, 70 * S]);
    // Der Verlauf behält die Rundenzeiten.
    expect(parseHistoryEntry(recordOf(w, done, 'h', 1, '2026-12-22'))).toMatchObject({ ok: true });
  });

  it('ohne Pause bleibt das Ergebnis wie bisher', () => {
    const { roundRestSec: _, ...format } = first(forTime()).format as Extract<Format, { kind: 'forTime' }>;
    const done = run(forTime({}, { format }), [start, round(10), round(30), round(60)], 61);
    expect(done.results[0]).not.toHaveProperty('roundStartsMs');
    expect(done.results.map(lapsOf)).toEqual([[10 * S, 20 * S, 30 * S]]);
  });

  it('das Cap läuft weiter und beendet das Modul auch in der Pause', () => {
    const w = forTime({ capSec: 120 });
    const events = [start, round(100)];
    // Die Uhr zählt bis zum Cap, nicht bis zum Ende der Pause.
    expect(run(w, events, 110).clockMs).toBe(10 * S);
    expect(run(w, events, 121)).toMatchObject({ status: 'done', results: [{ capped: true, endMs: 120 * S, splitsMs: [100 * S] }] });
  });

  it('ein Doppeltipp in einem älteren Protokoll überspringt die Pause auch nach dem Update nicht (P-11)', () => {
    expect(run(forTime(), [start, round(100), next(100.4)], 101).segment).toMatchObject({ kind: 'rest', round: 1 });
  });

  it('„Weiter“ beendet die Pause früher', () => {
    expect(run(forTime(), [start, round(100), next(102)], 103).segment).toMatchObject({ kind: 'work', round: 2 });
  });

  it('Pausen sind im Timer ohne Übungen keine Sprungziele', () => {
    const w = forTime({}, { entries: [] });
    expect(run(w, [start, { type: 'jump', at: 5 * S, index: 3 }], 6).segment).toMatchObject({ kind: 'work', round: 1 });
  });
});

describe('Pause zwischen den Runden: Bilanz, Speicher, Text', () => {
  const read = (text: string) => first({ id: 'w', name: '', modules: parseWorkoutText(text, opts).modules }).format;
  let n = 0;
  const opts = { exercises: [], equipLabel: () => undefined, newId: () => `id${++n}` };

  it('zählt zur Dauer, gedeckelt vom Cap, und lässt sich speichern', () => {
    const lib = new Map();
    const without = moduleSec(first(forTime({ roundRestSec: 0 })), lib) ?? 0;
    expect(moduleSec(first(forTime()), lib)).toBeCloseTo(without + 120);
    expect(moduleSec(first(forTime({ capSec: 60 })), lib)).toBe(60);
    expect(parseWorkout(forTime())).toMatchObject({ ok: true, value: forTime() });
  });

  it('liest übliche Schreibweisen', () => {
    expect(read('5 Runden For Time, Pause 3\n- 10 Push-up')).toEqual({ kind: 'forTime', rounds: 5, roundRestSec: 180 });
    expect(read('3 rounds for time, rest 90 s between rounds, Cap 20\n- 10 Push-up')).toEqual({
      kind: 'forTime',
      rounds: 3,
      roundRestSec: 90,
      capSec: 1200,
    });
    expect(read('For Time 21-15-9, Rundenpause 1:30\n- Push-up')).toEqual({ kind: 'forTime', rounds: 3, roundRestSec: 90 });
    // Eine eigene Zeile bleibt ein Pausen-Modul.
    expect(read('Pause 2')).toEqual({ kind: 'rest', durationSec: 120 });
  });

  it('hin und zurück ändert nichts', () => {
    for (const w of [forTime({ roundRestSec: 90, capSec: 900 }), forTime({}, { schema: [21, 15, 9] })]) {
      const text = workoutToText(w);
      expect(text).toContain(', Pause 1');
      expect(read(text)).toEqual(first(w).format);
    }
    expect(workoutToText(forTime({ rounds: 1 }))).not.toContain('Pause');
  });
});
