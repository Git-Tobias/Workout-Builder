import { describe, expect, it } from 'vitest';
import { loadOf } from '../../src/core/calendar/volume';
import { patternCounter } from '../../src/core/calendar/week';
import type { Exercise } from '../../src/core/library/exercise';
import { START_EXERCISES } from '../../src/core/library/start-exercises';
import { splitEntries } from '../../src/core/timer/dose';
import type { ModuleResult } from '../../src/core/timer/engine';
import type { Module, Workout } from '../../src/core/timer/model';
import { doneEntries, roundReps } from '../../src/core/workout/balance';
import {
  bestIds,
  byMonth,
  canSetTime,
  grossOf,
  type HistoryEntry,
  mainResult,
  parseHistoryEntry,
  scoreOf,
  shortIds,
  workedIn,
} from '../../src/core/workout/history';
import { draftOf, editRows, guessesOf, type Review, ratedRows, reviewOf } from '../../src/core/workout/review';
import { HL, mainScoreLabel, sidedName } from '../../src/i18n/de';

// Sätze aus docs/spezifikation/verlauf.md (E-180).
const squat = { id: 'e', exerciseId: 'front-squat', name: 'Front Squat', measure: 'reps', dose: { mode: 'fixed', value: 5 } } as const;
const mod = (role: string, format: Module['format'], reps = 5): Module => ({
  id: role,
  role,
  title: '',
  format,
  entries: [{ ...squat, dose: { mode: 'fixed', value: reps }, load: { kg: 60, range: 'Heavy' } }],
  transition: { kind: 'direct' },
});
const amrap = { kind: 'amrap', durationSec: 720 } as const;
const forTime = { kind: 'forTime', rounds: 3 } as const;
const wod = (...modules: Module[]): Workout => ({ id: 'w', name: 'Test', modules });
const res = (moduleIndex: number, min: number, x: Partial<ModuleResult> = {}): ModuleResult => ({
  moduleIndex,
  startMs: 0,
  endMs: min * 60_000,
  splitsMs: [],
  rounds: 0,
  capped: false,
  skipped: false,
  ...x,
});
const review = (x: Partial<Review> = {}): Review => ({ stars: 4, scale: 'rx', rpe: {}, extraReps: {}, ...x });
const entry = (id: string, date: string, workout: Workout, results: ModuleResult[], r?: Review): HistoryEntry => ({
  id,
  workoutId: workout.id,
  date,
  endedAt: Date.parse(date),
  grossMs: 745_000,
  results,
  workout,
  ...(r ? { review: r } : {}),
  v: 1,
});

describe('Ergebnis in einer Zeile', () => {
  const both = wod(mod('Buy-in', forTime), mod('Hauptteil', amrap), mod('Finisher', forTime));
  it('zählt den Hauptteil, auch wenn ein anderes Modul länger dauerte', () => {
    const e = entry('a', '2026-12-22', both, [res(0, 20), res(1, 12, { rounds: 6 }), res(2, 5)], review({ extraReps: { 1: 5 } }));
    expect(mainResult(e)?.moduleIndex).toBe(1);
    expect(mainScoreLabel(e)).toBe('6 Runden + 5');
  });
  it('zählt bei mehreren Hauptteilen den ersten', () => {
    const w = wod(mod('Hauptteil', forTime), mod('Hauptteil', amrap));
    expect(mainResult(entry('a', '2026-12-22', w, [res(0, 4), res(1, 12, { rounds: 6 })]))?.moduleIndex).toBe(0);
  });
  it('nimmt ohne Hauptteil das längste Modul, nie eine Pause', () => {
    const w = wod(mod('Buy-in', forTime), mod('Pause', { kind: 'rest', durationSec: 900 }), mod('Finisher', forTime));
    expect(mainScoreLabel(entry('a', '2026-12-22', w, [res(0, 4), res(1, 15), res(2, 6.7)]))).toBe('6:42');
  });
  it.each([
    ['1 Runde', amrap, { rounds: 1 }],
    ['Cap erreicht', forTime, { capped: true }],
    ['beendet nach 4:00', forTime, { skipped: true }],
    ['Brutto 12:25', { kind: 'everyX', intervalSec: 60, rounds: 4 } as const, {}],
  ])('%s', (text, format, x) => {
    expect(mainScoreLabel(entry('a', '2026-12-22', wod(mod('Hauptteil', format)), [res(0, 4, x)]))).toBe(text);
  });
});

