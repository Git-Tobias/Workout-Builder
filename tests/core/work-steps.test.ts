import { describe, expect, it } from 'vitest';
import type { Exercise } from '../../src/core/library/exercise';
import { START_EXERCISES } from '../../src/core/library/start-exercises';
import { roundCount, splitSides, workSteps } from '../../src/core/timer/dose';
import { buildPlan } from '../../src/core/timer/engine';
import type { Format, Module } from '../../src/core/timer/model';
import { doneEntries, guessPerSet, moduleSec } from '../../src/core/workout/balance';
import { canStepWork, newWorkout, withWorkStep, workLimits } from '../../src/core/workout/edit';
import { parseWorkoutText, workoutToText } from '../../src/core/workout/text';
import { boardDose, editorTitle, entryDoseLabel, formatLabel, shortTitle } from '../../src/i18n/de';

// Arbeit je Runde bei Intervallen (E-265), Sätze aus docs/spezifikation/bibliothek.md.
const lib = new Map<string, Exercise>(START_EXERCISES.map((e) => [e.id, e]));
let n = 0;
const read = (...lines: string[]) =>
  parseWorkoutText(lines.join('\n'), { exercises: START_EXERCISES, equipLabel: () => undefined, newId: () => `i${++n}` });
const moduleOf = (...lines: string[]): Module => {
  const r = read(...lines);
  expect([...r.unknown, ...r.unread]).toEqual([]);
  return r.modules[0] as Module;
};
type Intervals = Extract<Format, { kind: 'intervals' }>;
const ROWS = ['- Max Burpee', '- Max KB Swing', '- Max Row'];
const three = (head = 'Intervalle 60-45-30, Pause 15') => moduleOf(head, ...ROWS);
const wo = (m: Module) => ({ ...newWorkout('w', 'm', 0), name: 'Test', modules: [m] });
const secs = (m: Module, kind: 'work' | 'rest') =>
  buildPlan(splitSides(wo(m)), 0).flatMap((s) => (s.kind === kind ? [(s.durationMs ?? 0) / 1000] : []));

describe('Zeiten', () => {
  it('ein Modul 60-45-30 mit 3 Übungen läuft wie drei Module', () => {
    const m = three();
    expect(roundCount(m)).toBe(9);
    expect(secs(m, 'work')).toEqual([60, 60, 60, 45, 45, 45, 30, 30, 30]);
    // Neun Intervalle, die letzte Pause fehlt: 9 min weniger 15 s.
    expect(secs(m, 'rest')).toEqual(Array(8).fill(15));
    expect(moduleSec(m, lib)).toBe(9 * 60 - 15);
    const parts = ['3 x 60/15', '3 x 45/15', '3 x 30/15'].map((h) => moduleSec(three(h), lib) ?? 0);
    expect(moduleSec(m, lib)).toBe(parts.reduce((a, b) => a + b, 0) + 2 * 15);
  });
  it('kommt eine Übung dazu, hat jede Stufe eine Runde mehr', () => {
    const m = moduleOf('Intervalle 60-45-30, Pause 15', ...ROWS, '- Max Push-up');
    expect(roundCount(m)).toBe(12);
    expect(secs(m, 'work').slice(3, 5)).toEqual([60, 45]);
  });
  it('„nacheinander“ zählt je Seite einmal, beide in derselben Stufe', () => {
    const m = moduleOf('Intervalle 40-30, Pause 10', '- Max Single Arm KB Row je Seite', '- Max Burpee');
    expect(secs(m, 'work')).toEqual([40, 40, 40, 30, 30, 30]);
  });
  it('Max wird je Stufe aus Tempo × Zeit geschätzt, eine eigene Schätzung gilt für die erste', () => {
    const done = (m: Module, guess?: number) =>
      doneEntries(m, lib, { rounds: roundCount(m) ?? 0, ...(guess ? { guess: () => guess } : {}) })[0]?.done ?? 0;
    const one = done(three('3 x 60/15'));
    // Angezeigt wird die gerundete Zahl.
    expect(Math.abs(done(three()) - (one * (60 + 45 + 30)) / 60)).toBeLessThanOrEqual(0.5);
    const m = three();
    expect(guessPerSet(m.entries[0] as Module['entries'][0], m, lib)).toBeCloseTo(one, 0);
    expect(done(m, 20)).toBe(20 + 15 + 10);
  });
  it('Zeit-Übungen dauern so lange wie die Arbeit ihrer Stufe', () => {
    const m = moduleOf('Intervalle 60-45-30, Pause 15', '- 60 s Plank', '- Max Burpee');
    const e = m.entries[0] as Module['entries'][0];
    expect(doneEntries(m, lib, { rounds: 6 })[0]?.done).toBe(135);
    expect(entryDoseLabel(e, m)).toBe('60-45-30 s');
    expect(boardDose(e, m)).toBe('60-45-30 s');
  });
});

