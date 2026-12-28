// Punkte der Vorschläge (E-218), Sätze und Zahlen aus der Tabelle „Welches Workout passt“ in docs/spezifikation/heute.md.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  AGAIN_DAYS,
  CATCH_UP,
  chooser,
  DEFAULT_RPE,
  ENOUGH_SEC,
  type FitSources,
  MAX_RISE,
  PEAK,
  POINTS,
  RESTED_DAYS,
  type Unit,
  USUAL,
  VOLUME_SLACK,
  type Week,
  weekOf,
} from '../../src/core/calendar/fit';
import { type CountedPatterns, patternCounter } from '../../src/core/calendar/week';
import { type Exercise, familyOf, type Pattern, type PatternFamily } from '../../src/core/library/exercise';
import type { Workout } from '../../src/core/timer/model';
import type { HistoryEntry } from '../../src/core/workout/history';

const [MO, DI, MI, DO] = ['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24'] as const;
type Work = Partial<Record<PatternFamily, number>>;
const unit = (id: string, work: Work = {}, x: Partial<Unit> = {}): Unit => ({
  id,
  own: false,
  minutes: 15,
  load: 100,
  work: new Map(Object.entries(work).map(([f, sec]) => [f as PatternFamily, { sec, reps: sec / 3 }])),
  patterns: [],
  exercises: new Set([`Übung ${id}`]),
  ...x,
});
/** Eine Woche, in der nichts zählt; jeder Test schaltet nur seinen Teil ein. Drei mittlere Einheiten machen den Zeitbereich fast wertlos. */
const week = (x: Partial<Week> = {}): Week => ({
  placed: [],
  units: [],
  goals: new Map(),
  rested: new Map(),
  peak: { minutes: 20, work: new Map() },
  asked: false,
  load: () => undefined,
  durations: [99, 99, 99],
  times: new Map(),
  ...x,
});
/** Punkte einer Auswahl, ein Workout je Tag. */
function points(w: Week, ...picks: readonly (readonly [string, Unit])[]): number {
  const { empty, put } = chooser(
    picks.map(([day]) => day),
    w,
  );
  return picks.reduce((c, [, u], i) => put(c, i, u), empty).points;
}
const placed = (date: string, u: Unit, x: Partial<Week> = {}) => week({ placed: [{ date, unit: u }], units: [u], ...x });

describe('Muster', () => {
  const goals = (units: number, reps?: number) => new Map([['push' as const, { units, ...(reps ? { reps } : {}) }]]);
  it('0,4 Punkte, sobald ein fehlendes Muster dabei ist, der Rest für die Arbeitszeit bis 3 min', () => {
    const at = (sec: number) => points(week({ goals: goals(1) }), [MO, unit('a', { push: sec })]);
    expect(at(1)).toBeCloseTo(0.4 + 0.6 / 180);
    expect(at(90)).toBeCloseTo(0.7);
    expect(at(180)).toBeCloseTo(1);
    expect(at(230)).toBeCloseTo(1);
    expect(points(week({ goals: goals(1) }), [MO, unit('b', { squat: 180 })])).toBeCloseTo(0);
  });
  it('mehr als das Soll bringt nichts dazu, auch mit dem, was schon gemacht ist', () => {
    const w = week({ goals: goals(2) });
    const three = [MO, DO, '2026-12-27'].map((d, i) => [d, unit(`${i}`, { push: 180 })] as const);
    expect(points(w, ...three)).toBeCloseTo(2);
    const done = unit('x', { push: 180 });
    const rest = week({ goals: goals(1), units: [done] });
    expect(points(rest, [DO, unit('a', { push: 180 })]) - points(rest, [DO, unit('b')])).toBeCloseTo(0);
  });
  it('mit Wdh-Ziel zählen die Wdh der Woche statt der Arbeitszeit', () => {
    const w = week({ goals: goals(1, 120) });
    expect(points(w, [MO, unit('a', { push: 180 })])).toBeCloseTo(0.4 + 0.6 * 0.5);
    expect(points(w, [MO, unit('a', { push: 180 })], [DO, unit('b', { push: 180 })])).toBeCloseTo(1);
  });
  it('lange nicht dran: bis 0,3 Punkte je Muster, einmal für die ganze Woche', () => {
    const w = week({
      rested: new Map<Pattern, number>([
        ['pushV', 1],
        ['pushH', 0.5],
      ]),
    });
    const u = (id: string, patterns: Pattern[]) => unit(id, {}, { patterns });
    expect(points(w, [MO, u('a', ['pushV'])])).toBeCloseTo(0.3);
    expect(points(w, [MO, u('a', ['pushV', 'pushH'])], [DO, u('b', ['pushV'])])).toBeCloseTo(0.45);
  });
});

