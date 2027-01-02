import { describe, expect, it } from 'vitest';
import { type Cue, cuesBetween } from '../../src/core/timer/cues';
import { buildPlan, replay, type TimerEvent } from '../../src/core/timer/engine';
import type { Entry, Format, Module, Workout } from '../../src/core/timer/model';

const swing: Entry = { id: 'swing', name: 'Swing', measure: 'reps', dose: { mode: 'fixed', value: 10 } };
const row: Entry = { ...swing, id: 'row', name: 'Row' };
const mod = (format: Format, more: Partial<Module> = {}): Module => ({
  id: `m-${format.kind}`,
  role: 'Hauptteil',
  title: 'Test',
  format,
  transition: { kind: 'direct' },
  entries: [swing],
  ...more,
});

/** Starttöne mit ihrer Sekunde, im Takt des Timers abgespielt; `rounds` sind getippte Runden in Sekunden. */
function starts(modules: Module[], toSec: number, rounds: number[] = [], more: TimerEvent[] = []): [number, Cue][] {
  const w: Workout = { id: 'w', name: 'w', modules };
  const plan = buildPlan(w, 0);
  const events: TimerEvent[] = [{ type: 'start', at: 0 }, ...rounds.map((s) => ({ type: 'round' as const, at: s * 1000 })), ...more];
  const at = (now: number) => replay(w, plan, now < 0 ? [] : events.filter((e) => e.at <= now), Math.max(0, now));
  const out: [number, Cue][] = [];
  let prev = at(-1);
  for (let now = 0; now <= toSec * 1000; now += 50) {
    const next = at(now);
    const cues = cuesBetween(prev, next);
    for (const c of cues) if (c === 'go' || c === 'lastRound') out.push([now / 1000, c]);
    expect(cues.includes('go') && cues.includes('lastRound')).toBe(false);
    prev = next;
  }
  return out;
}

describe('Klang der letzten Runde (E-260)', () => {
  it('ersetzt den Startton der letzten Runde bei For Time, auch mit Schema', () => {
    const want = [
      [0, 'go'],
      [30, 'go'],
      [60, 'lastRound'],
    ];
    expect(starts([mod({ kind: 'forTime', rounds: 3 })], 70, [30, 60])).toEqual(want);
    expect(starts([mod({ kind: 'forTime', rounds: 1 }, { schema: [21, 15, 9] })], 70, [30, 60])).toEqual(want);
  });

  it('klingt nach der Pause zwischen den Runden, nicht schon mit ihr', () => {
    expect(starts([mod({ kind: 'forTime', rounds: 2, roundRestSec: 20 })], 60, [30])).toEqual([
      [0, 'go'],
      [50, 'lastRound'],
    ]);
  });

  it('klingt im letzten Fenster des EMOM, auch im Wechsel, und im letzten Intervall', () => {
    const want = [
      [0, 'go'],
      [60, 'go'],
      [120, 'go'],
      [180, 'lastRound'],
    ];
    expect(starts([mod({ kind: 'everyX', intervalSec: 60, rounds: 4 })], 239)).toEqual(want);
    expect(starts([mod({ kind: 'everyX', intervalSec: 60, rounds: 4, turns: true }, { entries: [swing, row] })], 239)).toEqual(want);
    expect(starts([mod({ kind: 'intervals', workSec: 40, restSec: 20, rounds: 4, skipLastRest: false })], 239)).toEqual(want);
  });

  it('klingt nicht bei nur einer Runde und nicht im AMRAP', () => {
    expect(starts([mod({ kind: 'forTime', rounds: 1 })], 60)).toEqual([[0, 'go']]);
    expect(starts([mod({ kind: 'amrap', durationSec: 60 })], 59, [20, 40]).map(([, c]) => c)).toEqual(['go', 'go', 'go']);
  });

  it('gilt je Modul', () => {
    const emom = mod({ kind: 'everyX', intervalSec: 60, rounds: 2 });
    expect(starts([emom, { ...emom, id: 'b' }], 239).map(([, c]) => c)).toEqual(['go', 'lastRound', 'go', 'lastRound']);
  });

  // Den Startton beim Zurücknehmen selbst lässt der Timer weg (B-337, settings.spec.ts).
  it('klingt noch einmal, wenn man die Runde davor zurücknimmt und wieder abschließt', () => {
    const again: TimerEvent[] = [
      { type: 'undo', at: 35_000, ref: 30_000 },
      { type: 'round', at: 40_000 },
    ];
    expect(starts([mod({ kind: 'forTime', rounds: 2 })], 50, [30], again).map(([, c]) => c)).toEqual([
      'go',
      'lastRound',
      'go',
      'lastRound',
    ]);
  });
});
