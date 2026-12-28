import { describe, expect, it } from 'vitest';
import { patternCounter } from '../../src/core/calendar/week';
import type { Exercise } from '../../src/core/library/exercise';
import { START_EXERCISES } from '../../src/core/library/start-exercises';
import { cuesBetween } from '../../src/core/timer/cues';
import { insertOf, insertsIn, isTimeDriven } from '../../src/core/timer/dose';
import { buildPlan, replay, type TimerEvent } from '../../src/core/timer/engine';
import type { Entry, Module, Workout } from '../../src/core/timer/model';
import { balance, doneEntries, estimatedInserts, estimatedRounds, moduleSec, withInsertSec } from '../../src/core/workout/balance';
import { asInsert, moveEntry, newWorkout, problems, withFormat, withInsertLast, withSchema } from '../../src/core/workout/edit';
import { exerciseHistory } from '../../src/core/workout/exercise-history';
import { bestIds, type HistoryEntry } from '../../src/core/workout/history';
import { loggedResults } from '../../src/core/workout/logged';
import { rateItems } from '../../src/core/workout/review';
import { parseWorkoutText, workoutToText } from '../../src/core/workout/text';
import { workedOf } from '../../src/core/workout/worked';
import { entriesLine, entryDoseLabel } from '../../src/i18n/de';

// Einschub alle X Minuten (E-264), Sätze aus docs/spezifikation/timer.md und bibliothek.md.
const lib = new Map<string, Exercise>(START_EXERCISES.map((e) => [e.id, e]));
let n = 0;
const read = (lines: readonly string[]) =>
  parseWorkoutText(lines.join('\n'), { exercises: START_EXERCISES, equipLabel: () => undefined, newId: () => `i${++n}` });
const moduleOf = (...lines: string[]): Module => {
  const r = read(lines);
  expect([...r.unknown, ...r.unread]).toEqual([]);
  return r.modules[0] as Module;
};
const wo = (...modules: Module[]) => ({ ...newWorkout('w', 'm', 0), name: 'Test', modules });
/** Wie im Timer: mit geschätzter Dauer je Einschub. */
const timed = (m: Module, sec?: number): Workout => {
  const w = withInsertSec(wo(m), lib);
  if (sec === undefined) return w;
  const entries = (x: Module) => x.entries.map((e): Entry => (e.insert ? { ...e, insert: { ...e.insert, sec } } : e));
  return { ...w, modules: w.modules.map((x) => ({ ...x, entries: entries(x) })) };
};
type Tap = readonly [at: number, type: 'round' | 'focus' | 'pause' | 'resume' | 'finish', index?: number];
/** Stand nach `sec` Sekunden, ohne Vorlauf. */
const at = (w: Workout, sec: number, ...taps: Tap[]) => {
  const events = taps.map(([s, type, index]) => ({ type, at: s * 1000, ...(index === undefined ? {} : { index }) }) as TimerEvent);
  return replay(w, buildPlan(w, 0), [{ type: 'start', at: 0 }, ...events], sec * 1000);
};

const cindy = () => moduleOf('AMRAP 20', '- 5x Pull-up', '- 10x Push-up', '- 10x Burpee alle 4 min');

