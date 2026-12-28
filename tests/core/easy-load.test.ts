import { describe, expect, it } from 'vitest';
import { easyRpeGuess, expectedLoad, loadOf } from '../../src/core/calendar/volume';
import { START_EXERCISES } from '../../src/core/library/start-exercises';
import type { ModuleResult } from '../../src/core/timer/engine';
import type { Workout } from '../../src/core/timer/model';
import { easySecs, workoutSec } from '../../src/core/workout/balance';
import { easyParts, grossOf, type HistoryEntry, parseHistoryEntry } from '../../src/core/workout/history';
import { loggedResults, loggedWorkout, withLogged, withShares } from '../../src/core/workout/logged';
import { draftOf, type Review, reviewOf } from '../../src/core/workout/review';
import { parseWorkoutText } from '../../src/core/workout/text';

// Belastung mit eigener RPE für Warm-up und Cool-down (E-280), Sätze aus docs/spezifikation/kalender.md „Umfang und Belastung“.
const lib = new Map(START_EXERCISES.map((e) => [e.id, e]));
let ids = 0;
const wod = (id: string, ...lines: string[]): Workout => {
  const r = parseWorkoutText(lines.join('\n'), { exercises: START_EXERCISES, equipLabel: () => undefined, newId: () => `n${ids++}` });
  expect([...r.unknown, ...r.unread]).toEqual([]);
  return { id, name: 'Test', modules: r.modules };
};
const MIN = 60_000;
const warm = wod('w', 'Warm-up: AMRAP 15', '- 10x Air Squat', '', 'Hauptteil: AMRAP 10', '- 10x Push-up');
const full = wod(
  'f',
  ...['Warm-up: AMRAP 10', '- 10x Air Squat', '', 'Hauptteil: AMRAP 20', '- 10x Push-up', ''],
  ...['Cool-down: AMRAP 5', '- 10x Air Squat'],
);

const result = (moduleIndex: number, from: number, to: number, more: Partial<ModuleResult> = {}): ModuleResult => ({
  moduleIndex,
  startMs: from * MIN,
  endMs: to * MIN,
  splitsMs: [],
  rounds: 1,
  capped: false,
  skipped: false,
  ...more,
});
let n = 0;
const done = (
  workout: Workout,
  minutes: number,
  results: readonly ModuleResult[],
  review?: Partial<Review>,
  endedAt = ++n,
): HistoryEntry => ({
  id: `h${n}`,
  workoutId: workout.id,
  date: '2026-12-28',
  endedAt,
  grossMs: minutes * MIN,
  results,
  workout,
  ...(review ? { review: { stars: 4, rpe: {}, extraReps: {}, ...review } } : {}),
  v: 1,
});
const timed = [result(0, 0, 15), result(1, 15, 25)];

describe('Gemacht', () => {
  it('15 Minuten Warm-up mit RPE 5 und 10 Minuten Hauptteil mit RPE 9 sind 165', () => {
    const e = done(warm, 25, timed, { sessionRpe: 9, easyRpe: { 0: 5 } });
    expect(loadOf(e)).toBe(165);
    expect(grossOf(e)).toBe(25 * MIN);
  });
  it('ohne eigene RPE zählt dort die Gesamt-RPE, wie bei älteren Einträgen', () => {
    expect(loadOf(done(warm, 25, timed, { sessionRpe: 9 }))).toBe(225);
  });
  it('ohne Gesamt-RPE bleibt die Belastung unbekannt', () => {
    expect(loadOf(done(warm, 25, timed, { easyRpe: { 0: 5 } }))).toBeUndefined();
  });
  it('Übergänge zählen zum Rest; Warm-up und Cool-down jedes für sich', () => {
    // 10 Warm-up, 2 Übergang, 20 Hauptteil, 3 Übergang, 5 Cool-down.
    const results = [result(0, 0, 10), result(1, 12, 32), result(2, 35, 40)];
    expect(loadOf(done(full, 40, results, { sessionRpe: 8, easyRpe: { 0: 5, 2: 2 } }))).toBe(50 + 25 * 8 + 10);
    expect(loadOf(done(full, 40, results, { sessionRpe: 8, easyRpe: { 2: 2 } }))).toBe(35 * 8 + 10);
  });
  it('eine RPE gibt es nur für das, was dran war', () => {
    const e = done(full, 10, [result(0, 0, 10, { skipped: true })], { sessionRpe: 6, easyRpe: { 0: 4, 2: 2 } });
    expect(easyParts(e).map((p) => p.index)).toEqual([0]);
    expect(loadOf(e)).toBe(40);
  });
  it('eine eingetragene Zeit des Warm-ups gilt auch hier (E-257)', () => {
    const w = wod('t', 'Warm-up: 2 Runden For Time', '- 10x Air Squat', '', 'Hauptteil: AMRAP 10', '- 10x Push-up');
    const e = done(w, 25, timed, { sessionRpe: 9, easyRpe: { 0: 5 }, times: { 0: 5 * MIN } });
    expect(grossOf(e)).toBe(15 * MIN);
    expect(loadOf(e)).toBe(5 * 5 + 10 * 9);
  });
});

