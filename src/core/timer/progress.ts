import { roundCount } from './dose';
import type { Segment, TimerView } from './engine';
import type { Workout } from './model';

/**
 * Wie weit das laufende Modul ist, 0 bis 1 (E-210): nach der Zeit, wenn sein Ende feststeht, bei For Time nach
 * fertigen Runden. Im Vorlauf und im Übergang davor ist es 0.
 */
export function moduleProgress(workout: Workout, plan: readonly Segment[], v: TimerView): number {
  const seg = v.segment;
  const m = seg && workout.modules[seg.moduleIndex];
  if (!seg || !m || seg.kind === 'prep' || seg.kind === 'between') return 0;
  // In der Pause danach ist die Runde schon fertig (E-186).
  if (m.format.kind === 'forTime') return (seg.kind === 'rest' ? seg.round : seg.round - 1) / (roundCount(m) ?? 1);
  const left = v.segmentRemainingMs ?? 0;
  // Die Restzeit teilt sich die Uhr mit dem Modul davor: 100 % ist, was ihm davon blieb (E-102).
  if (m.format.kind === 'amrapUntilCap') return v.workMs ? 1 - left / v.workMs : 0;
  let total = 0;
  let passed = 0;
  plan.forEach((s, i) => {
    if (s.moduleIndex !== seg.moduleIndex || (s.kind !== 'work' && s.kind !== 'rest')) return;
    const ms = s.durationMs ?? 0;
    total += ms;
    if (i < v.segmentIndex) passed += ms;
    else if (i === v.segmentIndex) passed += ms - left;
  });
  return total > 0 ? passed / total : 0;
}