describe('Timer', () => {
  it('der erste kommt nach X Minuten, die Uhr läuft weiter', () => {
    const w = timed(cindy(), 30);
    expect(at(w, 198).insert).toEqual({ no: 1, now: false, dueInMs: 42_000 });
    const now = at(w, 248);
    expect(now.insert).toMatchObject({ no: 1, now: true });
    expect(now.clockMs).toBe((1200 - 248) * 1000);
    expect(at(w, 270).insert).toEqual({ no: 2, now: false, dueInMs: 210_000 });
  });
  it('nie genau am Ende: AMRAP 20 mit 4 min sind 4', () => {
    const w = timed(cindy());
    expect(at(w, 1100).insert).toEqual({ no: 5, now: false });
    expect(at(w, 1300).results[0]?.inserts).toBe(4);
  });
  it('endet die letzte Runde genau dann, kommt keiner mehr, sonst gleich danach (B-234)', () => {
    const w = timed(moduleOf('2 Runden For Time', '- 5x Pull-up', '- 10x Burpee alle 1 min'));
    expect(at(w, 60, [30, 'round'], [60, 'round']).results[0]?.inserts ?? 0).toBe(0);
    expect(at(w, 60, [30, 'round'], [60, 'finish']).results[0]?.inserts ?? 0).toBe(0);
    expect(at(w, 60, [60, 'round'])).toMatchObject({ segmentIndex: 1, insert: { no: 1, now: true } });
  });
  it('dauert so lange wie die Menge beim Tempo der Übung, höchstens bis 5 s vor dem nächsten', () => {
    const sec = (line: string) => insertOf(timed(moduleOf('AMRAP 20', '- 5x Pull-up', line)).modules[0] as Module)?.insert.sec;
    const ten = sec('- 10x Burpee alle 4 min') ?? 0;
    expect(ten).toBeGreaterThan(15);
    expect(sec('- 20x Burpee alle 4 min')).toBeCloseTo(2 * ten, -1);
    expect(sec('- 100x Burpee alle 1 min')).toBe(55);
    expect(sec('- 1x Burpee alle 1 min')).toBe(5);
  });
  it('danach steht dieselbe Übung im Fokus; „Runde +1“ zählt und beendet das „jetzt“', () => {
    const w = timed(cindy(), 30);
    const focus: Tap = [100, 'focus', 1];
    expect(at(w, 275, focus).focusIndex).toBe(1);
    const round = at(w, 251, focus, [250, 'round']);
    expect(round).toMatchObject({ amrapRounds: 1, focusIndex: 0, insert: { no: 2, now: false } });
  });
  it('ein Tipp auf dieselbe Übung beendet ihn ohne Wechsel, auf eine andere wechselt', () => {
    const w = timed(cindy(), 30);
    const focus: Tap = [100, 'focus', 1];
    expect(at(w, 251, focus, [250, 'focus', 1])).toMatchObject({ focusIndex: 1, insert: { now: false } });
    expect(at(w, 251, focus, [250, 'focus'])).toMatchObject({ focusIndex: 1, insert: { now: false } });
    expect(at(w, 251, focus, [250, 'focus', 0])).toMatchObject({ focusIndex: 0, insert: { now: false } });
    // Der Einschub selbst ist nicht wählbar.
    expect(at(w, 251, focus, [250, 'focus', 2])).toMatchObject({ focusIndex: 1, insert: { now: true } });
  });
  it('↓ beendet ihn auch in der Pause zwischen den Runden (B-240)', () => {
    const w = timed(moduleOf('2 Runden For Time, Rundenpause 1:30', '- 5x Pull-up', '- 10x Burpee alle 1 min'), 30);
    expect(at(w, 65, [50, 'round']).insert).toMatchObject({ now: true });
    expect(at(w, 65, [50, 'round'], [63, 'focus'])).toMatchObject({ segmentIndex: 1, insert: { no: 2, now: false } });
  });
  it('bei „Pausiert“ steht auch er', () => {
    const w = timed(cindy(), 30);
    expect(at(w, 400, [200, 'pause']).insert).toEqual({ no: 1, now: false, dueInMs: 40_000 });
    expect(at(w, 400, [250, 'pause']).insert?.now).toBe(true);
  });
  it('For Time: mit Cap bis zum Cap, ohne Cap immer weiter, auch in der Pause zwischen den Runden', () => {
    const cap = timed(moduleOf('For Time, Cap 5', '- 100x Push-up', '- 5x Burpee jede Minute'), 20);
    expect(at(cap, 400).results[0]).toMatchObject({ inserts: 4, capped: true });
    const open = timed(moduleOf('2 Runden For Time, Pause 3', '- 50x Push-up', '- 5x Burpee jede Minute'), 20);
    const rest = at(open, 65, [50, 'round']);
    expect(rest).toMatchObject({ segment: { kind: 'rest' }, insert: { now: true } });
    expect(at(open, 590, [50, 'round']).insert).toMatchObject({ no: 10, now: false });
  });
  it('fällt er mit dem Ende der letzten Runde zusammen, kommt er nicht mehr', () => {
    const w = timed(moduleOf('For Time', '- 50x Push-up', '- 5x Burpee jede Minute'), 20);
    expect(at(w, 100, [59, 'round']).results[0]?.inserts).toBeUndefined();
    expect(at(w, 100, [90, 'round']).results[0]?.inserts).toBe(1);
  });

  describe('Haltezeiten warten', () => {
    const plank = (...more: string[]) => moduleOf('AMRAP 10', '- 50 s Plank', ...more, '- 5x Burpee alle 1 min');
    it('selbst gewählt: bleibt stehen und läuft danach weiter', () => {
      const w = timed(plank('- 10x Push-up'), 20);
      const focus: Tap = [30, 'focus', 0];
      expect(at(w, 59, focus).hold?.elapsedMs).toBe(29_000);
      expect(at(w, 70, focus).hold).toBeUndefined();
      expect(at(w, 85, focus).hold?.elapsedMs).toBe(35_000);
      // 20 s später als ohne Einschub geht es zur nächsten Übung.
      expect(at(w, 99, focus).focusIndex).toBe(0);
      expect(at(w, 101, focus).focusIndex).toBe(1);
    });
    it('vom Timer geführt: ebenso, und die Runden zählen ohne die Einschübe', () => {
      const m = plank();
      expect(isTimeDriven(m)).toBe(true);
      const w = timed(m, 20);
      expect(at(w, 55).amrapRounds).toBe(1);
      expect(at(w, 70)).toMatchObject({ amrapRounds: 1, insert: { now: true } });
      expect(at(w, 70).hold).toBeUndefined();
      expect(at(w, 81).hold?.elapsedMs).toBe(11_000);
      expect(at(w, 119).amrapRounds).toBe(1);
      expect(at(w, 700).results[0]).toMatchObject({ inserts: 9, rounds: Math.floor((600 - 9 * 20) / 50) });
    });
    it('For Time nur über Zeit kennt sein Ende: Danach kommt kein Einschub, auch nicht als Ansage (B-239)', () => {
      const one = timed(moduleOf('For Time', '- 60s Plank', '- 5x Burpee alle 1 min'));
      const prep = buildPlan(one, 0);
      expect(at(one, 50).insert).toEqual({ no: 1, now: false });
      expect(cuesBetween(at(one, 54), at(one, 55.5))).not.toContain('insertSoon');
      expect(prep).toHaveLength(1);
      const three = timed(moduleOf('3 Runden For Time', '- 60s Plank', '- 5x Burpee alle 4 min'));
      expect(at(three, 10).insert).toEqual({ no: 1, now: false });
      const fits = timed(moduleOf('3 Runden For Time', '- 60s Plank', '- 5x Burpee alle 2 min'));
      expect(at(fits, 10).insert).toEqual({ no: 1, now: false, dueInMs: 110_000 });
    });
    it('For Time nur über Zeit: Die Runde endet um den Einschub später', () => {
      const w = timed(moduleOf('2 Runden For Time', '- 50 s Plank', '- 5x Burpee alle 1 min'), 20);
      expect(at(w, 200).results[0]?.splitsMs).toEqual([50_000, 120_000]);
    });
  });

  it('klingt fünf Sekunden vorher, einmal und allein; die Haltezeit danach klingt wie ein Beginn', () => {
    const w = timed(moduleOf('AMRAP 10', '- 50 s Plank', '- 10x Push-up', '- 5x Burpee alle 1 min'), 20);
    const focus: Tap = [30, 'focus', 0];
    const cues = (sec: number) => cuesBetween(at(w, sec - 0.1, focus), at(w, sec, focus));
    expect(cues(55)).toEqual(['insertSoon']);
    expect(cues(56)).toEqual([]);
    expect(cues(60)).toEqual([]);
    expect(cues(80)).toEqual(['holdStart']);
  });
});

