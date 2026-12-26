import { describe, expect, it } from 'vitest';
import { patternCounter } from '../../src/core/calendar/week';
import { byId } from '../../src/core/library/exercise';
import { START_EXERCISES } from '../../src/core/library/start-exercises';
import type { ModuleResult } from '../../src/core/timer/engine';
import type { Workout } from '../../src/core/timer/model';
import { estimatedRounds, withRestShare, workoutSec } from '../../src/core/workout/balance';
import { newWorkout } from '../../src/core/workout/edit';
import { describeWorkout } from '../../src/core/workout/find';
import type { HistoryEntry } from '../../src/core/workout/history';
import { learnedRest, restOf, restResults } from '../../src/core/workout/rest-share';
import type { Review } from '../../src/core/workout/review';
import { startWorkouts } from '../../src/core/workout/start-workouts';
import { parseWorkoutText } from '../../src/core/workout/text';

// Pausenanteil aus Ergebnissen (E-266), Sätze aus docs/spezifikation/profil.md.
const lib = byId(START_EXERCISES);
let n = 0;
const wod = (...lines: string[]): Workout => {
  const r = parseWorkoutText(lines.join('\n'), { exercises: START_EXERCISES, equipLabel: () => undefined, newId: () => `r${++n}` });
  expect([...r.unknown, ...r.unread]).toEqual([]);
  return { ...newWorkout(`w${++n}`, 'm', 0), name: 'Test', modules: r.modules };
};
const named = (name: string) => startWorkouts(START_EXERCISES, () => undefined).find((s) => s.workout.name === name)?.workout as Workout;
const min = (t: string) => t.split(':').reduce((a, b) => a * 60 + Number(b), 0);

interface Run {
  readonly time?: string;
  readonly rounds?: number;
  readonly result?: Partial<ModuleResult>;
  readonly review?: Partial<Review>;
  readonly logged?: true;
}
/** Ein Mal im Verlauf: Zeit oder Runden im ersten Modul, wie der Timer sie meldet. */
function done(w: Workout, { time, rounds = 0, result, review, logged }: Run = {}): HistoryEntry {
  const f = w.modules[0]?.format;
  const sec = time ? min(time) : f?.kind === 'amrap' ? f.durationSec : 0;
  const r: ModuleResult = { moduleIndex: 0, startMs: 0, endMs: sec * 1000, splitsMs: [], rounds, capped: false, skipped: false, ...result };
  return {
    id: `h${++n}`,
    workoutId: w.id,
    date: '2026-12-01',
    endedAt: n,
    grossMs: sec * 1000,
    results: [r],
    workout: w,
    ...(review ? { review: review as Review } : {}),
    ...(logged ? { logged } : {}),
    v: 1,
  };
}
const share = (w: Workout, run?: Run) => restOf(done(w, run), START_EXERCISES)?.percent;

describe('Anteil aus einem Ergebnis', () => {
  it('die Beispiele, mit denen Tobi entschieden hat', () => {
    expect(share(named('Fran'), { time: '6:25' })).toBe(48);
    expect(share(named('Cindy'), { rounds: 12 })).toBe(49);
    expect(share(named('Annie'), { time: '12:50' })).toBe(50);
  });
  it('wer genau die geschätzte Zeit braucht, liegt bei 40 %', () => {
    for (const w of [named('Karen'), named('Helen'), wod('3 Runden For Time, Pause 1', '- 10x Burpee', '- 400 m Run', '- 30 s Plank')]) {
      expect(share(w, { result: { endMs: workoutSec(w, lib) * 1000 } })).toBe(40);
    }
  });
  it('Zeiten je Runde sind egal, eine Korrektur zählt', () => {
    const w = named('Fran');
    expect(share(w, { time: '6:25', result: { splitsMs: [1, 2, 3] } })).toBe(48);
    expect(share(w, { time: '9:59', review: { times: { 0: min('6:25') * 1000 } } })).toBe(48);
    const amrap = named('Cindy');
    expect(share(amrap, { rounds: 3, review: { rounds: { 0: 12 }, extraReps: {} } })).toBe(49);
  });
  it('Zeit-Übungen haben auch neben Wdh keinen, in der Schätzung wie im Ergebnis', () => {
    const [reps, both] = [wod('For Time', '- 100x Burpee'), wod('For Time', '- 100x Burpee', '- 30 s Plank')];
    expect(workoutSec(both, lib) - workoutSec(reps, lib)).toBe(30);
    expect(share(both, { result: { endMs: (workoutSec(reps, withRestShare(lib, 0)) * 2 + 30) * 1000 } })).toBe(50);
  });
  it('schneller als das Tempo zählt als 0 %', () => {
    expect(share(named('Fran'), { time: '2:30' })).toBe(0);
  });
  it('nur das Modul, das für das Workout steht', () => {
    const w = wod('Warm-up: AMRAP 5', '- 10x Air Squat', '', 'Hauptteil: For Time 21-15-9', '- Thruster', '- Pull-up');
    const at = (moduleIndex: number, r: Partial<ModuleResult>) => ({
      ...(done(w, { result: { moduleIndex, ...r } }).results[0] as ModuleResult),
    });
    const e = {
      ...done(w),
      results: [at(0, { rounds: 1, endMs: 300_000 }), at(1, { startMs: 300_000, endMs: 300_000 + min('6:25') * 1000 })],
    };
    expect(restOf(e, START_EXERCISES)?.percent).toBe(48);
  });
});

