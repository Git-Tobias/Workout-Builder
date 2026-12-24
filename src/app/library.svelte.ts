// Übungen für die Oberfläche; fehlende Startübungen kommen beim Öffnen der App dazu.
import { addMissingStandard, deleteExercise, loadExercises, saveExercise, updateExercise, type WorkoutDb } from '../adapters/db';
import { withOwnWeights } from '../core/equipment/catalog';
import { byId, type Exercise } from '../core/library/exercise';
import { NOTICE } from '../i18n/de';
import { equipment } from './equipment.svelte';
import { LiveStore } from './live-store.svelte';

class Library extends LiveStore<readonly Exercise[]> {
  /** Übungen mit eigenem Equipment als Gerät folgen dessen Schalter „Mit Gewichten“ (E-165). */
  readonly exercises = $derived(withOwnWeights(this.data, equipment.data.locations));

  /** Dieselben Übungen nach Kennung, einmal je Stand. */
  readonly byId = $derived(byId(this.exercises));

  constructor() {
    super([], loadExercises, NOTICE.loadError.exercises);
  }

  override init(db: WorkoutDb): void {
    addMissingStandard(db).then(
      () => super.init(db),
      (e: unknown) => this.fail(e),
    );
  }

  get(id: string): Exercise | undefined {
    return this.byId.get(id);
  }

  async save(e: Exercise): Promise<void> {
    await saveExercise(this.db, e);
  }

  /** Ändert auf dem gespeicherten Stand statt auf der Anzeige (B-060), mit „mit Gewichten“ wie angezeigt (E-165). */
  async update(id: string, change: (e: Exercise) => Exercise): Promise<void> {
    const places = equipment.data.locations;
    await updateExercise(this.db, id, (e) => change(withOwnWeights([e], places)[0] ?? e));
  }

  async remove(id: string): Promise<void> {
    await deleteExercise(this.db, id);
  }
}

export const library = new Library();
