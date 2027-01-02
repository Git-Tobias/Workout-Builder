import { describe, expect, it } from 'vitest';
import { type Cue, cuesBetween } from '../../src/core/timer/cues';
import { buildPlan, replay, type TimerEvent } from '../../src/core/timer/engine';
import type { Entry, Format, Workout } from '../../src/core/timer/model';

const reps: Entry = { id: 'swing', name: 'Swing', measure: 'reps', dose: { mode: 'fixed', value: 10 } };
const hold = (sec: number, more: Partial<Entry> = {}): Entry => ({
  id: 'plank',
  name: 'Plank',
  measure: 'seconds',
  dose: { mode: 'fixed', value: sec },
  ...more,
});

/** Alle Klänge mit ihrer Sekunde, im Takt des Timers; `rounds` sind Rundentipps in Sekunden. */
function cues(format: Format, entries: Entry[], toSec: number, rounds: number[] = []): [number, Cue][] {
  const w: Workout = { id: 'w', name: 'w', modules: [{ id: 'm', role: '', title: 'T', format, transition: { kind: 'direct' }, entries }] };
  const plan = buildPlan(w, 0);
  const events: TimerEvent[] = [{ type: 'start', at: 0 }, ...rounds.map((s) => ({ type: 'round' as const, at: s * 1000 }))];
  const at = (now: number) => replay(w, plan, now < 0 ? [] : events.filter((e) => e.at <= now), Math.max(0, now));
  const out: [number, Cue][] = [];
  let prev = at(-1);
  for (let now = 0; now <= toSec * 1000; now += 50) {
    const next = at(now);
    for (const c of cuesBetween(prev, next)) out.push([now / 1000, c]);
    prev = next;
  }
  return out;
}

describe('Jede neue Runde ist zu hören (E-341)', () => {
  it('im AMRAP mit jedem Rundentipp, auch zweimal kurz nacheinander', () => {
    expect(cues({ kind: 'amrap', durationSec: 300 }, [reps], 60, [20, 40, 41])).toEqual([
      [0, 'go'],
      [20, 'go'],
      [40, 'go'],
      [41, 'go'],
    ]);
  });

  it('allein, auch wenn 3-2-1 oder der Endspurt genau darauf fällt', () => {
    expect(cues({ kind: 'amrap', durationSec: 60 }, [reps], 58, [50, 57, 58])).toEqual([
      [0, 'go'],
      [50, 'go'],
      [57, 'go'],
      [58, 'go'],
    ]);
  });

  it('im AMRAP, das sich selbst weiterzählt: nach der letzten Haltezeit', () => {
    expect(cues({ kind: 'amrap', durationSec: 300 }, [hold(20), hold(10, { id: 'hollow' })], 61)).toEqual([
      [0, 'go'],
      [20, 'holdStart'],
      [30, 'go'],
      [50, 'holdStart'],
      [60, 'go'],
    ]);
  });

  it('„Runde fertig“ im EMOM klingt wie jede Pause, ein zweiter Tipp nicht mehr', () => {
    expect(cues({ kind: 'everyX', intervalSec: 60, rounds: 3 }, [reps], 61, [30, 35])).toEqual([
      [0, 'go'],
      [30, 'rest'],
      [57, 'tick'],
      [58, 'tick'],
      [59, 'tick'],
      [60, 'go'],
    ]);
  });

  it('endet das EMOM-Fenster von selbst, klingt nur das Ende der Haltezeit', () => {
    expect(cues({ kind: 'everyX', intervalSec: 60, rounds: 2 }, [hold(40)], 50)).toEqual([
      [0, 'go'],
      [40, 'holdEnd'],
    ]);
  });
});
