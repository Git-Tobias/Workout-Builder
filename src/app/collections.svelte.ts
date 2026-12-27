// Sammlungen für die Oberfläche: eigene aus der Datenbank (E-273) und die mitgelieferten, soweit nicht ausgeblendet (E-274).
import { deleteCollection, loadCollections, saveCollection, updateCollection } from '../adapters/db';
import { newId } from '../adapters/ids';
import type { Workout } from '../core/timer/model';
import { type Collection, nameProblem, withMember } from '../core/workout/collection';
import { FIXED_SOURCES, type SourcedWorkout } from '../core/workout/find';
import { EDIT_PROBLEM, EQ, NOTICE, WL } from '../i18n/de';
import { CATALOG } from './catalog';
import { LiveStore } from './live-store.svelte';
import { settings } from './settings.svelte';

class CollectionStore extends LiveStore<readonly Collection[]> {
  /** Kennungen der eigenen Sammlungen je Workout. */
  readonly #byWorkout = $derived.by(() => {
    const out = new Map<string, string[]>();
    for (const c of this.data) for (const id of c.workouts) out.set(id, [...(out.get(id) ?? []), c.id]);
    return out;
  });

  constructor() {
    super([], loadCollections, NOTICE.loadError.collections);
  }

  /** Nach Name. */
  get list(): readonly Collection[] {
    return this.data;
  }

  /** Eigene Sammlungen, in denen das Workout steht. */
  of(workoutId: string): readonly string[] {
    return this.#byWorkout.get(workoutId) ?? [];
  }

  /** Prüft den getippten Namen; `id` ist die Sammlung, die ihn schon trägt. */
  readName(text: string, id?: string): { ok: true } | { ok: false; error: string } {
    const taken = [WL.source.own, ...FIXED_SOURCES.map((s) => WL.source[s]), ...this.list.filter((c) => c.id !== id).map((c) => c.name)];
    const problem = nameProblem(text, taken);
    return problem ? { ok: false, error: problem === 'taken' ? EDIT_PROBLEM.nameTaken : EQ.nameInvalid } : { ok: true };
  }

  async create(name: string, workoutId?: string): Promise<void> {
    await saveCollection(this.db, { id: newId(), name: name.trim(), workouts: workoutId ? [workoutId] : [], v: 1 });
  }

  async rename(id: string, name: string): Promise<void> {
    await updateCollection(this.db, id, (c) => ({ ...c, name: name.trim() }));
  }

  async toggle(id: string, workoutId: string): Promise<void> {
    await updateCollection(this.db, id, (c) => withMember(c, workoutId, !c.workouts.includes(workoutId)));
  }

  async remove(id: string): Promise<void> {
    await deleteCollection(this.db, id);
  }
}

export const collections = new CollectionStore();

const sources = new Map(CATALOG.map((x) => [x.workout.id, x.source]));
/** Die feste Sammlung eines Workouts: seine mitgelieferte oder „Eigene“. */
export const fixedName = (workoutId: string): string => WL.source[sources.get(workoutId) ?? 'own'];

/** Ausgeblendete Sammlungen fehlen überall, wo man ein Workout wählt. Was man selbst einsortiert hat, bleibt. */
const shelf = $derived(
  CATALOG.filter((x) => !settings.data.hiddenCollections.some((s) => s === x.source) || collections.of(x.workout.id).length),
);

/** Alle Workouts zur Wahl: die eigenen und die mitgelieferten, je mit ihren Sammlungen. */
export const withCatalog = (own: readonly Workout[]): SourcedWorkout[] =>
  [...own.map((workout) => ({ workout, source: 'own' as const })), ...shelf].map((x) => ({
    ...x,
    collections: collections.of(x.workout.id),
  }));
