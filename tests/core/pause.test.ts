import { describe, expect, it } from 'vitest';
import { aimsOf, emptyGoals, openCounts, patternGoals, type WeekGoals } from '../../src/core/calendar/goals';
import { pausesFor } from '../../src/core/calendar/suggest';
import type { Pattern } from '../../src/core/library/exercise';
import {
  familyPause,
  news,
  type Pause,
  parsePauses,
  pause,
  pausedFamilies,
  pausedOn,
  pauseOf,
  restore,
  resume,
  settle,
  type Target,
} from '../../src/core/library/pause';

// Übungen und Muster pausieren (E-286), Sätze aus docs/spezifikation/profil.md „Pausieren“. Heute ist Mo 28. Dezember 2026.
const TODAY = '2026-12-28';
const pushV: Target = { kind: 'pattern', id: 'pushV' };
const swing: Target = { kind: 'exercise', id: 'swing' };
const running = (target: Target, from = TODAY, until?: string): Pause => ({ ...target, from, ...(until ? { until } : {}) });
const pattern = (id: Pattern, until?: string): Pause => running({ kind: 'pattern', id }, TODAY, until);

describe('Dauer', () => {
  it('„bis 3. Jan“ ist der letzte pausierte Tag, am 4. ist alles von selbst wieder aktiv', () => {
    const all = pause([], pushV, '2027-01-03', TODAY);
    expect(all).toEqual([running(pushV, TODAY, '2027-01-03')]);
    expect(pausedOn('2026-12-27', all)).toEqual([]);
    expect(pausedOn(TODAY, all)).toEqual(all);
    expect(pausedOn('2027-01-03', all)).toEqual(all);
    expect(pausedOn('2027-01-04', all)).toEqual([]);
  });
  it('ohne Enddatum läuft sie, bis man sie beendet', () => {
    expect(pausedOn('2030-01-01', pause([], swing, undefined, TODAY))).toHaveLength(1);
  });
  it('eine neue Dauer behält den ersten Tag, auch ohne Enddatum', () => {
    const all = [running(pushV, '2026-12-20', '2026-12-30'), running(swing)];
    expect(pause(all, pushV, '2027-01-10', TODAY)).toEqual([running(swing), running(pushV, '2026-12-20', '2027-01-10')]);
    expect(pause(all, pushV, undefined, TODAY)).toEqual([running(swing), running(pushV, '2026-12-20')]);
  });
  it('Muster und Übung mit gleicher Kennung sind verschieden', () => {
    const squat: Target = { kind: 'exercise', id: 'squat' };
    const all = pause([pattern('squat')], squat, undefined, TODAY);
    expect(all).toHaveLength(2);
    expect(resume(all, squat, TODAY)).toEqual([pattern('squat')]);
  });
});

describe('Aktivieren', () => {
  it('beendet die Pause mit gestern, vergangene Tage bleiben pausiert', () => {
    const all = resume([running(pushV, '2026-12-01')], pushV, TODAY);
    expect(pausedOn('2026-12-27', all)).toHaveLength(1);
    expect(pausedOn(TODAY, all)).toEqual([]);
  });
  it('eine Pause von heute gab es dann nie; Vergangenes und anderes bleibt', () => {
    const others = [running(pushV, '2026-11-01', '2026-11-08'), running(swing)];
    expect(resume([...others, running(pushV)], pushV, TODAY)).toEqual(others);
  });
  it('Rückgängig stellt nur diese Übung bzw. dieses Muster wieder her', () => {
    const before = [running(pushV, '2026-12-01'), running(swing)];
    const after = resume(resume(before, pushV, TODAY), swing, TODAY);
    expect(restore(after, pushV, before)).toEqual([running(pushV, '2026-12-01')]);
    expect(restore(pause([], swing, undefined, TODAY), swing, [])).toEqual([]);
  });
});

describe('Warum eine Übung pausiert ist', () => {
  const dip = { id: 'dip', patterns: ['pushV', 'core'] as Pattern[] };
  it('sobald eines ihrer Muster pausiert ist, es gilt die längste Pause', () => {
    expect(pauseOf(dip, [])).toBeUndefined();
    expect(pauseOf(dip, [pattern('pushH')])).toBeUndefined();
    expect(pauseOf(dip, [pattern('pushV', '2027-01-03'), pattern('core', '2027-01-10')])?.id).toBe('core');
    expect(pauseOf(dip, [pattern('pushV'), pattern('core', '2027-01-10')])?.id).toBe('pushV');
  });
  it('enden mehrere zugleich, gilt ihr erstes Muster, egal was zuerst pausiert wurde', () => {
    const [a, b] = [pattern('pushV'), pattern('core')];
    expect(pauseOf(dip, [a, b])).toBe(a);
    expect(pauseOf(dip, [b, a])).toBe(a);
  });
  it('ihre eigene Pause geht vor', () => {
    const own = running({ kind: 'exercise', id: 'dip' }, TODAY, '2026-12-30');
    expect(pauseOf(dip, [pattern('pushV'), own])).toBe(own);
  });
});