describe('Eingetragene Zeit bei For Time (E-043, E-257)', () => {
  const w = wod(mod('Hauptteil', { kind: 'forTime', rounds: 3, capSec: 900 }));
  const at = (id: string, x: Partial<ModuleResult>, r: Partial<Review> = {}) =>
    entry(id, '2026-12-22', w, [res(0, 15, { splitsMs: [200_000, 420_000], ...x })], review(r));
  const forgotten = at('a', { capped: true }, { times: { 0: 725_000 }, sessionRpe: 8 });

  it('heißt fertig geworden, mit allen Runden, auch wenn der Timer bis zum Cap lief', () => {
    expect(mainScoreLabel(at('a', { capped: true }))).toBe('Cap erreicht');
    expect(workedIn(at('a', { capped: true }), 0).rounds).toBe(2);
    expect(mainScoreLabel(forgotten)).toBe('12:05');
    expect(workedIn(forgotten, 0).rounds).toBe(3);
    // Zum Abbruch eingetragene Runden bleiben gespeichert, zählen aber erst wieder ohne die Zeit.
    const stopped = { rounds: { 0: 1 }, extraReps: { 0: 7 } };
    expect(workedIn(at('a', { capped: true }, stopped), 0)).toMatchObject({ rounds: 1, extraReps: 7 });
    expect(workedIn(at('a', { capped: true }, { ...stopped, times: { 0: 725_000 } }), 0)).toEqual({ rounds: 3 });
  });
  it('zählt für „Bestes“', () => {
    expect([...bestIds([at('b', { endMs: 800_000 }), forgotten])]).toEqual(['a']);
  });
  it('ändert Brutto, Minuten und Belastung um denselben Unterschied; Gemessenes bleibt stehen', () => {
    // 745 s Brutto, im Modul 900 s gemessen, 725 s eingetragen.
    expect(grossOf(forgotten)).toBe(745_000 - 175_000);
    expect(grossOf(at('a', { capped: true }))).toBe(745_000);
    expect(loadOf(forgotten)).toBe(Math.round((8 * 570) / 60));
    expect(forgotten.results[0]).toMatchObject({ endMs: 900_000, capped: true });
  });
  it('gibt es auch beim Nachtragen; die Minuten stehen dort schon für das ganze Workout', () => {
    const logged = { ...at('a', { endMs: 0, splitsMs: [] }, { times: { 0: 364_000 } }), logged: true } as const;
    expect(mainScoreLabel(logged)).toBe('6:04');
    expect(grossOf(logged)).toBe(745_000);
    const { times: _, ...without } = logged.review ?? review();
    expect(scoreOf({ ...logged, review: without }, res(0, 0))).toBeUndefined();
  });
  it('nur bei For Time, und nicht, wenn ein AMRAP in der Restzeit davon abhing', () => {
    const chain = wod(
      mod('Hauptteil', { kind: 'forTime', rounds: 1, capSec: 600 }),
      mod('Finisher', { kind: 'amrapUntilCap' }),
      mod('Buy-out', forTime),
      mod('Cool-down', amrap),
    );
    expect(chain.modules.map((_, i) => canSetTime(chain, i))).toEqual([false, false, true, false]);
  });
  it('zählt an keinem anderen Timer, auch wenn sie in kaputten Daten steht', () => {
    const e = entry('a', '2026-12-22', wod(mod('Hauptteil', amrap)), [res(0, 12, { rounds: 7 })], review({ times: { 0: 60_000 } }));
    expect(workedIn(e, 0).rounds).toBe(7);
    expect(grossOf(e)).toBe(745_000);
    expect(mainScoreLabel(e)).toBe('7 Runden');
  });
  it('lässt sich speichern, von 1 s bis zu einem Tag', () => {
    expect(parseHistoryEntry(forgotten).ok).toBe(true);
    for (const ms of [0, 999, 86_400_001]) expect(parseHistoryEntry(at('a', {}, { times: { 0: ms } })).ok, String(ms)).toBe(false);
  });
});

