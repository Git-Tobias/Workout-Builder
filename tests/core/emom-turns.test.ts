import { describe, expect, it } from 'vitest';
import { START_EXERCISES } from '../../src/core/library/start-exercises';
import { cuesBetween } from '../../src/core/timer/cues';
import { splitSides } from '../../src/core/timer/dose';
import { buildPlan, replay, type TimerEvent, type TimerView } from '../../src/core/timer/engine';
import type { Entry, Module, Workout } from '../../src/core/timer/model';
import { amounts, estimatedRounds, moduleSec } from '../../src/core/workout/balance';
import { sideTurns } from '../../src/core/workout/edit';
import { workoutToText } from '../../src/core/workout/text';

// EMOM im Wechsel (E-255): in jedem Fenster eine Übung, reihum; ohne den Schalter die ganze Runde (E-039).
const S = 1000;
const entry = (exerciseId: string, value: number, over: Partial<Entry> = {}): Entry => ({
  id: exerciseId,
  exerciseId,
  name: START_EXERCISES.find((e) => e.id === exerciseId)?.name ?? exerciseId,
  measure: 'reps',
  dose: { mode: 'fixed', value },
  ...over,
});
const emom = (rounds: number, entries: readonly Entry[], over: Partial<Module> = {}): Module => ({
  id: 'm',
  role: 'Hauptteil',
  title: '',
  format: { kind: 'everyX', intervalSec: 60, rounds, turns: true },
  entries,
  transition: { kind: 'direct' },
  ...over,
});
const work = (m: Module): Workout => splitSides({ id: 'w', name: 'W', modules: [m] });
/** Stand nach `sec` Sekunden, mit den Ereignissen bis dahin. */
const viewAt = (m: Module, sec: number, events: readonly TimerEvent[] = []): TimerView => {
  const w = work(m);
  const all: TimerEvent[] = [{ type: 'start', at: 0 }, ...events.filter((e) => e.at <= sec * S)];
  return replay(w, buildPlan(w, 0), all, sec * S);
};
const lib = new Map(START_EXERCISES.map((e) => [e.id, e]));
const swing = entry('kb-swing', 12);
const pull = entry('pull-up', 8);
const row = entry('row', 12, { measure: 'calories' });

describe('Timer: EMOM im Wechsel (E-255)', () => {
  const two = emom(4, [swing, pull]);
  it('ungerade Fenster die erste, gerade die zweite Übung', () => {
    expect([10, 70, 130, 190].map((t) => viewAt(two, t).focusIndex)).toEqual([0, 1, 0, 1]);
  });
  it('„Runde fertig“ macht den Rest des Fensters zur Pause, dann kommt die nächste Übung', () => {
    const tap: TimerEvent[] = [{ type: 'round', at: 30 * S }];
    expect(viewAt(two, 40, tap)).toMatchObject({ phase: 'rest', segment: { round: 1 } });
    expect(viewAt(two, 61, tap)).toMatchObject({ phase: 'work', focusIndex: 1, segment: { round: 2 } });
    expect(viewAt(two, 240, tap).results[0]?.windowsDone).toBe(4);
  });
  it('Antippen ändert nichts, der Timer gibt die Übung vor', () => {
    expect(viewAt(two, 20, [{ type: 'focus', at: 10 * S, index: 1 }]).focusIndex).toBe(0);
    expect(viewAt(two, 20, [{ type: 'focus', at: 10 * S }]).focusIndex).toBe(0);
  });
  it('nur Haltezeiten laufen von selbst, je Fenster eine; danach ist Pause', () => {
    const holds = emom(4, [entry('plank', 40, { measure: 'seconds' }), entry('hollow-hold', 30, { measure: 'seconds' })]);
    expect(viewAt(holds, 10)).toMatchObject({ focusIndex: 0, phase: 'work', hold: { durationMs: 40 * S } });
    expect(viewAt(holds, 45)).toMatchObject({ phase: 'rest' });
    expect(viewAt(holds, 70)).toMatchObject({ focusIndex: 1, phase: 'work', hold: { durationMs: 30 * S, elapsedMs: 10 * S } });
  });
  it('eine Haltezeit neben Wdh startet mit ihrem Fenster und beendet es', () => {
    const mixed = emom(4, [swing, entry('plank', 30, { measure: 'seconds' })]);
    expect(viewAt(mixed, 65)).toMatchObject({ focusIndex: 1, phase: 'work', hold: { source: 'entry', elapsedMs: 5 * S } });
    expect(viewAt(mixed, 95)).toMatchObject({ phase: 'rest', segment: { round: 2 } });
    // Das Ende der Haltezeit klingt, die nächste Übung beginnt erst mit ihrem Fenster.
    expect(cuesBetween(viewAt(mixed, 89.9), viewAt(mixed, 90.1))).toEqual(['holdEnd']);
  });
  it('„nacheinander“ sind zwei Zeilen, also zwei Fenster (E-128)', () => {
    const sided = emom(6, [entry('kb-press', 10, { sides: 'sequential' }), pull]);
    expect([10, 70, 130, 190].map((t) => viewAt(sided, t).focusIndex)).toEqual([0, 1, 2, 0]);
  });
  it('ohne Schalter bleibt es bei allen Übungen je Fenster (E-039)', () => {
    const all = emom(4, [swing, pull], { format: { kind: 'everyX', intervalSec: 60, rounds: 4 } });
    expect(viewAt(all, 70).focusIndex).toBe(0);
    expect(viewAt(all, 80, [{ type: 'focus', at: 75 * S }]).focusIndex).toBe(1);
  });
});

describe('Bilanz: EMOM im Wechsel (E-255)', () => {
  const reps = (m: Module) => Object.fromEntries([...amounts(work(m), lib)].map(([p, a]) => [p, a.reps]));
  it('jede Übung zählt nur ihre Fenster, die Dauer bleibt', () => {
    const m = emom(16, [swing, pull]);
    expect(reps(m)).toEqual({ hinge: 96, pullV: 64 });
    expect(moduleSec(m, lib)).toBe(960);
    expect(estimatedRounds(work(m), 0, lib)).toBe(16);
    // Fünf Fenster: dreimal die erste, zweimal die zweite.
    expect(reps(emom(5, [swing, pull]))).toEqual({ hinge: 36, pullV: 16 });
  });
  it('ein Schema zählt je Übung: beim dritten Einsatz die dritte Stufe', () => {
    const step = { dose: { mode: 'schema', factor: 1 } } as const;
    const m = emom(6, [entry('kb-swing', 0, step), entry('pull-up', 0, step)], { schema: [10, 8, 6] });
    expect(reps(m)).toEqual({ hinge: 24, pullV: 24 });
  });
  it('„Seite je Runde“ wechselt mit jedem Einsatz der Übung', () => {
    const press = entry('kb-press', 5, { sides: 'perRound' });
    expect(sideTurns(press, emom(8, [press, pull]))).toBe(4);
    expect(viewAt(emom(8, [press, pull]), 130)).toMatchObject({ focusIndex: 0, segment: { round: 3 } });
  });
});

it('Workout als Text nennt den Wechsel (E-255)', () => {
  expect(workoutToText({ id: 'w', name: '', modules: [emom(12, [swing, row])] })).toBe(
    ['Hauptteil: EMOM x 12 im Wechsel', '- 12x KB Swing', '- 12 cal Row'].join('\n'),
  );
});
