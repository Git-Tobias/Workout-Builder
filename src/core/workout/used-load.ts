// Die Last, die es nach dem Workout wirklich war (E-213): eingetragen unter „Anpassen“, gespeichert in der Bewertung. Der
// Schnappschuss des Workouts behält den Plan.
import type { Load } from '../timer/model';

/** Genutzte Last eines Eintrags: Gewicht je Stück oder Zusatz (`loadOfExtra`). */
export type UsedLoad = Pick<Load, 'kind' | 'kg'>;

/** Schlüssel einer Übung in ihrem Modul für `adjust` und `loads`; steigt das Gewicht je Runde, für `loads` mit dem Schritt (E-262). */
export const adjustKey = (moduleIndex: number, entryId: string, step?: number) =>
  `${moduleIndex}|${entryId}${step === undefined ? '' : `|${step}`}`;

const isBody = (kind: Load['kind']) => kind !== undefined && kind !== 'external';

/** Geplante Last mit dem genutzten Gewicht; ohne Eintrag war es wie geplant. */
export function withUsed(load: Load | undefined, used: UsedLoad | undefined): Load | undefined {
  if (!used) return load;
  const { range, count, byRpe, via, gearId } = load ?? {};
  // Anderer Zusatz (Band statt Weste): Das geplante Equipment passt nicht mehr.
  const same = used.kind === load?.kind;
  return {
    ...(range ? { range } : {}),
    ...(byRpe ? { byRpe } : {}),
    ...(count === undefined ? {} : { count }),
    ...(same && via ? { via } : {}),
    ...(same && gearId ? { gearId } : {}),
    ...used,
  };
}

/** Gewicht bzw. Zusatz mit Vorzeichen (Hilfe negativ, 0 = nur BW); undefined, wenn kein Gewicht eingetragen ist. */
export function signedKg(load: Load | undefined): number | undefined {
  if (load?.kg === undefined) return isBody(load?.kind) ? 0 : undefined;
  return load.kind === 'assist' ? -load.kg : load.kg;
}

/** Genutzte Last im Vergleich zur geplanten: −1 leichter, 0 gleich, 1 schwerer. Mehr Hilfe ist leichter. */
export function comparedToPlan(plan: Load | undefined, used: UsedLoad | undefined): -1 | 0 | 1 {
  if (!used) return 0;
  // Ohne geplanten Zusatz war nur BW geplant; ein Gewicht ohne Plan lässt sich nicht vergleichen.
  const before = signedKg(plan) ?? (isBody(used.kind) ? 0 : undefined);
  const now = signedKg(used);
  if (before === undefined || now === undefined || now === before) return 0;
  return now < before ? -1 : 1;
}