describe('Bestes Ergebnis', () => {
  const w = wod(mod('Hauptteil', amrap));
  const at = (id: string, rounds: number, reps: number, x: Partial<Review> = {}, on = w) =>
    entry(id, '2026-12-01', on, [res(0, 12, { rounds })], review({ extraReps: { 0: reps }, ...x }));
  it('meiste Runden, dann Wdh; Gleichstand zählt für alle', () => {
    expect([...bestIds([at('a', 5, 12), at('b', 6, 5), at('c', 6, 1), at('d', 6, 5)])].sort()).toEqual(['b', 'd']);
  });
  it('ein einzelnes Mal ist kein Bestes', () => {
    expect(bestIds([at('a', 5, 0)]).size).toBe(0);
  });
  it('vergleicht nicht mit anderer Dauer, anderen Wdh oder anderer Skalierung', () => {
    const longer = wod(mod('Hauptteil', { kind: 'amrap', durationSec: 1200 }));
    const fewer = wod(mod('Hauptteil', amrap, 3));
    expect(bestIds([at('a', 5, 0), at('b', 9, 0, {}, longer), at('c', 9, 0, {}, fewer), at('d', 9, 0, { scale: 'scaled' })]).size).toBe(0);
  });
  it('vergleicht nicht mit anderem Seitenablauf: je Runde eine Seite ist halb so viel (B-098)', () => {
    const sides = (s: 'alternating' | 'perRound') => {
      const m = mod('Hauptteil', amrap);
      return wod({ ...m, entries: m.entries.map((e) => ({ ...e, sides: s })) });
    };
    expect(bestIds([at('a', 5, 0, {}, sides('alternating')), at('b', 9, 0, {}, sides('perRound'))]).size).toBe(0);
  });
  it('andere Vorbereitung vor Übungen auf Zeit ist dieselbe Aufgabe (E-200)', () => {
    const prep = (prepSec: number) => {
      const m = mod('Hauptteil', amrap);
      return wod({ ...m, entries: m.entries.map((e) => ({ ...e, measure: 'seconds' as const, prepSec })) });
    };
    expect([...bestIds([at('a', 5, 0, {}, prep(3)), at('b', 6, 0, {}, prep(5))])]).toEqual(['b']);
  });
  it('AMRAP in der Restzeit: Cap und Aufgabe des Moduls davor gehören dazu (B-098)', () => {
    const w2 = (capSec: number, reps = 5) =>
      wod(mod('Buy-in', { kind: 'forTime', rounds: 1, capSec }, reps), mod('Hauptteil', { kind: 'amrapUntilCap' }));
    const run = (id: string, rounds: number, on: Workout) => entry(id, '2026-12-01', on, [res(0, 4), res(1, 6, { rounds })], review());
    expect(bestIds([run('a', 5, w2(600)), run('b', 9, w2(900)), run('c', 8, w2(600, 3))]).size).toBe(0);
    expect([...bestIds([run('a', 5, w2(600)), run('b', 6, w2(600))])]).toEqual(['b']);
  });
  it('kürzeste Zeit; nicht fertig ist nie das beste', () => {
    const t = wod(mod('Hauptteil', forTime));
    const run = (id: string, min: number, x: Partial<ModuleResult> = {}) => entry(id, '2026-12-01', t, [res(0, min, x)], review());
    expect([...bestIds([run('a', 7), run('b', 6), run('c', 2, { skipped: true }), run('d', 5, { capped: true })])]).toEqual(['b']);
  });
});

