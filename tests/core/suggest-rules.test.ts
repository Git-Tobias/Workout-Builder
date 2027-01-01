// Was bei den Vorschlägen immer gilt (E-220, P-35): die Regeln R-xx aus docs/spezifikation/heute.md, geprüft an zufälligen
// Kalendern mit allem, was die App kennt. Gründlicher: RANDOM_WEEKS=5000 npx vitest run tests/core/suggest-rules.test.ts
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { addDays, weekdayIndex, weekStart } from '../../src/core/calendar/dates';
import { type Suggestion, suggestDay, suggestWeek } from '../../src/core/calendar/suggest';
import type { CountedPatterns } from '../../src/core/calendar/week';
import { feasibleAt } from '../../src/core/equipment/location';
import { familyOf, PATTERN_FAMILIES, PATTERNS, type PatternFamily } from '../../src/core/library/exercise';
import type { Workout } from '../../src/core/timer/model';
import { mainModules } from '../../src/core/workout/edit';
import type { HistoryEntry } from '../../src/core/workout/history';
import { type PlannedWorkout, planWorkout } from '../../src/core/workout/plan';
import { type Life, weekMaker } from './random-week';

const RUNS = Number(process.env.RANDOM_WEEKS ?? 150);
const maker = weekMaker(Number(process.env.RANDOM_SEED ?? 20_261_225));
const lives = Array.from({ length: RUNS }, maker.randomLife);

/** Nur Warm-up und Cool-down, auch mit Pausen, zählt nicht (E-338). */
function counts({ workout }: { readonly workout: Workout }): boolean {
  const roles = new Set(workout.modules.map((m) => m.role));
  const easy = [roles.delete('Warm-up'), roles.delete('Cool-down')].includes(true);
  roles.delete('Pause');
  return !easy || roles.size > 0;
}
/** Was in der Woche von `date` zählt, unabhängig von der App nachgerechnet; `busy` sind die Tage, an denen etwas davon liegt. */
function counted(life: Life, date: string) {
  const [from, to] = [weekStart(date), addDays(weekStart(date), 6)];
  const inWeek = (x: { readonly date: string }) => x.date >= from && x.date <= to;
  const made = life.history.filter(inWeek);
  const kept = new Set(life.history.map((h) => h.planId));
  const open = life.plans.filter((p) => inWeek(p) && p.date >= life.today && !kept.has(p.id));
  const [done, planned] = [made.filter(counts), open.filter(counts)];
  const busy = new Set([...done, ...planned].map((x) => x.date));
  return { done, planned, busy, all: [...done, ...planned], goal: life.goals.find((g) => g.week === from) };
}
/** Minuten von Gemachtem: Eine eingetragene Zeit bei For Time ersetzt die gemessene (E-257). */
const minutesOf = (h: HistoryEntry) => {
  const own = h.workout.modules.map((m, i) => (m.format.kind === 'forTime' && !h.logged ? h.review?.times?.[i] : undefined));
  return (h.grossMs + h.results.reduce((n, r) => n + (own[r.moduleIndex] ?? r.endMs - r.startMs) - (r.endMs - r.startMs), 0)) / 60_000;
};
const last = (life: Life, id: string) => life.history.filter((h) => h.workoutId === id).sort((a, b) => b.endedAt - a.endedAt);
/** Was in der Woche von `date` zur Wahl steht, ohne Ort und Dauer. */
function allowed(life: Life, date: string) {
  const here = new Set(counted(life, date).all.map((x) => ('workoutId' in x ? x.workoutId : x.workout.id)));
  return life.items.filter(({ workout }) => {
    const again = last(life, workout.id).find((h) => h.review?.again !== undefined)?.review?.again;
    return mainModules(workout).some((m) => m.entries.length) && !here.has(workout.id) && again !== false;
  });
}
/** Soll je Muster wie in der Spezifikation: Wdh allein stehen für eine Einheit, ohne Musterziele zählt jedes einmal. */
function want(life: Life): Map<PatternFamily, { units: number; reps: number }> {
  const set = Object.entries(counted(life, life.date).goal?.patterns ?? {})
    .map(([f, g]) => [f as PatternFamily, { units: g.units || (g.reps ? 1 : 0), reps: g.reps ?? 0 }] as const)
    .filter(([, g]) => g.units);
  const all = set.length ? set : PATTERN_FAMILIES.map((f) => [f, { units: 1, reps: 0 }] as const);
  const resting = pausedAt(life, addDays(weekStart(life.date), 6));
  return new Map(all.filter(([f]) => !PATTERNS.filter((p) => familyOf(p) === f).every((p) => resting.has(p))));
}
/** Kennungen aller Muster und Übungen, die an diesem Tag pausiert sind (E-286). */
const pausedAt = (life: Life, day: string): ReadonlySet<string> =>
  new Set(life.pauses.filter((p) => p.from <= day && day <= (p.until ?? day)).map((p) => p.id));