describe('Editor', () => {
  const entry = (m: Module, name: string) => m.entries.find((e) => e.name === name) as Entry;
  it('hat immer eine feste Menge und ein Gewicht; ein neues Schema ändert ihn nicht', () => {
    const m = moduleOf('For Time 21-15-9', '- Deadlift w/ 60kg +10kg je Runde', '- Burpee');
    expect(asInsert(entry(m, 'Deadlift'), m)).toMatchObject({ dose: { mode: 'fixed', value: 15 }, insert: { everySec: 240 } });
    expect(asInsert(entry(m, 'Deadlift'), m).ramp).toBeUndefined();
    expect(asInsert({ ...entry(m, 'Burpee'), dose: { mode: 'max' } }, m).dose).toEqual({ mode: 'fixed', value: 10 });
    const with21 = withSchema(cindy(), [21, 15, 9]);
    expect(insertOf(with21)?.dose).toEqual({ mode: 'fixed', value: 10 });
  });
  it('steht am Ende, höchstens einer; in Timern mit eigenen Fenstern wird er eine normale Übung', () => {
    const m = cindy();
    const names = (x: Module) => x.entries.map((e) => `${e.name}${e.insert ? '!' : ''}`);
    const [pull, push, burpee] = m.entries as [Entry, Entry, Entry];
    expect(names(withInsertLast({ ...m, entries: [burpee, pull, push] }))).toEqual(['Pull-up', 'Push-up', 'Burpee!']);
    expect(names(withInsertLast({ ...m, entries: [...m.entries, { ...burpee, id: 'zwei' }] }))).toEqual([
      'Pull-up',
      'Push-up',
      'Burpee',
      'Burpee!',
    ]);
    expect(names(withInsertLast(withFormat(m, 'everyX')))).toEqual(['Pull-up', 'Push-up', 'Burpee']);
    expect(names(withInsertLast(withFormat(m, 'forTime')))).toEqual(['Pull-up', 'Push-up', 'Burpee!']);
    const two = wo(moduleOf('EMOM 10', '- 5x Pull-up'), m);
    const moved = moveEntry(two, m.id, burpee.id, { moduleId: two.modules[0]?.id ?? '', index: 1 });
    expect(names(withInsertLast(moved.modules[0] as Module))).toEqual(['Pull-up', 'Burpee']);
  });
  it('verschoben behält das Ziel seinen Einschub, der neue wird eine normale Übung (B-238)', () => {
    const [a, b] = [moduleOf('AMRAP 10', '- 5x Pull-up', '- 10x Burpee alle 2 min'), cindy()];
    const moved = a.entries[1] as Entry;
    for (const index of [0, 2, 3]) {
      const out = moveEntry(wo(a, b), a.id, moved.id, { moduleId: b.id, index }).modules.map(withInsertLast)[1] as Module;
      expect(insertOf(out)?.id).toBe(b.entries[2]?.id);
      expect(out.entries.find((e) => e.id === moved.id)?.insert).toBeUndefined();
    }
  });
  it('ein For Time braucht eine Übung in der Runde, ein AMRAP nicht', () => {
    const only = (m: Module) => wo({ ...m, entries: m.entries.filter((e) => e.insert) });
    expect(problems(only(cindy()))).toEqual([]);
    expect(problems(only(withInsertLast(withFormat(cindy(), 'forTime')))).map((p) => p.kind)).toEqual(['noEntries']);
  });
  it('Briefing und Ablauf nennen den Abstand', () => {
    expect(entriesLine(cindy())).toBe('5 Pull-up · 10 Push-up · 10 Burpee alle\u00a04:00');
    // Seine Menge gilt je Einschub, auch neben einem Schema.
    const m = moduleOf('For Time 21-15-9', '- Thruster', '- 6x Burpee alle 2 min');
    expect(entryDoseLabel(entry(m, 'Burpee'), m)).toBe('6 Wdh');
  });
});

