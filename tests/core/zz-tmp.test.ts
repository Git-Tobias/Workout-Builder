import { it } from 'vitest';
import { writeFileSync } from 'node:fs';
import { START_EXERCISES } from '../../src/core/library/start-exercises';
import { byId } from '../../src/core/library/exercise';
import { startWorkouts } from '../../src/core/workout/start-workouts';
import * as B from '../../src/core/workout/balance';

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
it('zeigt Schätzungen', () => {
  const lib = byId(START_EXERCISES);
  let out = '';
  for (const { workout: w } of startWorkouts(START_EXERCISES, () => undefined))
    out += `${w.name}\t${clock(B.workoutSec(w, lib))}\t${B.estimatedRounds(w, 0, lib)?.toFixed(1) ?? ''}\n`;
  writeFileSync('/tmp/est.txt', out);
});