describe('Erholung', () => {
  const squat = (id: string, sec = 180, load = 100) => unit(id, { squat: sec }, { load });
  it('dasselbe Muster am Folgetag −0,5, mit einem Tag dazwischen −0,175, danach nichts', () => {
    const on = (day: string) => points(placed(MO, squat('gemacht')), [day, squat('a')]);
    expect(on(MO)).toBeCloseTo(-0.5);
    expect(on(DI)).toBeCloseTo(-0.5);
    expect(on(MI)).toBeCloseTo(-0.175);
    expect(on(DO)).toBeCloseTo(0);
  });
  it('gilt auch zwischen zwei Vorschlägen und vor einem geplanten Tag, anteilig bei wenig Arbeit', () => {
    expect(points(week(), [MO, squat('a')], [DI, squat('b')])).toBeCloseTo(-0.5);
    expect(points(placed(DI, squat('geplant')), [MO, squat('a')])).toBeCloseTo(-0.5);
    expect(points(placed(MO, squat('gemacht', 90)), [DI, squat('a', 90)])).toBeCloseTo(-0.125);
    expect(points(placed(MO, squat('gemacht')), [DI, unit('b', { push: 180 })])).toBeCloseTo(0);
  });
  it('zwei Tage zusammen über zwei üblichen Einheiten: −0,5 je Einheit darüber, nur an Folgetagen', () => {
    const w = placed(MO, unit('hart', {}, { load: 200 }), { usual: 100 });
    expect(points(w, [DI, unit('a', {}, { load: 100 })])).toBeCloseTo(-0.5);
    expect(points(w, [DI, unit('a', {}, { load: 0 })])).toBeCloseTo(0);
    expect(points(w, [MI, unit('a', {}, { load: 100 })])).toBeCloseTo(0);
  });
});

describe('Umfang', () => {
  const min = (minutes: number) => unit(`${minutes}`, {}, { minutes });
  const goal = (minutes: number, x: Partial<Week> = {}) => week({ minutes, peak: { minutes: 99, work: new Map() }, ...x });
  it('bis 10 % daneben zählt nicht, darüber −1 je Einheit', () => {
    expect(points(goal(40), [MO, min(20)], [DO, min(21)])).toBeCloseTo(0);
    expect(points(goal(40), [MO, min(16)], [DO, min(15)])).toBeCloseTo(-5 / 20);
    expect(points(goal(40), [MO, min(24)], [DO, min(25)])).toBeCloseTo(-5 / 20);
  });
  it('Gemachtes zählt mit; Verpasstes holt eine Einheit höchstens bis zum Anderthalbfachen nach', () => {
    // Soll 60 für drei Einheiten, zwei gemacht mit zusammen 20: 40 fehlen, eine Einheit soll höchstens 30 dauern.
    const w = goal(60, { units: [min(10), min(10)] });
    expect(points(w, [DO, min(30)])).toBeCloseTo(0);
    expect(points(w, [DO, min(40)])).toBeCloseTo(-4 / 20);
  });
});

