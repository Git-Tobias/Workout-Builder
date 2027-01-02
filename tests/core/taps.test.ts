import { describe, expect, it } from 'vitest';
import { buildPlan, replay, type TimerEvent } from '../../src/core/timer/engine';
import type { Entry, Format, Workout } from '../../src/core/timer/model';
import { isStrayTap } from '../../src/core/timer/taps';

// Schutz vor versehentlichen Tipps (E-344), Sätze aus docs/spezifikation/timer.md.
const swing: Entry = { id: 'swing', name: 'Swing', measure: 'reps', dose: { mode: 'fixed', value: 10 } };
const amrap: Format = { kind: 'amrap', durationSec: 300 };
const emom: Format = { kind: 'everyX', intervalSec: 60, rounds: 3 };
const forTime: Format = { kind: 'forTime', rounds: 3, roundRestSec: 30 };

type Tap = readonly [type: 'start' | 'round' | 'next' | 'pause' | 'resume' | 'undo' | 'focus', sec: number, ref?: number];
const event = ([type, sec, ref]: Tap): TimerEvent =>
  type === 'undo' ? { type, at: sec * 1000, ref: (ref ?? 0) * 1000 } : { type, at: sec * 1000 };

/** Zählt der letzte Tipp nicht? 10 s Vorlauf, der Start ist bei 0. */
function stray(format: Format, ...taps: Tap[]): boolean {
  const w: Workout = {
    id: 'w',
    name: 'w',
    modules: [{ id: 'm', role: '', title: 'T', format, transition: { kind: 'direct' }, entries: [swing] }],
  };
  const all = [event(['start', 0]), ...taps.map(event)];
  const last = all.at(-1) as TimerEvent;
  const before = all.slice(0, -1);
  return isStrayTap(last.type, last.at, before, replay(w, buildPlan(w, 10_000), before, last.at));
}

describe('Schutz vor versehentlichen Tipps (E-344)', () => {
  it('ein zweiter Rundentipp zählt erst ab einer Sekunde', () => {
    for (const f of [amrap, forTime]) expect(stray(f, ['round', 30], ['round', 30.3])).toBe(true);
    expect(stray(amrap, ['round', 30], ['round', 31])).toBe(false);
  });

  it('nach „Weiter“ und „Fortsetzen“ ist die Haupttaste kurz gesperrt, weil sie jetzt Runden zählt', () => {
    expect(stray(amrap, ['next', 3], ['round', 3.4])).toBe(true);
    expect(stray(amrap, ['next', 3], ['round', 4])).toBe(false);
    expect(stray(amrap, ['pause', 30], ['resume', 40], ['round', 40.4])).toBe(true);
    expect(stray(amrap, ['pause', 30], ['resume', 40], ['round', 41])).toBe(false);
  });

  it('beginnt ein Abschnitt von selbst, gilt der Tipp noch dem davor', () => {
    // Das erste Fenster beginnt bei 10, das zweite bei 70; die Pause zwischen den Runden endet bei 60.
    expect(stray(emom, ['round', 70.3])).toBe(true);
    expect(stray(emom, ['round', 71])).toBe(false);
    expect(stray(forTime, ['round', 30], ['round', 60.3])).toBe(true);
  });

  it('„Weiter“ überspringt in der ersten Sekunde nichts, auch nicht den Vorlauf (E-186)', () => {
    expect(stray(amrap, ['next', 0.5])).toBe(true);
    expect(stray(amrap, ['next', 1])).toBe(false);
    expect(stray(forTime, ['round', 30], ['next', 30.4])).toBe(true);
    expect(stray(forTime, ['round', 30], ['next', 31])).toBe(false);
  });

  it('Pause doppelt getippt bleibt Pause, Fortsetzen bleibt Fortsetzen', () => {
    expect(stray(amrap, ['pause', 30], ['resume', 30.3])).toBe(true);
    expect(stray(amrap, ['pause', 30], ['resume', 31])).toBe(false);
    expect(stray(amrap, ['pause', 30], ['resume', 40], ['pause', 40.3])).toBe(true);
  });

  it('„Runde zurück“ doppelt getippt nimmt nur eine zurück, danach zählt der nächste Tipp sofort', () => {
    expect(stray(amrap, ['round', 30], ['round', 40], ['undo', 42, 40], ['undo', 42.3, 30])).toBe(true);
    expect(stray(amrap, ['round', 30], ['round', 40], ['undo', 42, 40], ['undo', 43, 30])).toBe(false);
    expect(stray(amrap, ['round', 30], ['undo', 30.4, 30], ['round', 30.8])).toBe(false);
  });

  it('verschiedene Tasten nacheinander gehen sofort: Runde, dann Pause; Übung, dann Runde', () => {
    expect(stray(amrap, ['round', 30], ['pause', 30.3])).toBe(false);
    expect(stray(amrap, ['focus', 30], ['round', 30.3])).toBe(false);
  });

  it('eine zurückgestellte Uhr sperrt keine Taste', () => {
    expect(stray(amrap, ['pause', 90], ['resume', 30])).toBe(false);
  });
});