describe('Bescheid auf Heute', () => {
  it('nach Ablauf, bis man ihn gesehen hat; wer selbst aktiviert, bekommt keinen', () => {
    const over = running(pushV, '2026-12-01', '2026-12-27');
    expect(news([running(pushV, TODAY, TODAY)], TODAY).ended).toEqual([]);
    expect(news([over], TODAY).ended).toEqual([over]);
    expect(news(settle([over], [over]), TODAY).ended).toEqual([]);
    expect(news(resume([running(swing, '2026-12-01')], swing, TODAY), TODAY)).toEqual({ ended: [], long: [] });
  });
  it('wer dasselbe gleich wieder pausiert, bekommt keinen Bescheid zur alten Pause', () => {
    expect(news(pause([running(pushV, '2026-12-01', '2026-12-27')], pushV, undefined, TODAY), TODAY).ended).toEqual([]);
  });
  it('ohne Enddatum nach vier Wochen genau einmal', () => {
    const since = (from: string) => news([running(pushV, from)], TODAY).long.length;
    expect([since('2026-12-01'), since('2026-11-30')]).toEqual([0, 1]);
    const all = [running(pushV, '2026-11-30')];
    expect(news(settle(all, all), TODAY).long).toEqual([]);
    expect(news([running(pushV, '2026-11-01', '2027-02-01')], TODAY).long).toEqual([]);
    // Gerade erst auf „ohne Enddatum“ gestellt.
    expect(news(pause([running(pushV, '2026-11-01', '2027-02-01')], pushV, undefined, TODAY), TODAY).long).toEqual([]);
  });
});

describe('Wochenziel', () => {
  const week = TODAY;
  const goals: WeekGoals = { ...emptyGoals(week), patterns: { push: { units: 2, reps: 100 }, hinge: { units: 1 } } };
  const both = (until?: string) => [pattern('pushH', until), pattern('pushV', until)];
  const open = (pauses: readonly Pause[], g?: WeekGoals) =>
    [...openCounts([{ family: 'push', done: 0, planned: 0 }], aimsOf(week, g, pauses)).entries()].map(([f, n]) => `${f} ${n}`);

  it('bei Push erst ohne Ziel, wenn beide Richtungen pausiert sind', () => {
    expect(pausedFamilies([pattern('pushV')])).toEqual([]);
    expect(pausedFamilies([...both(), pattern('squat')])).toEqual(['squat', 'push']);
    expect(familyPause('push', [pattern('pushV')])).toEqual({ pauses: [pattern('pushV')], whole: false });
    const [h, v] = [pattern('pushH'), pattern('pushV', '2027-01-03')];
    expect(familyPause('push', [h, v])).toEqual({ pauses: [v, h], whole: true });
    expect(open([pattern('pushV')], goals)).toEqual(['push 2']);
    expect(open(both(), goals)).toEqual([]);
  });
  it('es zählt der Sonntag der Woche', () => {
    expect(open(both('2027-01-03'), goals)).toEqual([]);
    expect(open(both('2027-01-02'), goals)).toEqual(['push 2']);
  });
  it('auch ohne eigene Ziele fehlt ein pausiertes Muster nicht', () => {
    expect(patternGoals(undefined).has('push')).toBe(true);
    expect(open([], undefined)).toEqual(['push 1']);
    expect(open(both(), undefined)).toEqual([]);
  });
  it('ist alles mit Ziel pausiert, gilt nicht plötzlich jedes Muster einmal', () => {
    const only: WeekGoals = { ...emptyGoals(week), patterns: { push: { units: 2 } } };
    expect(patternGoals(aimsOf(week, only, both())).size).toBe(0);
  });
  it('nach dem Aktivieren gilt das Ziel wieder, vergangene Wochen bleiben, wie sie waren', () => {
    const long = both().map((p) => ({ ...p, from: '2026-12-01' }));
    const after = long.reduce<Pause[]>((all, p) => resume(all, p, TODAY), long);
    expect(open(after, goals)).toEqual(['push 2']);
    expect(aimsOf('2026-12-21', undefined, after)?.paused).toEqual(['push']);
  });
});

describe('Vorschläge', () => {
  it('in dieser Woche zählt heute, in einer späteren ihr Montag', () => {
    const all = [pattern('pushV', '2026-12-30'), pattern('hinge', '2027-01-06')];
    const ids = (date: string, today: string) => pausesFor(date, today, all).map((p) => p.id);
    expect(ids('2027-01-02', TODAY)).toEqual(['pushV', 'hinge']);
    expect(ids('2026-12-28', '2026-12-31')).toEqual(['hinge']);
    expect(ids('2027-01-09', TODAY)).toEqual(['hinge']);
    expect(ids('2027-01-11', TODAY)).toEqual([]);
  });
});

it('Gespeichertes: Ein unlesbarer Eintrag fehlt, die anderen bleiben', () => {
  const ok = [running(pushV, TODAY, '2027-01-03'), { ...running(swing), settled: true as const }];
  expect(parsePauses(JSON.parse(JSON.stringify(ok)))).toEqual(ok);
  const bad = [{ kind: 'pattern', id: 'push', from: TODAY }, { kind: 'exercise', id: 'x', from: '2026-13-01' }, 5, null];
  expect(parsePauses([...bad, ok[0]])).toEqual([ok[0]]);
  expect(parsePauses('nichts')).toEqual([]);
});