describe('Sprünge, Abwechslung, Vorlieben', () => {
  it('bis 10 % über dem Meisten der letzten 30 Tage zählt nicht, ab dem 2,1-Fachen −1,5', () => {
    const w = week({ peak: { minutes: 20, work: new Map([['squat', 300]]) } });
    const at = (sec: number) => points(w, [MO, unit('a', { squat: sec })]);
    expect(at(330)).toBeCloseTo(0);
    expect(at(480)).toBeCloseTo(-1.5 * 0.5);
    expect(at(630)).toBeCloseTo(-1.5);
    expect(at(3000)).toBeCloseTo(-1.5);
    expect(points(w, [MO, unit('lang', {}, { minutes: 32 })])).toBeCloseTo(-1.5 * 0.5);
  });
  it('der erste kurze, mittlere und lange Teil bringt 0,5, jeder weitere halb so viel wie der davor', () => {
    const w = week({ durations: [0, 1, 0], peak: { minutes: 60, work: new Map() } });
    const at = (...minutes: number[]) =>
      points(w, ...minutes.map((m, i) => [[MO, DO, '2026-12-27'][i] ?? MO, unit(`${i}`, {}, { minutes: m })] as const));
    expect(at(9)).toBeCloseTo(0.5);
    expect(at(10)).toBeCloseTo(0.25);
    expect(at(20)).toBeCloseTo(0.25);
    expect(at(21)).toBeCloseTo(0.5);
    expect(at(5, 6, 7)).toBeCloseTo(0.5 + 0.25 + 0.125);
  });
  it('gleiche Übungen: je näher und je mehr davon, desto weniger Punkte, ab sieben Tagen nichts', () => {
    const u = (id: string, ...ex: string[]) => unit(id, {}, { exercises: new Set(ex) });
    const w = placed(MO, u('gemacht', 'Burpee', 'Row'));
    expect(points(w, [DO, u('a', 'Burpee')])).toBeCloseTo(-0.2 * (4 / 7));
    expect(points(w, [DO, u('a', 'Burpee', 'Run')])).toBeCloseTo(-0.1 * (4 / 7));
    expect(points(w, ['2026-12-28', u('a', 'Burpee')])).toBeCloseTo(0);
    // Freies Training hat keine Übungen.
    expect(points(placed(MO, u('frei')), [DO, u('a', 'Burpee')])).toBeCloseTo(0);
  });
  it('dasselbe Workout erst nach 21 Tagen ohne Abzug (E-219); Sterne und eigene', () => {
    const w = (date: string, stars?: number) => week({ times: new Map([['a', { date, ...(stars ? { stars } : {}) }]]) });
    expect(points(w('2026-12-14'), [MO, unit('a')])).toBeCloseTo(-0.4 * (2 / 3));
    expect(points(w('2026-12-01'), [MO, unit('a')])).toBeCloseTo(-0.4 / 21);
    expect(points(w('2026-11-30'), [MO, unit('a')])).toBeCloseTo(0);
    expect(points(w('2026-11-20'), [MO, unit('a')])).toBeCloseTo(0);
    expect(points(w('2026-11-20', 5), [MO, unit('a')])).toBeCloseTo(0.2);
    expect(points(w('2026-11-20', 1), [MO, unit('a')])).toBeCloseTo(-0.2);
    expect(points(week(), [MO, unit('a', {}, { own: true })])).toBeCloseTo(0.2);
  });
});