describe('Mengen und Schätzung', () => {
  const push = (reps: number, sec: number) => insertsIn({ insert: { everySec: sec } } as never, reps);
  it('zählt Abstände vor dem Ende', () => {
    expect([push(1200, 240), push(1201, 240), push(240, 240), push(0, 240)]).toEqual([4, 5, 0, 0]);
  });
  it('jeder ist ein Satz in der Bilanz und kostet Zeit für Runden', () => {
    const m = cindy();
    const plain: Module = { ...m, entries: m.entries.filter((e) => !e.insert) };
    expect(estimatedInserts(wo(m), 0, lib)).toBe(4);
    expect(estimatedRounds(wo(m), 0, lib) ?? 0).toBeLessThan(estimatedRounds(wo(plain), 0, lib) ?? 0);
    const reps = (x: Module, family: string) =>
      balance(wo(x), lib, () => ({ rounds: 5, inserts: 4 })).find((t) => t.family === family)?.amount.reps;
    expect((reps(m, 'push') ?? 0) - (reps(plain, 'push') ?? 0)).toBe(40);
  });
  it('For Time dauert um die Einschübe länger, endet aber immer', () => {
    const base = moduleOf('For Time', '- 100x Push-up');
    const m = moduleOf('For Time', '- 100x Push-up', '- 5x Burpee jede Minute');
    expect(moduleSec(m, lib) ?? 0).toBeGreaterThan(moduleSec(base, lib) ?? 0);
    const crazy = moduleOf('For Time', '- 100x Push-up', '- 200x Burpee jede Minute');
    expect(Number.isFinite(moduleSec(crazy, lib))).toBe(true);
  });
  it('in der Pause zwischen den Runden kostet ein Einschub keine Zeit, wie im Timer (B-242)', () => {
    const m = moduleOf('2 Runden For Time, Rundenpause 1:30', '- 10 s Plank', '- 5x Burpee alle 30 s');
    const w = timed(m);
    const real = at(w, 1000).results[0];
    expect(real?.inserts).toBe(3);
    expect(moduleSec(m, lib)).toBeCloseTo(((real?.endMs ?? 0) - (real?.startMs ?? 0)) / 1000, -1);
    expect(estimatedInserts(wo(m), 0, lib)).toBe(3);
  });
  it('Danach zählt, was dran war; mit eingetragener Zeit nach dieser Zeit', () => {
    const m = moduleOf('For Time', '- 100x Push-up', '- 5x Burpee jede Minute');
    const [result] = at(timed(m, 20), 700, [599, 'round']).results;
    if (!result) throw new Error('kein Ergebnis');
    const done = (c = {}) => doneEntries(m, lib, workedOf(m, result, c)).map((d) => d.done);
    expect(done()).toEqual([100, 45]);
    expect(done({ times: { 0: 330_000 } })).toEqual([100, 25]);
    expect(done({ adjust: { [`0|${insertOf(m)?.id}`]: -5 } })).toEqual([100, 40]);
  });
  it('Nachgetragenes nimmt die geschätzte Zahl', () => {
    expect(loggedResults(wo(cindy()), lib)[0]?.inserts).toBe(4);
  });
});