describe('Verlauf nach Monat', () => {
  it('neueste zuerst, Vorjahre mit Jahr', () => {
    const w = wod(mod('Hauptteil', amrap));
    const months = byMonth(['2025-12-30', '2026-12-08', '2026-12-22'].map((d) => entry(d, d, w, [])));
    expect(months.map((m) => m.entries.map((e) => e.date))).toEqual([['2026-12-22', '2026-12-08'], ['2025-12-30']]);
    expect(months.map((m) => HL.month(m.month, m.entries.length, '2026'))).toEqual(['Dezember · 2', 'Dezember 2025 · 1']);
  });
});

describe('Bewertung ansehen und bearbeiten', () => {
  const w = wod(mod('Hauptteil', amrap));
  const key = 'front-squat|external|60';
  it('zeigt das Urteil von damals; ohne gespeichertes Ziel keins', () => {
    expect(ratedRows(w, [res(0, 12)], review({ rpe: { [key]: 9 }, targets: { [key]: 8 } }))).toEqual([
      { key, name: 'Front Squat', load: { kg: 60, range: 'Heavy' }, range: 'Heavy', rpe: 9, verdict: 'heavy' },
    ]);
    expect(ratedRows(w, [res(0, 12)], review({ rpe: { [key]: 9 } }))[0]).not.toHaveProperty('verdict');
  });
  it('Bewertung → Eingaben → Bewertung bleibt gleich und besteht die Prüfung', () => {
    const r = review({
      sessionRpe: 8,
      again: false,
      fun: 3,
      note: 'Griff müde',
      extraReps: { 0: 5 },
      rpe: { [key]: 9 },
      targets: { [key]: 8 },
    });
    const back = reviewOf(draftOf(r), r.targets, {});
    expect(back).toEqual(r);
    expect(parseHistoryEntry(entry('a', '2026-12-22', w, [res(0, 12)], back)).ok).toBe(true);
  });
  it('ohne Sterne keine Bewertung', () => {
    expect(reviewOf(draftOf(), undefined, {})).toBeUndefined();
  });
});

describe('Bearbeiten: RPE-Zeilen (B-099)', () => {
  const w = wod(mod('Hauptteil', amrap));
  const key = 'front-squat|external|60';
  it('bleiben änderbar, wenn es die Übung in der Bibliothek nicht mehr gibt', () => {
    const rows = [{ key, name: 'Front Squat', load: { kg: 60, range: 'Heavy' }, range: 'Heavy' }];
    expect(editRows(w, [], review({ rpe: { [key]: 8 } }), new Map())).toEqual(rows);
    expect(editRows(w, [], review({ targets: { [key]: 8 } }), new Map())).toEqual(rows);
  });
  it('ohne Bewertung kommen sie wie in „Danach“ aus der Bibliothek', () => {
    const lib = new Map(START_EXERCISES.map((e) => [e.id, e]));
    expect(editRows(w, [res(0, 12)], undefined, lib).map((r) => r.key)).toEqual([key]);
    expect(editRows(w, [res(0, 12)], undefined, new Map())).toEqual([]);
  });
  it('ohne Bewertung und vorzeitig beendet: nur aus Modulen, die dran waren (B-157)', () => {
    const lib = new Map(START_EXERCISES.map((e) => [e.id, e]));
    expect(editRows(wod(mod('Buy-in', forTime), mod('Hauptteil', amrap)), [], undefined, lib)).toEqual([]);
  });
});