describe('Die Woche aus Verlauf, Plan und Zielen', () => {
  const none: CountedPatterns = { families: [], patterns: [], amounts: new Map(), work: new Map(), exercises: new Set(['x']) };
  const counted = (...patterns: Pattern[]): CountedPatterns => ({
    ...none,
    families: patterns.map(familyOf),
    patterns,
    amounts: new Map(patterns.map((p) => [p, { reps: 50, meters: 0, seconds: 0 }])),
    work: new Map(patterns.map((p) => [p, 400])),
  });
  const workout = (id: string): Workout => ({ id, name: id, modules: [] });
  const entry = (id: string, date: string, minutes = 10, rpe: number | undefined = 8) =>
    ({
      id: `${id}-${date}`,
      workoutId: id,
      date,
      endedAt: Date.parse(date),
      grossMs: minutes * 60_000,
      results: [],
      workout: workout(id),
      ...(rpe ? { review: { stars: 3, rpe: {}, extraReps: {}, sessionRpe: rpe } } : {}),
      v: 1,
    }) as HistoryEntry;
  const kinds: Record<string, CountedPatterns> = { squat: counted('squat'), push: counted('pushH'), beides: counted('pushH', 'pushV') };
  const src = (x: Partial<FitSources> = {}): FitSources => ({
    plans: [],
    history: [],
    today: MI,
    seconds: () => 900,
    rpe: () => undefined,
    easy: () => [],
    goals: () => undefined,
    count: { planned: (w) => kinds[w.id] ?? none, done: (e) => kinds[e.workoutId] ?? none },
    ...x,
  });

  it('ohne Ziele jedes Muster einmal; ein Wdh-Ziel allein steht für eine Einheit', () => {
    expect([...weekOf(MI, src()).goals.values()].every((g) => g.units === 1)).toBe(true);
    const goals = () => ({ week: MO, patterns: { push: { units: 0, reps: 100 }, pull: { units: 2 }, core: { units: 0 } }, v: 1 }) as const;
    expect([...weekOf(MI, src({ goals })).goals]).toEqual([
      ['push', { units: 1, reps: 100 }],
      ['pull', { units: 2 }],
    ]);
  });
  it('gemacht und noch geplant zählt, ein verpasster Plan nicht', () => {
    const plan = (date: string) => ({ id: date, date, workout: workout('push'), createdAt: 1, v: 1 }) as const;
    const w = weekOf(MI, src({ history: [entry('squat', MO), entry('squat', '2026-12-18')], plans: [plan(DI), plan(DO)] }));
    expect(w.placed.map((p) => [p.date, p.unit.id])).toEqual([
      ['2026-12-18', 'squat'],
      [MO, 'squat'],
      [DO, 'push'],
    ]);
    expect(w.units.map((u) => u.id)).toEqual(['squat', 'push']);
    // Ohne jede Gesamt-RPE rechnet Geplantes mit 7.
    expect(w.units[1]).toMatchObject({ minutes: 15, load: 105 });
    // Mittlere Dauer: Vorwoche und diese Woche, nicht die nächste.
    expect(w.durations).toEqual([0, 3, 0]);
    expect(weekOf(MI, src({ plans: [plan('2026-12-28')] })).durations).toEqual([0, 0, 0]);
  });
  it('lange nicht dran: Tage bis zum Wochenbeginn, je Richtung; diese Woche schon dabei zählt nicht mehr', () => {
    const w = weekOf(MI, src({ history: [entry('push', '2026-12-14'), entry('squat', MO), entry('squat', '2026-11-01')] }));
    expect(w.rested.get('pushH')).toBeCloseTo(0.5);
    expect(w.rested.get('pushV')).toBe(1);
    expect(w.rested.has('squat')).toBe(false);
  });
  it('gewohnt sind 20 min und 4 min je Muster oder das Meiste der letzten 30 Tage', () => {
    expect(weekOf(MI, src()).peak).toMatchObject({ minutes: 20 });
    expect(weekOf(MI, src()).peak.work.get('squat')).toBe(240);
    const w = weekOf(MI, src({ history: [entry('squat', '2026-11-23', 45), entry('push', '2026-11-22', 90)] }));
    expect(w.peak.minutes).toBe(45);
    expect([w.peak.work.get('squat'), w.peak.work.get('push')]).toEqual([400, 240]);
  });
  it('Soll: Minuten-Ziel, sonst übliche Belastung je Einheit, höchstens 15 % über dem eigenen Schnitt', () => {
    const goal = (x: object) => src({ goals: () => ({ week: MO, patterns: {}, v: 1, ...x }), history });
    // Zwei volle Wochen mit je zwei Einheiten zu 80: Schnitt 160.
    const history = ['2026-12-08', '2026-12-10', '2026-12-15', '2026-12-17'].map((d) => entry('squat', d));
    expect(weekOf(MI, goal({ minutes: 90 })).minutes).toBe(90);
    expect(weekOf(MI, goal({ minutes: 0 })).minutes).toBeUndefined();
    expect(weekOf(MI, goal({})).usual).toBe(80);
    expect(weekOf(MI, goal({})).load(1)).toBeCloseTo(80);
    expect(weekOf(MI, goal({})).load(3)).toBeCloseTo(1.15 * 160);
    expect(weekOf(MI, src({ history: history.slice(0, 2) })).load(3)).toBeUndefined();
  });
  it('freies Training ohne Mengen zählt als genug Arbeit; Push und Pull zählen beide Richtungen zusammen', () => {
    const real = patternCounter([] as Exercise[]);
    const free = { ...entry('frei', MO), patterns: ['squat', 'pushH'] } as HistoryEntry;
    const [u] = weekOf(MI, src({ history: [free], count: real })).units;
    expect([...(u?.work ?? [])]).toEqual([
      ['squat', { sec: 180, reps: 0 }],
      ['push', { sec: 180, reps: 0 }],
    ]);
    expect(weekOf(MI, src({ history: [entry('beides', MO)] })).units[0]?.work.get('push')).toEqual({ sec: 800, reps: 100 });
  });
});