describe('Als Text', () => {
  const every = (m: Module) => insertOf(m)?.insert.everySec;
  it('schreibt und liest dasselbe', () => {
    const lines = workoutToText(wo(cindy())).split('\n');
    expect(lines.at(-1)).toBe('- 10x Burpee alle 4 min');
    const half = moduleOf('AMRAP 12', '- 5x Pull-up', '- 12x KB Swing w/ 24kg @ RPE 7 alle 1:30 min');
    expect(every(half)).toBe(90);
    expect(workoutToText(wo(half)).split('\n').at(-1)).toMatch(/w\/ 24kg @ RPE 7 alle 1:30 min$/);
  });
  it.each([
    ['10 Burpees every 4 min', 240],
    ['10 Burpees alle 4 Minuten', 240],
    ['10 Burpees every 1:30', 90],
    ['10 Burpees jede Minute', 60],
    ['alle 4 min 10 Burpees', 240],
    ['every 4 min: 10 Burpees', 240],
    ['10 Burpees every 90 seconds', 90],
  ])('liest „%s“', (line, sec) => {
    const m = moduleOf('AMRAP 20', '5 Pull-ups', line);
    expect(insertOf(m)).toMatchObject({ name: 'Burpee', dose: { mode: 'fixed', value: 10 }, insert: { everySec: sec } });
  });
  it('„Alle 4 min“ allein in der Zeile bleibt ein eigenes Modul', () => {
    for (const line of ['Alle 4 min', 'Alle 4 min x 5'])
      expect(read(['AMRAP 20', '5 Pull-ups', line, '10 Burpees']).modules.map((m) => m.format.kind)).toEqual(['amrap', 'everyX']);
  });
  it.each([
    [['EMOM 10', '5 Pull-ups', '10 Burpees alle 4 min']],
    [['AMRAP 20', '5 Pull-ups', '10 Burpees alle 4 min', '5 Push-ups alle 2 min']],
    [['AMRAP 20', '5 Pull-ups', 'max Burpees alle 4 min']],
    [['10 Burpees alle 4 min']],
  ])('meldet, was nicht passt: %s', (lines) => {
    expect(read(lines).unread.map((u) => u.text)).toEqual([lines.at(-1)]);
  });
});

