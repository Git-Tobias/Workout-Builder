// Nachbartage beim Planen (E-214): was am Tag davor und danach dran ist, damit zwei Tage nicht dasselbe belasten. Nur Tatsachen,
// kein Urteil: Was zu viel ist, weiß die App nicht.
import { familyOf, type PatternFamily } from '../library/exercise';
import { type Amount, addAmount, NO_AMOUNT } from '../workout/balance';
import { addDays } from './dates';
import { type LoadSources, loadOfItem } from './volume';
import { countedItems, countOf, type PatternCounter } from './week';

export interface Neighbour {
  readonly side: 'before' | 'after';
  /** Die größten Muster des Tages, höchstens zwei; ohne bekannte Menge zuletzt (E-215). */
  readonly patterns: readonly { readonly family: PatternFamily; readonly amount: Amount }[];
  /** Fehlt, wenn ein Workout keine Gesamt-RPE hat: Eine halbe Summe wäre falsch. */
  readonly load?: number;
  readonly names: readonly string[];
  /** Etwas davon ist erst geplant, die Zahlen sind geschätzt. */
  readonly estimated: boolean;
}

const SHOWN = 2;
const bigger = (a: Amount, b: Amount) => b.reps - a.reps || b.meters - a.meters || b.seconds - a.seconds;

export function neighbours(date: string, count: PatternCounter, src: LoadSources): Neighbour[] {
  return ([-1, 1] as const).flatMap((step) => {
    const day = addDays(date, step);
    const items = countedItems(day, day, src.plans, src.history, src.today);
    if (!items.length) return [];
    const sums = new Map<PatternFamily, Amount>();
    for (const it of items)
      for (const [p, a] of countOf(it, count).amounts) sums.set(familyOf(p), addAmount(sums.get(familyOf(p)) ?? NO_AMOUNT, a));
    for (const f of items.flatMap((it) => countOf(it, count).families)) if (!sums.has(f)) sums.set(f, NO_AMOUNT);
    const patterns = [...sums]
      .map(([family, amount]) => ({ family, amount }))
      .sort((a, b) => bigger(a.amount, b.amount))
      .slice(0, SHOWN);
    const loads = items.map((it) => loadOfItem(it, src));
    const load = loads.reduce((n, l) => (n === undefined || l === undefined ? undefined : n + l), 0 as number | undefined);
    return [
      {
        side: step < 0 ? ('before' as const) : ('after' as const),
        patterns,
        ...(load === undefined ? {} : { load }),
        names: items.map((it) => it.workout.name),
        estimated: items.some((it) => it.kind === 'planned'),
      },
    ];
  });
}