describe('Spezifikation und Code nennen dieselben Zahlen (E-220)', () => {
  const spec = readFileSync('docs/spezifikation/heute.md', 'utf8');
  const rows = new Map([...spec.matchAll(/^\| \*\*(.+?)\*\* \| (.+) \|$/gm)].map(([, name = '', text = '']) => [name, text]));
  // Fehlt hier ein neuer Teil der Punkte, meldet es die Typprüfung.
  const points: Record<keyof typeof POINTS, readonly [row: string, sign: string]> = {
    present: ['Fehlende Muster', ''],
    rested: ['Lange nicht dran', '+'],
    sameNextDay: ['Erholung je Muster', '−'],
    sameAfterNext: ['Erholung je Muster', '−'],
    hardDays: ['Erholung insgesamt', '−'],
    volume: ['Umfang der Woche', '−'],
    jump: ['Sprünge', '−'],
    duration: ['Zeitbereiche', '+'],
    sameExercises: ['Andere Übungen', '−'],
    again: ['Nicht zu früh wieder', '−'],
    star: ['Vorlieben', '±'],
    own: ['Vorlieben', '+'],
  };
  it('Punkte', () => {
    for (const [k, [row, sign]] of Object.entries(points) as [keyof typeof POINTS, readonly [string, string]][])
      expect(` ${rows.get(row)} `, k).toMatch(new RegExp(`[ (]${sign.replace('+', '\\+')}${String(POINTS[k]).replace('.', ',')}(?!,?\\d)`));
    expect(new Set(Object.values(points).map(([row]) => row))).toEqual(new Set(rows.keys()));
  });
  it('Grenzen', () => {
    const percent = (x: number) => `${Math.round(100 * x)} %`;
    expect(rows.get('Fehlende Muster')).toContain(`bis ${ENOUGH_SEC / 60} min`);
    expect(rows.get('Lange nicht dran')).toContain(`ab ${RESTED_DAYS} Tagen`);
    expect(rows.get('Erholung insgesamt')).toContain('der letzten zehn, ab drei');
    expect(USUAL).toEqual({ most: 10, least: 3 });
    expect(rows.get('Umfang der Woche')).toContain(`Mehr als ${percent(VOLUME_SLACK)} neben`);
    expect(rows.get('Umfang der Woche')).toContain(`höchstens ${percent(MAX_RISE - 1)} über`);
    expect(rows.get('Umfang der Woche')).toContain('bis zum Anderthalbfachen');
    expect(CATCH_UP).toBe(1.5);
    expect(rows.get('Sprünge')).toContain(`Mehr als ${percent(PEAK.free - 1)} über`);
    expect(rows.get('Sprünge')).toContain(`der letzten ${PEAK.days} Tage`);
    expect(rows.get('Sprünge')).toContain(`${PEAK.minutes} min und ${PEAK.sec / 60} min`);
    expect(rows.get('Nicht zu früh wieder')).toContain(`weniger als ${AGAIN_DAYS} Tagen`);
    expect(spec).toContain(`Ohne Gesamt-RPE rechnet die App hier mit ${DEFAULT_RPE}.`);
  });
});