const countOf = (x: HistoryEntry | PlannedWorkout) => ('workoutId' in x ? maker.count.done(x) : maker.count.planned(x.workout));
const repsIn = (c: CountedPatterns, f: PatternFamily) => [...c.amounts].reduce((n, [p, a]) => (familyOf(p) === f ? n + a.reps : n), 0);
/** Was mit diesen Vorschlägen noch fehlt: Einheiten je Muster, Wdh und Minuten als Anteil, wenn mehr als ein Zehntel fehlt. */
function short(life: Life, picks: readonly Suggestion[]): number {
  const { all, done, planned, goal } = counted(life, life.date);
  const counts = [...all.map(countOf), ...picks.map((s) => maker.count.planned(s.item.workout))];
  const share = (have: number, goal: number) => (goal && have < 0.9 * goal ? 1 - have / goal : 0);
  const minutes =
    done.reduce((n, h) => n + minutesOf(h), 0) +
    [...planned.map((p) => p.workout), ...picks.map((s) => s.item.workout)].reduce((n, w) => n + maker.seconds(w) / 60, 0);
  return [...want(life)].reduce(
    (n, [f, g]) =>
      n +
      Math.max(0, g.units - counts.filter((c) => c.families.includes(f)).length) +
      share(
        counts.reduce((r, c) => r + repsIn(c, f), 0),
        g.reps,
      ),
    share(minutes, goal?.minutes ?? 0),
  );
}
/** Arbeitszeit je Muster; unbekannte Mengen gelten als genug. */
const secIn = (c: CountedPatterns, f: PatternFamily) =>
  c.patterns.filter((p) => familyOf(p) === f).reduce((n, p) => n + (c.work.get(p) ?? 180), 0);
