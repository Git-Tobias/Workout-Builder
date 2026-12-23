import { describe, expect, it } from 'vitest';
import { cuesBetween } from '../../src/core/timer/cues';
import { buildPlan, replay, type TimerEvent } from '../../src/core/timer/engine';
import type { Entry, Format, Module, Workout } from '../../src/core/timer/model';

const reps = { id: 'swing', name: 'Swing', measure: 'reps', dose: { mode: 'fixed', value: 10 } } as const;
const plank = { id: 'plank', name: 'Plank', measure: 'seconds', dose: { mode: 'fixed', value: 60 } } as const;
const mod = (format: Format, entries: readonly Entry[] = [reps]): Module => ({
  id: `m-${format.kind}`,
  role: 'Hauptteil',
  title: 'Test',
  format,
  transition: { kind: 'direct' },
  entries: [...entries],
});

/** Sekunden (seit Start, ohne Vorlauf), in denen der Endspurt klingt; im Takt des Timers abgespielt. */
function pushes(modules: Module[], toSec: number, events: TimerEvent[] = [], prepSec = 0): number[] {
  const w: Workout = { id: 'w', name: 'w', modules };
  const plan = buildPlan(w, prepSec * 1000);
  const all: TimerEvent[] = [{ type: 'start', at: 0 }, ...events];
  const at = (now: number) =>
    replay(
      w,
      plan,
      all.filter((e) => e.at <= now),
      now,
    );
  const out: number[] = [];
  let prev = at(0);
  for (let now = 50; now <= toSec * 1000; now += 50) {
    const next = at(now);
    const cues = cuesBetween(prev, next);
    if (cues.includes('finalPush')) {
      expect(cues).toEqual(['finalPush']);
      out.push(now / 1000);
    }
    prev = next;
  }
  return out;
}

describe('Endspurt: 10 Sekunden vor Ende der Arbeit (E-201)', () => {
  it('klingt einmal am Ende des AMRAP, nicht im Vorlauf', () => {
    expect(pushes([mod({ kind: 'amrap', durationSec: 60 })], 100, [], 30)).toEqual([80]);
  });

  it('klingt in jedem EMOM-Fenster, aber nicht nach „Runde fertig“', () => {
    const emom = [mod({ kind: 'everyX', intervalSec: 60, rounds: 3 })];
    expect(pushes(emom, 180)).toEqual([50, 110, 170]);
    expect(pushes(emom, 180, [{ type: 'round', at: 100_000 }])).toEqual([50, 170]);
  });

  it('klingt in Intervallen ab 30 Sekunden Arbeit, nie in der Pause', () => {
    const work = (workSec: number) => [mod({ kind: 'intervals', workSec, restSec: 40, rounds: 2, skipLastRest: false })];
    expect(pushes(work(30), 140)).toEqual([20, 90]);
    expect(pushes(work(29), 140)).toEqual([]);
  });

  it('klingt vor dem Cap, auch mitten in einer Runde, sonst nicht bei For Time', () => {
    const tapped: TimerEvent[] = [{ type: 'round', at: 45_000 }];
    expect(pushes([mod({ kind: 'forTime', rounds: 3, capSec: 60 })], 80, tapped)).toEqual([50]);
    expect(pushes([mod({ kind: 'forTime', rounds: 3 })], 80, tapped)).toEqual([]);
  });

  it('klingt im AMRAP in der Restzeit', () => {
    const w = [mod({ kind: 'forTime', rounds: 1, capSec: 90 }), mod({ kind: 'amrapUntilCap' })];
    expect(pushes(w, 100, [{ type: 'round', at: 30_000 }])).toEqual([80]);
  });

  it('schweigt auch vor dem Cap bei Arbeit unter 30 Sekunden (B-130)', () => {
    expect(pushes([mod({ kind: 'forTime', rounds: 3, capSec: 20 })], 30)).toEqual([]);
    const rest = (capSec: number) => [mod({ kind: 'forTime', rounds: 1, capSec }), mod({ kind: 'amrapUntilCap' })];
    const done: TimerEvent[] = [{ type: 'round', at: 40_000 }];
    expect(pushes(rest(60), 70, done)).toEqual([]);
    expect(pushes(rest(70), 80, done)).toEqual([60]);
  });

  it('schweigt, solange der Timer selbst durch Haltezeiten führt', () => {
    expect(pushes([mod({ kind: 'everyX', intervalSec: 65, rounds: 2 }, [plank])], 130)).toEqual([]);
  });

  it('klingt nach Pause und Fortsetzen nicht doppelt', () => {
    const events: TimerEvent[] = [
      { type: 'pause', at: 50_500 },
      { type: 'resume', at: 70_000 },
    ];
    expect(pushes([mod({ kind: 'amrap', durationSec: 60 })], 100, events)).toEqual([50]);
  });
});