describe('Blatt Modul', () => {
  const f = (over: Partial<Intervals> = {}): Intervals => ({
    kind: 'intervals',
    workSec: 60,
    restSec: 15,
    rounds: 9,
    skipLastRest: true,
    ...over,
  });
  const at = (x: Intervals, rows = ROWS): Module => ({ ...moduleOf('Tabata', ...rows), format: x });
  it('kürzer: 15 s vorbelegt, die Runden bleiben, und zurück ist es wie vorher', () => {
    const down = withWorkStep(at(f()), f(), -1) as Intervals;
    expect(down).toEqual(f({ rounds: 3, stepSec: -15 }));
    expect(withWorkStep(at(down), down, 0)).toEqual(f());
    expect(withWorkStep(at(down), down, 1)).toEqual(f({ rounds: 3, stepSec: 15 }));
  });
  it('bei kurzer Arbeit kleinere Schritte und so viele Stufen, wie gehen', () => {
    const tabata = f({ workSec: 20, restSec: 10, rounds: 8 });
    expect(workSteps(withWorkStep(at(tabata, ROWS.slice(0, 1)), tabata, -1) as Intervals)).toEqual([20, 15, 10, 5]);
    expect(workSteps(withWorkStep(at(tabata), tabata, -1) as Intervals)).toEqual([20, 15, 10]);
    expect(canStepWork(f({ workSec: 5 }), -1)).toBe(false);
    expect(canStepWork(f({ workSec: 3600 }), 1)).toBe(false);
  });
  it('die Zähler lassen keine Arbeit unter 5 s oder über 3600 s zu', () => {
    expect(workLimits(f({ rounds: 3 }), -15)).toEqual({ minWork: 35, maxWork: 3600, maxStep: 27, maxStages: 4 });
    expect(workLimits(f({ rounds: 3 }), 15)).toEqual({ minWork: 5, maxWork: 3570, maxStep: 1770, maxStages: 50 });
  });
});

describe('Anzeige', () => {
  it('nennt die Zeiten und die Pause', () => {
    const m = three();
    expect(formatLabel(m.format)).toBe('60-45-30, Pause\u00a015');
    expect(editorTitle(m)).toBe('Intervalle 60-45-30, Pause\u00a015');
    expect(formatLabel(three('Intervalle 60-45-30').format)).toBe('60-45-30');
    expect(formatLabel(three('Intervalle 60-55-50-45-40-35-30, Pause 15').format)).toBe('60-55-50 … 30, Pause\u00a015');
  });
  it('20-15-10 mit 10 s Pause ist kein Tabata', () => {
    const { format } = three('Intervalle 20-15-10, Pause 10');
    expect(shortTitle(format)).toBe('Intervalle');
    expect(editorTitle(three('Intervalle 20-15-10, Pause 10'))).toBe('Intervalle 20-15-10, Pause\u00a010');
  });
});

describe('Als Text', () => {
  it.each([
    'Intervalle 60-45-30, Pause 15',
    'Intervals 60-45-30, rest 15',
    'Intervals: 60-45-30 sec, 15 sec rest',
    'Intervalle 60 s-45 s-30 s, Pause 15 s',
    'Intervalle 60-45-30 mit 15 s Pause',
    'Intervalle 60-45-30/15',
    'Intervalle 60 - 45 - 30, Pause 15',
    'Intervalle 60 s – 45 s – 30 s, Pause 15 s',
    '60-45-30 s on, 15 s off',
    '60-45-30 s, 15 s Pause',
    'Hauptteil: Intervalle 60-45-30, Pause 15',
  ])('liest „%s“', (head) => {
    expect(three(head).format).toEqual({ kind: 'intervals', workSec: 60, restSec: 15, rounds: 3, stepSec: -15, skipLastRest: true });
  });
  it('liest Minuten und „1:30“, zwei Stufen und länger werdende', () => {
    const steps = (head: string) => workSteps(three(head).format as Intervals);
    expect(steps('Intervalle 3-2-1 min, Pause 1 min')).toEqual([180, 120, 60]);
    expect((three('Intervalle 3-2-1 min, Pause 1 min').format as Intervals).restSec).toBe(60);
    expect(steps('Intervalle 1:30-1:00-0:30, Pause 0:15')).toEqual([90, 60, 30]);
    expect(steps('Intervalle 30-45, Pause 15')).toEqual([30, 45]);
  });
  it('schreibt und liest dasselbe', () => {
    for (const head of ['Intervalle 60-45-30, Pause 15', 'Intervalle 30-40, Pause 0', 'Intervalle 60-55-50-45-40-35-30, Pause 10']) {
      const m = three(head);
      const text = workoutToText(wo(m));
      expect(text).toContain(head);
      expect(moduleOf(text).format).toEqual(m.format);
    }
  });
  it('meldet ungleiche Schritte und nimmt die erste Zeit', () => {
    for (const head of ['Intervalle 60-45-20, Pause 15', 'Intervalle 60-60-60, Pause 15', 'Intervalle 10-6-2, Pause 15']) {
      const r = read(head, ...ROWS);
      expect(r.unread).toEqual([{ line: 1, text: head }]);
      expect(r.modules).toHaveLength(1);
      expect(r.modules[0]?.format).toMatchObject({ kind: 'intervals', rounds: 3, restSec: 15 });
      expect(r.modules[0]?.format).not.toHaveProperty('stepSec');
    }
  });
  it('lässt Schemas und Haltezeiten in Ruhe', () => {
    expect(moduleOf('60-45-30', '- Plank').format.kind).toBe('forTime');
    expect(moduleOf('60-45-30 s Plank').format.kind).toBe('forTime');
    expect(moduleOf('Intervalle 5 x 40/20', '- Max Burpee').format).toMatchObject({ workSec: 40, restSec: 20, rounds: 5 });
  });
});