const enough = (c: CountedPatterns, f: PatternFamily) => Math.min(1, secIn(c, f) / 180);
/** Pläne der Nachbarwochen, die noch zählen. */
const nextWeeks = (life: Life) => [-7, 7].flatMap((d) => counted(life, addDays(life.date, d)).planned);
/** Die Nummern der Regeln in einem Text. */
const rulesIn = (path: string) => new Set(readFileSync(path, 'utf8').match(/(?<=^\| |'|; )R-\d\d/gm));
const names = (list: readonly Suggestion[]) => list.map((s) => s.item.workout.id);
const plain = (m: ReadonlyMap<string, Suggestion>) => [...m].map(([d, { item, ...s }]) => [d, item.workout.id, s]);
const planOf = (life: Life) => {
  const { src, wish } = maker.sourcesOf(life);
  return { src, wish, map: suggestWeek(life.date, wish, src) };
};
/** Jede Regel an jedem Kalender; schlägt etwas fehl, steht die Nummer dabei. */
const each = (check: (life: Life) => void) => () => {
  for (const [i, life] of lives.entries()) {
    try {
      check(life);
    } catch (e) {
      throw new Error(`Kalender ${i}: ${e instanceof Error ? e.message : e}`, { cause: e });
    }
  }
};

it('jede Regel der Spezifikation hat hier ihren Test', () => {
  const spec = rulesIn('docs/spezifikation/heute.md');
  expect(spec.size).toBeGreaterThan(0);
  expect(rulesIn('tests/core/suggest-rules.test.ts')).toEqual(spec);
});

describe('Vorschläge der Woche', () => {
  it(
    'R-01 nur Vorhandenes, kurz genug und machbar; R-02 nichts aus dieser Woche, kein Nein, keines zweimal',
    each((life) => {
      const { map } = planOf(life);
      const ids = names([...map.values()]);
      expect(new Set(ids).size).toBe(ids.length);
      const ok = new Set(allowed(life, life.date).map((x) => x.workout.id));
      const places = life.places.filter((p) => p.gear.length);
      for (const { item } of map.values()) {
        expect(ok.has(item.workout.id)).toBe(true);
        if (life.settings.suggestMinutes) expect(Math.round(item.sec / 60)).toBeLessThanOrEqual(life.settings.suggestMinutes); // B-192
        const home = places.filter((p) => p.id === item.workout.place);
        const at = home.length ? home : places;
        expect(!at.length || at.some((p) => feasibleAt(item.needs, p))).toBe(true);
      }
    }),
  );
  it(
    'R-03 nur an freien, gewählten Tagen ab heute',
    each((life) => {
      const { map } = planOf(life);
      const { busy } = counted(life, life.date);
      for (const day of map.keys()) {
        expect(weekStart(day)).toBe(weekStart(life.date));
        expect(day >= life.today && !busy.has(day)).toBe(true);
        expect(life.settings.suggestDays).toContain(weekdayIndex(day));
      }
    }),
  );
  it(
    'R-04 das Wochenziel wird ganz verplant, außer Tage oder Workouts reichen nicht',
    each((life) => {
      const { map, src, wish } = planOf(life);
      const { all, goal } = counted(life, life.date);
      const most = Math.min(wish.free.length, allowed({ ...life, items: src.pool }, life.date).length);
      if (life.settings.suggestMode === 'free') expect(map.size).toBe(most);
      else if (goal?.units) expect(map.size).toBe(Math.min(most, Math.max(0, goal.units - all.length)));
      else expect(map.size).toBeLessThanOrEqual(most);
    }),
  );
  it(
    'R-05 ohne Einheiten-Ziel so viele, bis Muster, Wdh und Minuten erreicht sind oder mehr Tage nichts davon voranbringen (B-172)',
    each((life) => {
      const { map, src, wish } = planOf(life);
      if (wish.count !== undefined) return;
      const left = (count: number) => short(life, [...suggestWeek(life.date, { ...wish, count }, src).values()]);
      const now = short(life, [...map.values()]);
      const goals = Object.values(counted(life, life.date).goal?.patterns ?? {});
      const last = goals.some((g) => g.units || g.reps) ? wish.free.length : map.size + 1;
      for (let n = 0; n < map.size; n++) expect(left(n)).toBeGreaterThan(now);
      if (now > 0) for (let n = map.size + 1; n <= last; n++) expect(left(n)).toBeGreaterThanOrEqual(now - 1e-9);
    }),
  );
  it(
    'R-06 jeder Grund stimmt, nachgerechnet; keiner fehlt',
    each((life) => {
      const { map } = planOf(life);
      const all = [...life.history, ...counted(life, life.date).planned, ...nextWeeks(life)];
      const { all: here } = counted(life, life.date);
      const before: CountedPatterns[] = here.map(countOf);
      const recent = life.history.filter((h) => counts(h) && h.date <= life.today && h.date >= addDays(life.today, -30));
      const peak = (f: PatternFamily) => Math.max(240, ...recent.map((h) => secIn(countOf(h), f)));
      const longest = Math.max(20, ...recent.map(minutesOf));
      for (const [day, s] of map) {
        const { workout } = s.item;
        const c = maker.count.planned(workout);
        const left = (f: PatternFamily) => (want(life).get(f)?.units ?? 0) - before.filter((b) => b.families.includes(f)).length;
        const repsLeft = (f: PatternFamily) => (want(life).get(f)?.reps ?? 0) - before.reduce((n, b) => n + repsIn(b, f), 0);
        expect([...s.open].sort()).toEqual(c.families.filter((f) => left(f) > 0).sort());
        expect(s.reps.map((r) => [r.family, r.missing]).sort()).toEqual(
          c.families
            .filter((f) => left(f) <= 0 && repsIn(c, f) > 0 && Math.round(repsLeft(f)) > 0)
            .map((f) => [f, Math.round(repsLeft(f))])
            .sort(),
        );
        const beside = (step: number) => [
          ...all.filter((x) => x.date === addDays(day, step)).map(countOf),
          ...[...map].filter(([d]) => d === addDays(day, step)).map(([, x]) => maker.count.planned(x.item.workout)),
        ];
        const near = ([-1, 1] as const).flatMap((step) =>
          c.families
            .filter((f) => beside(step).some((b) => b.families.includes(f) && enough(c, f) * enough(b, f) >= 0.25))
            .map((f) => `${step < 0 ? 'before' : 'after'} ${f}`),
        );
        expect(s.near.map((n) => `${n.side} ${n.family}`).sort()).toEqual(near.sort());
        const ratios = [maker.seconds(workout) / 60 / longest, ...c.families.map((f) => secIn(c, f) / peak(f))];
        expect(s.jump !== undefined).toBe(Math.max(...ratios) >= 1.5);
        expect(s.last).toBe(last(life, workout.id)[0]?.date);
        before.push(c);
      }
    }),
  );
  it(
    'R-07 die Reihenfolge der Daten ist egal',
    each((life) => {
      const mixed = {
        ...life,
        history: maker.shuffled(life.history),
        plans: maker.shuffled(life.plans),
        goals: maker.shuffled(life.goals),
        pauses: maker.shuffled(life.pauses),
      };
      expect(plain(planOf(mixed).map)).toEqual(plain(planOf(life).map));
    }),
  );
  it(
    'R-08 um ganze Wochen verschoben kommt dasselbe heraus, auch über Jahreswechsel, Schalttag und Zeitumstellung',
    each((life) => {
      const by = 7 * 53;
      const to = <T extends { readonly date: string }>(x: T): T => ({ ...x, date: addDays(x.date, by) });
      const later: Life = {
        ...life,
        today: addDays(life.today, by),
        date: addDays(life.date, by),
        plans: life.plans.map(to),
        history: life.history.map(to),
        goals: life.goals.map((g) => ({ ...g, week: addDays(g.week, by) })),
        pauses: life.pauses.map((p) => ({ ...p, from: addDays(p.from, by), ...(p.until ? { until: addDays(p.until, by) } : {}) })),
      };
      const back = [...planOf(later).map].map(
        ([d, s]) => [addDays(d, -by), { ...s, ...(s.last ? { last: addDays(s.last, -by) } : {}) }] as const,
      );
      expect(plain(new Map(back))).toEqual(plain(planOf(life).map));
    }),
  );
  it(
    'R-09 zählt nie: Name der ATP-Woche, Name des Workouts, Gewichte, Spaß, Reiz, Ablauf, Skalierung und Notiz',
    each((all) => {
      // Ohne Orte, denn ob ein Gewicht da ist, entscheidet zu Recht mit, was machbar ist.
      const life: Life = { ...all, places: [] };
      const renamed = (w: Workout): Workout => ({ ...JSON.parse(JSON.stringify(w).replace(/"kg":[\d.]+/g, '"kg":7')), name: 'Taper' });
      const other: Life = {
        ...life,
        items: life.items.map((x) => ({ ...x, workout: renamed(x.workout) })),
        plans: life.plans.map((p) => ({ ...p, workout: renamed(p.workout) })),
        history: life.history.map(({ review, ...h }) => {
          const { fun: _f, stimulus: _s, flow: _l, scale: _c, note: _n, ...rest } = review ?? { rpe: {}, extraReps: {} };
          return { ...h, workout: renamed(h.workout), ...(review ? { review: rest } : {}) };
        }),
        goals: life.goals.map((g) => ({ ...g, atp: 'Peak · W9 · Taper' })),
      };
      expect(plain(planOf(other).map)).toEqual(plain(planOf(life).map));
    }),
  );
  it(
    'R-10 nach „Einplanen“ bleiben die anderen Tage stehen; ist alles eingeplant, kommt nichts mehr dazu',
    each((life) => {
      const { map, wish } = planOf(life);
      if (wish.count === undefined || !map.size) return;
      const put = (days: readonly (readonly [string, Suggestion])[]): Life => ({
        ...life,
        plans: [...life.plans, ...days.map(([d, s], i) => planWorkout(s.item.workout, d, `neu${i}`, 1e7 + i))],
      });
      const [one, ...others] = maker.shuffled([...map]);
      if (one) expect([...planOf(put([one])).map.keys()]).toEqual(others.map(([d]) => d).sort());
      expect(planOf(put([...map])).map.size).toBe(0);
    }),
  );
});

describe('Pausiertes (E-286)', () => {
  it(
    'R-13 nichts mit einer pausierten Übung, kein pausiertes Muster als offen',
    each((life) => {
      const { map, src } = planOf(life);
      const [, day = ''] = [weekStart(life.date), life.today].sort();
      const resting = pausedAt(life, day);
      const used = [...map.values()].map((s) => s.item).concat(src.pool);
      for (const { exercises } of used) for (const e of exercises) expect([e.id, ...e.patterns].filter((x) => resting.has(x))).toEqual([]);
      for (const s of map.values()) for (const f of s.open) expect(want(life).has(f)).toBe(true);
    }),
  );
});

describe('Nur Warm-up und Cool-down (E-339)', () => {
  it(
    'R-14 ändert an keinem Vorschlag etwas, gemacht oder geplant',
    each((all) => {
      const without: Life = { ...all, history: all.history.filter(counts), plans: all.plans.filter(counts) };
      const from = all.items.find((x) => x.workout.modules.some((m) => m.entries.length))?.workout;
      const [made] = all.history;
      if (!from || !made) return;
      const warm: Workout = {
        ...from,
        id: 'warm',
        modules: from.modules.filter((m) => m.entries.length).map((m) => ({ ...m, role: 'Warm-up' })),
      };
      const { planId: _, ...entry } = made;
      const life: Life = {
        ...all,
        history: [
          ...all.history,
          ...[0, -1, -9].map((n) => ({ ...entry, id: `w${n}`, workoutId: 'warm', workout: warm, date: addDays(all.today, n) })),
        ],
        plans: [...all.plans, ...[0, 1, 2, 8].map((n) => planWorkout(warm, addDays(all.today, n), `w${n}`, n))],
      };
      const [a, b] = [planOf(life), planOf(without)];
      expect(plain(a.map)).toEqual(plain(b.map));
      const day = (x: typeof a) => suggestDay(all.today, x.src.pool, x.wish, x.src).map(({ item, ...s }) => [item.workout.id, s]);
      expect(day(a)).toEqual(day(b));
    }),
  );
});

describe('Ein Tag', () => {
  it(
    'R-11 jedes erlaubte Workout steht genau einmal da (B-171)',
    each((life) => {
      const { src, wish } = maker.sourcesOf(life);
      for (const items of [src.pool, life.items.slice(0, 1), life.items]) {
        const shown = suggestDay(life.date, items, wish, src);
        expect(names(shown).sort()).toEqual(
          allowed({ ...life, items }, life.date)
            .map((x) => x.workout.id)
            .sort(),
        );
      }
    }),
  );
  it(
    'R-12 Heute steht oben, was Planen für den Tag vorschlägt',
    each((life) => {
      const { map, src, wish } = planOf(life);
      const [first] = map;
      if (first) expect(suggestDay(first[0], src.pool, wish, src)[0]?.item.workout.id).toBe(first[1].item.workout.id);
    }),
  );
});