describe('Zählt nicht', () => {
  const fran = named('Fran');
  const cindy = named('Cindy');
  it.each<[string, Workout, Run]>([
    ['vorzeitig beendet', fran, { time: '6:25', result: { skipped: true } }],
    ['ein AMRAP vorzeitig beendet', cindy, { rounds: 8, result: { skipped: true } }],
    ['am Cap geendet', fran, { time: '6:25', result: { capped: true } }],
    ['ein AMRAP ohne Runden', cindy, {}],
    ['kaum getippte Runden, mehr als 80 %', cindy, { rounds: 3 }],
    ['Nachgetragenes ohne eigenes Ergebnis', cindy, { rounds: 14, logged: true }],
    ['„Max“', wod('AMRAP 10', '- Max Pull-up', '- 10x Burpee'), { rounds: 4 }],
    ['nur Zeit-Übungen', wod('AMRAP 10', '- 30 s Plank'), { rounds: 10 }],
    ['nur Ausdauer', wod('For Time', '- 5000 m Row'), { time: '25:00' }],
    ['EMOM', wod('EMOM 10', '- 10x Burpee'), { time: '10:00' }],
    ['Intervalle', wod('8 x 20/10', '- 10x Burpee'), { time: '3:50' }],
  ])('%s', (_, w, run) => expect(share(w, run)).toBeUndefined());
  it('Nachgetragenes mit eigenen Runden schon', () => {
    expect(share(cindy, { rounds: 14, logged: true, review: { rounds: { 0: 12 }, extraReps: {} } })).toBe(49);
  });
});

describe('Der gelernte Wert', () => {
  const fran = named('Fran');
  const learned = (...times: string[]) =>
    learnedRest(
      restResults(
        times.map((time) => done(fran, { time })),
        START_EXERCISES,
      ),
    );
  it('gilt erst ab drei Ergebnissen', () => {
    expect(learned('6:25', '6:25')).toBeUndefined();
    expect(learned('6:25', '6:25', '6:25')).toBe(48);
  });
  it('ist der mittlere: Fran, Cindy und Annie ergeben 49 %, ein Ausreißer ändert fast nichts', () => {
    const three = [done(fran, { time: '6:25' }), done(named('Cindy'), { rounds: 12 }), done(named('Annie'), { time: '12:50' })];
    expect(learnedRest(restResults(three, START_EXERCISES))).toBe(49);
    expect(learnedRest(restResults([...three, done(fran, { time: '15:00' })], START_EXERCISES))).toBe(50);
  });
  it('nimmt die letzten zehn, neueste zuerst, und überspringt, was nicht zählt', () => {
    const history = [...Array(5).fill('4:00'), ...Array(10).fill('6:25')].map((time) => done(fran, { time }));
    const all = restResults([...history, done(fran, { time: '9:00', result: { skipped: true } })], START_EXERCISES);
    expect(all.map((r) => r.percent)).toEqual(Array(10).fill(48));
    expect(all[0]?.entry).toBe(history.at(-1));
  });
});

describe('Wirkt', () => {
  const mine = withRestShare(lib, 0.49);
  it('auf die Dauer: Karen 9:16 wird 10:54, DT 10:31 wird 12:22', () => {
    expect(workoutSec(named('Karen'), lib)).toBe(min('9:16'));
    expect(workoutSec(named('Karen'), mine)).toBeCloseTo(min('10:54'), -1);
    expect(workoutSec(named('DT'), mine) / workoutSec(named('DT'), lib)).toBeCloseTo(0.6 / 0.51, 2);
  });
  it('auf geschätzte Runden und Mengen, in Bibliothek und Kalender', () => {
    const cindy = named('Cindy');
    expect(Math.round(estimatedRounds(cindy, 0, lib) ?? 0)).toBe(14);
    expect(Math.round(estimatedRounds(cindy, 0, mine) ?? 0)).toBe(12);
    expect(describeWorkout(named('Karen'), START_EXERCISES, undefined, mine).sec).toBe(workoutSec(named('Karen'), mine));
    const pull = (l: typeof lib) => patternCounter(START_EXERCISES, l).planned(cindy).amounts.get('pullV')?.reps ?? 0;
    expect(pull(mine) / pull(lib)).toBeCloseTo(0.51 / 0.6, 1);
  });
});