describe('Nachgetragen', () => {
  const log = (review: Partial<Review>) =>
    loggedWorkout(
      { id: 'l', date: '2026-12-28', endedAt: 1, minutes: 50, review: { rpe: {}, extraReps: {}, ...review } },
      warm,
      loggedResults(warm, lib),
      undefined,
    );
  it('teilt die Minuten auf wie die geschätzte Dauer: 15 von 25 sind 30 von 50', () => {
    const e = log({ sessionRpe: 9, easyRpe: { 0: 5 } });
    expect(loadOf(e)).toBe(30 * 5 + 20 * 9);
    expect(loadOf(withLogged(e, { name: '', patterns: [], minutes: 25 }))).toBe(165);
    expect(parseHistoryEntry(e)).toMatchObject({ ok: true });
  });
  it('ein Eintrag ohne Anteil bekommt ihn beim Bearbeiten, ein vorhandener bleibt (B-256)', () => {
    const now = loggedResults(warm, lib);
    const old = now.map(({ share: _, ...r }) => r);
    expect(withShares(warm, old, lib)).toEqual(now);
    const kept = now.map((r) => (r.share === undefined ? r : { ...r, share: 0.2 }));
    expect(withShares(warm, kept, lib)).toEqual(kept);
  });
  it('nur Warm-up und Cool-down tragen einen Anteil', () => {
    expect(loggedResults(full, lib).map((r) => r.share)).toEqual([10 / 35, undefined, 5 / 35]);
  });
});

describe('Eingabe', () => {
  it('bleibt beim Speichern und Bearbeiten erhalten, ohne Angabe steht nichts da', () => {
    const review = reviewOf({ ...draftOf(), stars: 4, sessionRpe: 9, easyRpe: { 0: 5 } }, undefined, {});
    expect(review).toEqual({ stars: 4, sessionRpe: 9, easyRpe: { 0: 5 }, rpe: {}, extraReps: {} });
    expect(draftOf(review).easyRpe).toEqual({ 0: 5 });
    expect(reviewOf({ ...draftOf(), stars: 4 }, undefined, {})).not.toHaveProperty('easyRpe');
  });
});

describe('Geschätzt', () => {
  const load = (w: Workout, history: readonly HistoryEntry[], session: number | undefined = 9) => {
    const guess = easyRpeGuess(history);
    return expectedLoad(w, {
      seconds: (x) => workoutSec(x, lib),
      rpe: () => session,
      easy: (x) => easySecs(x, lib).map(({ module, sec }) => ({ ms: sec * 1000, rpe: guess(x, module) })),
    });
  };
  const rated = (w: Workout, easyRpe: Record<string, number>, endedAt?: number) =>
    done(w, 35, [result(0, 0, 10), result(1, 10, 30), result(2, 30, 35)], { sessionRpe: 9, easyRpe }, endedAt);

  it('mit der RPE vom letzten Mal dieses Moduls', () => {
    expect(load(full, [rated(full, { 0: 6, 2: 2 }, 900), rated(full, { 0: 3 }, 800)])).toBe(60 + 180 + 10);
  });
  it('sonst mit dem Schnitt derselben Rolle, höchstens der letzten zehn', () => {
    expect(load(warm, [rated(full, { 0: 4, 2: 2 }), rated(full, { 0: 6 })])).toBe(15 * 5 + 90);
    const ten = Array.from({ length: 10 }, (_, i) => rated(full, { 0: 6 }, 500 + i));
    expect(load(warm, [rated(full, { 0: 2 }, 1), ...ten])).toBe(15 * 6 + 90);
  });
  it('sonst mit der erwarteten Gesamt-RPE; ohne sie fehlt die Schätzung', () => {
    expect(load(warm, [])).toBe(225);
    const guess = easyRpeGuess([rated(full, { 0: 4 })]);
    expect(guess(warm, warm.modules[0] as Workout['modules'][number])).toBe(4);
    expect(expectedLoad(warm, { seconds: () => 1500, rpe: () => undefined, easy: () => [{ ms: 900_000, rpe: 4 }] })).toBeUndefined();
  });
});
