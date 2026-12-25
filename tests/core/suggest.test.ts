// „Was passt heute?“ und Vorschläge in Planen (E-063, E-217), Sätze aus docs/spezifikation/heute.md und kalender.md.
import { describe, expect, it } from 'vitest';
import { doable, type LastTime, lastTimes, nearDays, rank, suggestWeek, type WeekSituation } from '../../src/core/calendar/suggest';
import type { Gear, Location } from '../../src/core/equipment/location';
import type { PatternFamily } from '../../src/core/library/exercise';
import type { LibraryWorkout, WorkoutSource } from '../../src/core/workout/find';
import type { HistoryEntry } from '../../src/core/workout/history';

const item = (
  id: string,
  families: PatternFamily[],
  source: WorkoutSource = 'own',
  extra: Partial<LibraryWorkout> = {},
): LibraryWorkout => ({
  workout: { id, name: id, modules: [] },
  source,
  sec: 600,
  families,
  focus: [],
  equip: [],
  words: [],
  needs: [],
  ...extra,
});
const NEVER = new Map<string, LastTime>();
const ids = (xs: readonly { item: LibraryWorkout }[]) => xs.map((x) => x.item.workout.id);
const now = (open: PatternFamily[], near: PatternFamily[] = [], skip: string[] = []) => ({
  open: new Set(open),
  near: near.map((family) => ({ side: 'before' as const, family })),
  skip: new Set(skip),
});

describe('Reihenfolge der Vorschläge', () => {
  it('erst offene Muster, dann ohne das Hauptmuster von gestern, dann eigene, dann mehr offene Muster', () => {
    const items = [
      item('nichts offen', ['core']),
      item('gestern', ['squat', 'push', 'pull']),
      item('Katalog', ['push', 'pull', 'hinge'], 'girls'),
      item('eins', ['push']),
      item('zwei', ['push', 'pull']),
    ];
    const r = rank(items, now(['push', 'pull', 'hinge'], ['squat']), NEVER);
    expect(ids(r)).toEqual(['zwei', 'eins', 'Katalog', 'gestern', 'nichts offen']);
    expect(r[3]).toMatchObject({ open: ['push', 'pull'], near: [{ side: 'before', family: 'squat' }] });
  });
  it('bei gleichen Mustern bessere Sterne, ohne Sterne wie drei, dann länger her', () => {
    const items = ['vier', 'neulich', 'nie', 'lange her', 'zwei'].map((id) => item(id, ['push']));
    const times = new Map<string, LastTime>([
      ['vier', { date: '2026-12-20', stars: 4 }],
      ['neulich', { date: '2026-12-19' }],
      ['lange her', { date: '2026-12-01', stars: 3 }],
      ['zwei', { date: '2026-11-01', stars: 2 }],
    ]);
    expect(ids(rank(items, now(['push']), times))).toEqual(['vier', 'nie', 'lange her', 'neulich', 'zwei']);
  });
  it('nicht dabei: schon in dieser Woche oder „Wieder machen?“ Nein', () => {
    const items = ['schon', 'nein', 'ja'].map((id) => item(id, ['push']));
    const times = new Map<string, LastTime>([['nein', { date: '2026-12-01', again: false }]]);
    expect(ids(rank(items, now(['push'], [], ['schon']), times))).toEqual(['ja']);
  });
  it('vom letzten Mal zählen Datum und die letzte Bewertung, egal wie der Verlauf sortiert ist', () => {
    const e = (date: string, review?: HistoryEntry['review']) =>
      ({ workoutId: 'w', date, endedAt: Date.parse(date), ...(review ? { review } : {}) }) as HistoryEntry;
    const review = (stars: number, again?: boolean) => ({ stars, rpe: {}, extraReps: {}, ...(again === undefined ? {} : { again }) });
    const h = [e('2026-12-10'), e('2026-12-05', review(5, true)), e('2026-12-01', review(1, false))];
    expect(lastTimes(h).get('w')).toEqual({ date: '2026-12-10', stars: 5, again: true });
  });
});

describe('Machbar', () => {
  const place = (id: string, types: Gear['type'][]): Location => ({
    id,
    name: id,
    sets: [],
    gear: types.map((type) => ({ id: type, type, icon: 'barbell', count: 1, load: { kind: 'none' }, rounding: 'down' })),
    rules: [],
    v: 3,
  });
  const bar = item('bar', ['hinge'], 'own', { needs: [{ equipment: 'barbell' }] });
  const [home, box, empty] = [place('home', []), place('box', ['barbell']), place('leer', [])];
  it('gewählter Ort zählt immer, auch ohne Equipment', () => {
    expect(doable(bar, [home, box], home)).toBe(false);
    expect(doable(bar, [home, box], box)).toBe(true);
  });
  it('ohne Wahl am Ort des Workouts, sonst irgendwo; ohne Orte mit Equipment ist alles machbar', () => {
    const hall = place('halle', ['kettlebell']);
    expect(doable(bar, [], undefined)).toBe(true);
    expect(doable(bar, [empty])).toBe(true);
    expect(doable(bar, [hall])).toBe(false);
    expect(doable(bar, [hall, box])).toBe(true);
    expect(doable({ ...bar, workout: { ...bar.workout, place: 'halle' } }, [hall, box])).toBe(false);
  });
});

