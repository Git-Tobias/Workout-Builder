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

/** Einschub in jedem Timer, der ihn kennt, mit Pause, Cap und Haltezeiten (E-264); kein Beispiel hat das. */
const burpee = (everySec: number, sec: number) =>
  ({ id: 'i', name: 'Burpee', measure: 'reps', dose: { mode: 'fixed', value: 5 }, insert: { everySec, sec } }) as const;
const plank = { id: 'p', name: 'Plank', measure: 'seconds', dose: { mode: 'fixed', value: 25 } } as const;
const pushUp = { id: 'u', name: 'Push-up', measure: 'reps', dose: { mode: 'fixed', value: 10 } } as const;
const WITH_INSERT: Workout = {
  id: 'einschub',
  name: 'Einschub',
  modules: [
    {
      id: 'a',
      role: 'Buy-in',
      title: '',
      format: { kind: 'forTime', rounds: 3, roundRestSec: 20, capSec: 100 },
      transition: { kind: 'direct' },
      entries: [plank, pushUp, burpee(30, 25)],
    },
    {
      id: 'b',
      role: 'Hauptteil',
      title: '',
      format: { kind: 'amrap', durationSec: 120 },
      transition: { kind: 'rest', sec: 20 },
      entries: [plank, burpee(30, 12)],
    },
    {
      id: 'c',
      role: 'Hauptteil',
      title: '',
      format: { kind: 'forTime', rounds: 2, roundRestSec: 10 },
      transition: { kind: 'direct' },
      entries: [plank, burpee(45, 15)],
    },
  ],
};

describe('Grundregeln bei zufälligen Bedienfolgen', () => {
  for (const raw of [...SAMPLE_WORKOUTS, ROUND_REST, WITH_INSERT]) {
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
          if (v.insert?.now && v.hold) problems.add('Haltezeit läuft während des Einschubs');
          if ((v.insert?.dueInMs ?? 1) < 0) problems.add('Einschub überfällig');
          for (const r of v.results) {
            const every = w.modules[r.moduleIndex]?.entries.find((e) => e.insert)?.insert?.everySec;
            const most = every ? Math.ceil((r.endMs - r.startMs) / every / 1000) : 0;
            if ((r.inserts ?? 0) > most) problems.add('mehr Einschübe als Abstände');
          }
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