describe('Danach und Verlauf', () => {
  it('ein Einschub, der nie dran war, wird nicht bewertet (B-236)', () => {
    const w = wo(moduleOf('AMRAP 8', '- 10x Push-up', '- 5x Deadlift w/ 60kg alle 4 min'));
    const rated = (inserts: number) =>
      rateItems(w, [{ moduleIndex: 0, startMs: 0, endMs: 1, splitsMs: [], rounds: 3, inserts, capped: false, skipped: true }], lib).map(
        (x) => x.name,
      );
    expect(rated(0)).toEqual(['Push-up']);
    expect(rated(1)).toEqual(['Push-up', 'Deadlift']);
  });
  it('er fehlt dann auch im Verlauf der Übung und zählt keine Einheit; von Hand eingetragen war er dran (B-241)', () => {
    const w = wo(moduleOf('AMRAP 8', '- 10x Push-up', '- 5x Deadlift w/ 60kg alle 4 min'));
    const id = insertOf(w.modules[0] as Module)?.id;
    const entry = (inserts?: number, adjust?: number): HistoryEntry => ({
      id: 'h',
      workoutId: 'w',
      date: '2026-12-01',
      endedAt: 1,
      grossMs: 1,
      results: [
        { moduleIndex: 0, startMs: 0, endMs: 1, splitsMs: [], rounds: 3, ...(inserts ? { inserts } : {}), capped: false, skipped: true },
      ],
      workout: w,
      ...(adjust ? { review: { stars: 3, rpe: {}, extraReps: {}, adjust: { [`0|${id}`]: adjust } } } : {}),
      v: 1,
    });
    const times = (e: HistoryEntry) => exerciseHistory([e], 'deadlift').length;
    expect([entry(), entry(1), entry(undefined, 5)].map(times)).toEqual([0, 1, 1]);
    const count = patternCounter(START_EXERCISES);
    expect([entry(), entry(1), entry(undefined, 5)].map((e) => count.done(e).families.includes('hinge'))).toEqual([false, true, true]);
  });
  it('mit anderem Abstand ist es eine andere Aufgabe, die geschätzte Dauer ändert nichts (B-237)', () => {
    const best = (a: Module, b: Module) => {
      const entry = (m: Module, id: string, rounds: number): HistoryEntry => ({
        id,
        workoutId: 'w',
        date: '2026-12-01',
        endedAt: 1,
        grossMs: 1,
        results: [{ moduleIndex: 0, startMs: 0, endMs: 1, splitsMs: [], rounds, capped: false, skipped: false }],
        workout: wo(m),
        v: 1,
      });
      return [...bestIds([entry(a, 'a', 5), entry(b, 'b', 9)])];
    };
    const every = (line: string) => moduleOf('AMRAP 20', '- 5x Pull-up', line);
    expect(best(every('- 10x Burpee alle 4 min'), timed(every('- 10x Burpee alle 4 min')).modules[0] as Module)).toEqual(['b']);
    expect(best(every('- 10x Burpee alle 1 min'), every('- 10x Burpee alle 4 min'))).toEqual([]);
    expect(best(every('- 10x Burpee'), every('- 10x Burpee alle 4 min'))).toEqual([]);
  });
});