describe('Vorschläge an freien Tagen', () => {
  // Woche 52: Mo 21. bis So 27. Dezember 2026, heute Mi 23.; Di gemacht, Sa geplant.
  const FREE = ['2026-12-23', '2026-12-24', '2026-12-25', '2026-12-27'];
  const items = [item('a', ['hinge', 'push']), item('b', ['pull']), item('c', ['squat', 'pull']), item('d', ['core'])];
  const week = (x: Partial<WeekSituation>): WeekSituation => ({
    free: FREE,
    taken: ['2026-12-22', '2026-12-26'],
    open: new Map(),
    main: (d) => (d === '2026-12-22' ? ['squat'] : []),
    skip: new Set(),
    ...x,
  });
  const plan = (x: Partial<WeekSituation>) => [...suggestWeek(items, week(x), NEVER)].map(([d, s]) => [d.slice(-2), s.item.workout.id]);

  it('so viele wie gewünscht, möglichst weit verteilt, das beste Workout zuerst, keines zweimal', () => {
    // Do 24. liegt zwei Tage von Di und Sa entfernt, alle anderen freien Tage einen.
    const open = new Map<PatternFamily, number>([
      ['hinge', 1],
      ['push', 1],
      ['pull', 1],
    ]);
    expect(plan({ count: 1, open })).toEqual([['24', 'a']]);
    expect(plan({ count: 2, open })).toEqual([
      ['24', 'a'],
      ['27', 'b'],
    ]);
    expect(plan({ count: 0, open })).toEqual([]);
  });
  it('leere Woche: gleichmäßig verteilt, je nach Zahl der Einheiten', () => {
    const free = ['14', '15', '16', '17', '18', '19', '20'].map((d) => `2026-12-${d}`);
    const many = free.map((d) => item(d, ['push']));
    const days = (count: number) => [...suggestWeek(many, week({ free, taken: [], count }), NEVER).keys()].map((d) => d.slice(-2));
    expect(days(1)).toEqual(['14']);
    expect(days(2)).toEqual(['14', '20']);
    expect(days(3)).toEqual(['14', '17', '20']);
    expect(days(4)).toEqual(['14', '16', '18', '20']);
    expect(days(7)).toHaveLength(7);
  });
  it('gibt es weniger Workouts als gewünscht, verteilt sich der Rest über die ganze Woche (B-170)', () => {
    const free = ['14', '15', '16', '17', '18', '19', '20'].map((d) => `2026-12-${d}`);
    const two = suggestWeek(items.slice(0, 2), week({ free, taken: [], count: 7 }), NEVER);
    expect([...two.keys()]).toEqual(['2026-12-14', '2026-12-20']);
  });
  it('was ein Vorschlag abdeckt, ist für den nächsten nicht mehr offen, außer es fehlen zwei Einheiten', () => {
    const second = (n: number) => suggestWeek(items, week({ count: 2, open: new Map([['pull', n]]) }), NEVER).get('2026-12-27');
    expect(second(1)?.open).toEqual([]);
    expect(second(2)?.open).toEqual(['pull']);
  });
  it('ohne Zahl, bis jedes offene Muster dabei ist, auch wenn eines nirgends vorkommt', () => {
    expect(
      plan({
        open: new Map([
          ['hinge', 1],
          ['core', 1],
        ]),
      }),
    ).toHaveLength(2);
    expect(plan({ open: new Map([['carry', 1]]) })).toEqual([]);
    expect(plan({})).toEqual([]);
  });
  it('an jedem freien Tag, höchstens so viele wie Workouts', () => {
    expect(plan({ count: 4 })).toHaveLength(4);
    expect(plan({ count: 9 })).toHaveLength(4);
    expect(suggestWeek(items.slice(0, 1), week({ count: 4 }), NEVER).size).toBe(1);
  });
  it('ein leerer Kalender beginnt am ersten freien Tag, der letzte liegt am weitesten weg', () => {
    expect(plan({ taken: [], count: 2 }).map(([d]) => d)).toEqual(['23', '27']);
  });
  it('Vorschläge sind füreinander Nachbartage', () => {
    const only = ['2026-12-24', '2026-12-25'];
    const twins = [item('x', ['pull', 'push']), item('y', ['pull', 'hinge']), item('z', ['push', 'hinge'])];
    const s = suggestWeek(
      twins,
      week({
        free: only,
        taken: [],
        count: 2,
        open: new Map([
          ['pull', 2],
          ['push', 1],
          ['hinge', 1],
        ]),
      }),
      NEVER,
    );
    expect(ids([...s.values()])).toEqual(['x', 'z']);
  });
  it('Hauptmuster der Nachbartage je einmal', () => {
    expect(nearDays('2026-12-23', (d) => (d === '2026-12-22' ? ['squat', 'squat'] : d === '2026-12-24' ? ['pull'] : ['core']))).toEqual([
      { side: 'before', family: 'squat' },
      { side: 'after', family: 'pull' },
    ]);
  });
});
