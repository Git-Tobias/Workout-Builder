// Entwicklung eines Workouts (E-297): was sich zwischen zwei Ständen geändert hat, und zurück auf einen früheren.
import { sameContent } from '../same';
import { sourceId, splitSides } from '../timer/dose';
import type { Entry, Load, Measure, Module, Target, Workout } from '../timer/model';
import { signedKg } from './used-load';

interface FromTo<T> {
  readonly from: T;
  readonly to: T;
}

/** Runden und Schema gehören zum Modul, der Rest zu einer Übung. */
export type Change =
  | ({ readonly kind: 'rounds' } & FromTo<number>)
  /** Dauer eines AMRAP in s. */
  | ({ readonly kind: 'time' } & FromTo<number>)
  | ({ readonly kind: 'schema' } & FromTo<readonly number[]>)
  | {
      readonly kind: 'entry';
      readonly name: string;
      readonly amount?: FromTo<number> & { readonly measure: Measure };
      readonly pace?: FromTo<Target | undefined>;
      readonly load?: FromTo<Load | undefined>;
    };

export interface Changes {
  readonly list: readonly Change[];
  /** Auch der Aufbau ist ein anderer: Module, Übungen, Timer, Cap, Pausen, Seitenablauf. */
  readonly rebuilt: boolean;
}

/** Alles, was nicht wächst; verglichen wird nur gleich Aufgebautes. */
const shapeOf = ({ modules }: Workout) =>
  modules.map((m) => [
    m.id,
    m.role,
    m.transition,
    { ...m.format, rounds: 0, ...(m.format.kind === 'amrap' ? { durationSec: 0 } : {}) },
    m.schema?.length,
    m.entries.map((e) => [
      e.id,
      e.exerciseId ?? e.name,
      e.measure,
      { ...e.dose, value: 0 },
      e.side,
      e.sides,
      e.insert?.everySec,
      e.ramp?.by,
    ]),
  ]);

/** Last ohne die Rundung am Ort (E-162): Woanders gerundet ist nicht gewachsen. */
const wanted = (l: Load | undefined): Load | undefined => (l?.want === undefined ? l : { ...l, kg: l.want });

/** Eingestellte Runden; ein For Time mit Schema hat keine eigenen, dort zählen seine Stufen. */
const ownRounds = ({ format: f, schema }: Module): number | undefined =>
  'rounds' in f && !(f.kind === 'forTime' && schema) ? f.rounds : undefined;

/** Was `after` anders macht als `before`. „Nacheinander“ sind im Verlauf zwei Zeilen einer Übung, darum zuerst beide teilen. */
export function changesBetween(before: Workout, after: Workout): Changes {
  const [a, b] = [splitSides(before), splitSides(after)];
  const list: Change[] = [];
  for (const m of a.modules) {
    const n = b.modules.find((x) => x.id === m.id);
    if (!n) continue;
    if (m.schema && n.schema && !sameContent(m.schema, n.schema)) list.push({ kind: 'schema', from: m.schema, to: n.schema });
    const [from, to] = [ownRounds(m), ownRounds(n)];
    if (from !== undefined && to !== undefined && from !== to) list.push({ kind: 'rounds', from, to });
    if (m.format.kind === 'amrap' && n.format.kind === 'amrap' && m.format.durationSec !== n.format.durationSec) {
      list.push({ kind: 'time', from: m.format.durationSec, to: n.format.durationSec });
    }
    for (const e of m.entries) {
      const to = e.side === 'R' ? undefined : n.entries.find((x) => x.id === e.id);
      const change = to && entryChange(e, to);
      if (change) list.push(change);
    }
  }
  return { list, rebuilt: !sameContent(shapeOf(a), shapeOf(b)) };
}

function entryChange(a: Entry, b: Entry): Change | undefined {
  const [da, db] = [a.dose, b.dose];
  const amount =
    da.mode === 'fixed' && db.mode === 'fixed' && a.measure === b.measure && da.value !== db.value
      ? { measure: a.measure, from: da.value, to: db.value }
      : undefined;
  const pace = sameContent(a.target, b.target) ? undefined : { from: a.target, to: b.target };
  const [from, to] = [wanted(a.load), wanted(b.load)];
  const load = (signedKg(from) ?? 0) === (signedKg(to) ?? 0) && (from?.count ?? 1) === (to?.count ?? 1) ? undefined : { from, to };
  if (!amount && !pace && !load) return undefined;
  return { kind: 'entry', name: b.name, ...(amount ? { amount } : {}), ...(pace ? { pace } : {}), ...(load ? { load } : {}) };
}

/**
 * `w` mit Mengen, Tempo, Runden, Schema und eigenen Gewichten von `then`; undefined, wenn sich nichts zurücknehmen lässt.
 * Gewichte aus einem Bereich bleiben, sie gelten in allen Workouts; war `then` nur für einen Tag anders, bleiben sie es auch dann (E-298).
 */
export function backTo<W extends Workout>(w: W, then: Workout): W | undefined {
  if (changesBetween(w, then).rebuilt) return undefined;
  const modules = w.modules.map((m, i) => backModule(m, then.modules[i] as Module, !!then.today));
  return sameContent(modules, w.modules) ? undefined : { ...w, modules };
}

function backModule(m: Module, then: Module, oneDay: boolean): Module {
  // Der Aufbau ist gleich, also unterscheiden sich höchstens Runden und Dauer.
  const { format } = then;
  const entries = m.entries.map((e) => {
    const old = then.entries.find((x) => sourceId(x) === e.id);
    if (!old) return e;
    const { target: _, load: __, rpe, ...rest } = e;
    const same = oneDay || (fromLibrary(old.load) && e.load?.range === old.load?.range);
    const load = fromLibrary(e.load) && same ? e.load : old.load;
    return {
      ...rest,
      dose: old.dose,
      ...(load ? { load } : {}),
      // Nie Ziel-Tempo und Ziel-RPE zusammen (E-211).
      ...(old.target ? { target: old.target } : rpe === undefined ? {} : { rpe }),
    };
  });
  return { ...m, format, ...(then.schema ? { schema: then.schema } : {}), entries };
}

const fromLibrary = (l: Load | undefined): boolean => !!l?.fromRange || !!l?.byRpe;
