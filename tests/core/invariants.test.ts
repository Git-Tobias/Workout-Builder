import { describe, expect, it } from 'vitest';
import { cuesBetween } from '../../src/core/timer/cues';
import { splitSides, withHoldPrep } from '../../src/core/timer/dose';
import { buildPlan, lapsOf, replay, type TimerEvent } from '../../src/core/timer/engine';
import type { Workout } from '../../src/core/timer/model';
import { moduleProgress } from '../../src/core/timer/progress';
import { SAMPLE_WORKOUTS } from '../../src/core/timer/samples';
import { random } from './random';

// Zufällige, aber feste Bedienfolgen gegen Grundregeln (Fehlerlog, Prüfregel P-07).
// Findet Abstürze und Zustände, die es nie geben darf, auch in Kombinationen, an die kein Einzeltest denkt.

const TYPES = ['pause', 'resume', 'round', 'round', 'focus', 'jump', 'next', 'next', 'skip', 'undo'] as const;

function randomEvents(rnd: () => number, planLength: number): TimerEvent[] {
  const events: TimerEvent[] = [{ type: 'start', at: 0 }];
  let t = 0;
  const n = Math.floor(rnd() * 20);
  for (let i = 0; i < n; i++) {
    t += Math.floor(rnd() * 40_000);
    const type = TYPES[Math.floor(rnd() * TYPES.length)] ?? 'round';
    if (type === 'jump') events.push({ type, at: t, index: Math.floor(rnd() * planLength) });
    else if (type === 'focus') events.push({ type, at: t, index: Math.floor(rnd() * 4) });
    else if (type === 'undo') {
      const last = events.findLast((e) => e.type === 'round');
      if (last) events.push({ type, at: t, ref: last.at });
    } else events.push({ type, at: t });
  }
  return events;
}

/** Pause zwischen den Runden mit Cap, auch über Zeit (E-186); kein Beispiel hat das. */
const ROUND_REST: Workout = {
  id: 'round-rest',
  name: 'Pause zwischen den Runden',
  modules: [
    {
      id: 'a',
      role: 'Hauptteil',
      title: '',
      format: { kind: 'forTime', rounds: 4, roundRestSec: 30, capSec: 150 },
      transition: { kind: 'rest', sec: 20 },
      entries: [{ id: 'x', name: 'Push-up', measure: 'reps', dose: { mode: 'fixed', value: 10 } }],
    },
    {
      id: 'b',
      role: 'Finisher',
      title: '',
      format: { kind: 'forTime', rounds: 3, roundRestSec: 10 },
      transition: { kind: 'direct' },
      entries: [{ id: 'y', name: 'Plank', measure: 'seconds', dose: { mode: 'fixed', value: 20 } }],
    },
  ],
};

describe('Grundregeln bei zufälligen Bedienfolgen', () => {
  for (const raw of [...SAMPLE_WORKOUTS, ROUND_REST]) {
    it(raw.name, () => {
      const w = splitSides(withHoldPrep(raw, 3));
      const plan = buildPlan(w, 10_000);
      const rnd = random(raw.id.length * 7919);
      const problems = new Set<string>();
      for (let n = 0; n < 60; n++) {
        const events = randomEvents(rnd, plan.length);
        const lastAt = events.at(-1)?.at ?? 0;
        let prev = replay(w, plan, [], 0);
        for (let now = 0; now <= lastAt + 300_000; now += 997) {
          const happened = events.filter((e) => e.at <= now);
          const v = replay(w, plan, happened, now);
          const ended = happened.some((e) => e.type === 'skip' || e.type === 'finish');
          if (!(v.clockMs >= 0)) problems.add('Uhr negativ oder ungültig');
          const progress = moduleProgress(w, plan, v);
          if (!(progress >= 0 && progress <= 1)) problems.add('Balken des Moduls außerhalb von 0 bis 1');
          if (v.activeMs < prev.activeMs || v.workoutMs > v.activeMs) problems.add('Zeit läuft rückwärts');
          if (v.hold && !(v.hold.elapsedMs >= 0 && v.hold.durationMs > 0)) problems.add('Haltezeit ungültig');
          if (v.status !== 'done' && !v.segment) problems.add('laufend ohne Abschnitt');
          if (v.results.some((r) => r.endMs < r.startMs || r.rounds < 0)) problems.add('Ergebnis ungültig');
          if (v.results.some((r) => lapsOf(r).some((lap) => lap < 0))) problems.add('Rundenzeit negativ');
          if (!ended && v.results.some((r) => r.skipped)) problems.add('„vorzeitig“ ohne Modul- oder Workout-Ende');
          cuesBetween(prev, v);
          prev = v;
          if (v.status === 'done') break;
        }
      }
      expect([...problems]).toEqual([]);
    });
  }
});