describe('Ergebnis anpassen (E-205)', () => {
  const lib = new Map(START_EXERCISES.map((e) => [e.id, e]));
  it('nennt je Übung Ganzes und Geschafftes; Max ist geschätzt, bis eine Zahl eingetragen ist', () => {
    const tabata: Module = {
      ...mod('Hauptteil', { kind: 'intervals', workSec: 20, restSec: 10, rounds: 8, skipLastRest: false }),
      entries: [{ id: 'm', exerciseId: 'air-squat', name: 'Air Squat', measure: 'reps', dose: { mode: 'max' } }],
    };
    const [guess] = doneEntries(tabata, lib, { rounds: 8 });
    expect(guess).toMatchObject({ guessed: true });
    expect(guess?.done).toBe(guess?.full);
    expect(doneEntries(tabata, lib, { rounds: 8, adjust: () => 5 })).toMatchObject([{ done: (guess?.full ?? 0) + 5, guessed: false }]);
    expect(doneEntries(mod('Hauptteil', forTime), lib, { rounds: 3, adjust: () => -4 })).toMatchObject([
      { full: 15, done: 11, guessed: false },
    ]);
    // Aus einer nicht erreichten Übung lässt sich trotzdem etwas eintragen.
    expect(doneEntries(mod('Hauptteil', forTime), lib, { rounds: 0, adjust: () => 7 })).toMatchObject([{ full: 0, done: 7 }]);
  });
  it('Max bleibt, wie es gespeichert ist, auch wenn sich das Tempo im Steckbrief ändert (B-136)', () => {
    const w = wod({
      ...mod('Hauptteil', { kind: 'intervals', workSec: 20, restSec: 10, rounds: 8, skipLastRest: false }),
      entries: [{ id: 'm', exerciseId: 'air-squat', name: 'Air Squat', measure: 'reps', dose: { mode: 'max' } }],
    });
    const m = w.modules[0] as Module;
    const squat = lib.get('air-squat') as Exercise;
    const at = (per10: number) => new Map([['air-squat', { ...squat, tempo: { reps: per10 } } as Exercise]]);
    const show = (e: HistoryEntry, l: ReadonlyMap<string, Exercise>) => doneEntries(m, l, workedIn(e, 0))[0];
    const saved = (adjust: Record<string, number>) =>
      entry('a', '2026-12-01', w, [res(0, 4)], reviewOf({ ...draftOf(review({})), adjust }, undefined, guessesOf(w, at(4))) as Review);
    expect(show(saved({}), at(4))).toMatchObject({ done: 64, guessed: true });
    expect(show(saved({}), at(5))).toMatchObject({ done: 64, guessed: true });
    expect(show(saved({ '0|m': -4 }), at(5))).toMatchObject({ full: 64, done: 60, guessed: false });
    // Auch die Muster, und auch nach erneutem Bearbeiten.
    const again = reviewOf(draftOf(saved({ '0|m': -4 }).review), undefined, guessesOf(w, at(5)));
    expect(show({ ...saved({}), review: again as Review }, at(5))?.done).toBe(60);
    const counter = patternCounter([...at(5).values()]);
    expect(counter.done(saved({ '0|m': -4 })).amounts.get('squat')?.reps).toBe(60);
  });
  it('was sich in „Danach“ eingeben lässt, lässt sich speichern: ganze Wdh, auch große Mengen (B-139)', () => {
    const sprint: Module = {
      ...mod('Hauptteil', { kind: 'intervals', workSec: 25, restSec: 10, rounds: 8, skipLastRest: false }),
      entries: [{ id: 'm', exerciseId: 'air-squat', name: 'Air Squat', measure: 'reps', dose: { mode: 'max' } }],
    };
    // 25 s mit 3 Wdh je 10 s sind geschätzt 7,5: Mehr als 7 ganze passen nicht in die Runde.
    expect(roundReps(sprint, 1, lib, () => 7.5)).toBe(7);
    const big = review({ extraReps: { 0: roundReps(sprint, 1, lib, () => 7.5) }, adjust: { '0|e': -400_000 }, guesses: { '0|m': 7.5 } });
    expect(parseHistoryEntry(entry('a', '2026-12-01', wod(sprint), [res(0, 2)], big)).ok).toBe(true);
  });
  it('Seiten „nacheinander“ sind zwei Zeilen mit L und R', () => {
    const names = splitEntries({ ...mod('Hauptteil', forTime), entries: [{ ...squat, sides: 'sequential' }] }).map(sidedName);
    expect(names).toEqual(['Front Squat\u00a0·\u00a0L', 'Front Squat\u00a0·\u00a0R']);
  });
  it('Fehlt etwas, ist das Mal nie das beste', () => {
    const w = wod(mod('Hauptteil', forTime));
    const time = (id: string, min: number, x: Partial<Review> = {}) => entry(id, '2026-12-01', w, [res(0, min)], review(x));
    const others = [time('b', 9), time('c', 10)];
    expect([...bestIds([time('a', 5), ...others])]).toEqual(['a']);
    expect([...bestIds([time('a', 5, { rounds: { 0: 2 } }), ...others])]).toEqual(['b']);
    expect([...bestIds([time('a', 5, { adjust: { '0|e': -3 } }), ...others])]).toEqual(['b']);
  });
  it('Korrekturen überstehen Speichern und Bearbeiten; ohne Abweichung steht nichts da', () => {
    const r = review({ rounds: { 0: 2 }, adjust: { '0|e': -3 } });
    const back = reviewOf(draftOf(r), undefined, {});
    expect(back).toEqual(r);
    const saved = parseHistoryEntry(entry('a', '2026-12-01', wod(mod('Hauptteil', forTime)), [res(0, 5)], back));
    expect(saved.ok && saved.value.review).toEqual(r);
    const none = reviewOf({ ...draftOf(r), adjust: { '0|e': 0 } }, undefined, {});
    expect(none).not.toHaveProperty('adjust');
  });
  it('Übungen, bei denen etwas fehlt, bekommen keinen 1RM-Hinweis', () => {
    const w = wod(mod('Hauptteil', forTime));
    const short = (m: Workout, r: ModuleResult[], c = {}) => [...shortIds(m, r, c, lib)];
    expect(short(w, [res(0, 5)], { adjust: { '0|e': -1 } })).toEqual(['front-squat']);
    expect(short(w, [res(0, 5)], { adjust: { '0|e': 2 } })).toEqual([]);
    // Gleiche Runden fehlen: Jeder gemachte Satz war wie geplant.
    expect(short(w, [res(0, 5)], { rounds: { 0: 1 } })).toEqual([]);
    expect(short(w, [res(0, 5)], { rounds: { 0: 0 } })).toEqual(['front-squat']);
    expect(short(w, [])).toEqual(['front-squat']);
    // Nur ein angebrochener Satz: 3 von 5 Wdh sind kein Satz mit 5.
    const capped = [res(0, 5, { capped: true })];
    expect(short(w, capped, { extraReps: { 0: 3 } })).toEqual(['front-squat']);
    expect(short(w, capped, { extraReps: { 0: 5 } })).toEqual([]);
    // AMRAP: Nicht getippt heißt nicht gescheitert.
    const open = wod(mod('Hauptteil', amrap));
    expect(short(open, [res(0, 12)])).toEqual([]);
    // Von Hand auf 0 heißt: kein Satz geschafft.
    expect(short(open, [res(0, 12, { rounds: 4 })], { rounds: { 0: 0 } })).toEqual(['front-squat']);
    expect(short(open, [res(0, 12, { rounds: 4 })], { extraReps: { 0: 2 } })).toEqual([]);
    expect(short(open, [res(0, 12)], { extraReps: { 0: 2 } })).toEqual(['front-squat']);
  });
  it('eine nicht geschaffte Stufe gibt auch keinen 1RM-Hinweis, nach dem Cap wie von Hand (B-138)', () => {
    const base = mod('Hauptteil', forTime);
    const w = wod({ ...base, schema: [21, 15, 9], entries: base.entries.map((e) => ({ ...e, dose: { mode: 'schema', factor: 1 } })) });
    expect([...shortIds(w, [res(0, 5)], {}, lib)]).toEqual([]);
    expect([...shortIds(w, [res(0, 5)], { rounds: { 0: 1 } }, lib)]).toEqual(['front-squat']);
    expect([...shortIds(w, [res(0, 5, { capped: true, splitsMs: [1, 2] })], {}, lib)]).toEqual(['front-squat']);
  });
});
