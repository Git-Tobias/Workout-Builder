// Übungen für die Oberfläche; fehlende Startübungen kommen beim Öffnen der App dazu.
import {
  addMissingStandard,
  deleteExercise,
  loadExercises,
  resetStandardExercises,
  saveExercise,
  updateExercise,
  type WorkoutDb,
} from '../adapters/db';
import { withOwnWeights } from '../core/equipment/catalog';
import { resetExercises } from '../core/library/edit';
import { byId, type Exercise } from '../core/library/exercise';
import { START_EXERCISES } from '../core/library/start-exercises';
import { REST_SHARE, withRestShare } from '../core/workout/balance';
import { learnedRest, restResults } from '../core/workout/rest-share';
import { NOTICE } from '../i18n/de';
import { equipment } from './equipment.svelte';
import { historyLog } from './history.svelte';
import { LiveStore } from './live-store.svelte';
import { settings } from './settings.svelte';

class Library extends LiveStore<readonly Exercise[]> {
  /** Übungen mit eigenem Equipment als Gerät folgen dessen Schalter „Mit Gewichten“ (E-165). */
  readonly exercises = $derived(withOwnWeights(this.data, equipment.data.locations));

  /** Ergebnisse, aus denen der Pausenanteil gelernt wird, neueste zuerst (E-266). */
  readonly restResults = $derived(restResults(historyLog.list, this.exercises));
  /** Pausenanteil in Prozent, mit dem die App schätzt: fest eingestellt, gelernt oder der übliche. */
  readonly restPercent = $derived(
    settings.data.restPercent === 'auto' ? (learnedRest(this.restResults) ?? REST_SHARE * 100) : settings.data.restPercent,
  );

  /** Dieselben Übungen nach Kennung, einmal je Stand, mit dem Pausenanteil für Schätzungen. */
  readonly byId = $derived(withRestShare(byId(this.exercises), this.restPercent / 100));

  /** Wie viele Standardübungen geändert sind (E-274). */
  readonly changed = $derived(resetExercises(this.data, START_EXERCISES).length);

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

  /** Alle Standardübungen zurück auf den Standard; Gewichte, 1RM, Max-Wdh und Tempo bleiben. */
  async reset(): Promise<void> {
    await resetStandardExercises(this.db);
  }

  async remove(id: string): Promise<void> {
    await deleteExercise(this.db, id);
  }
}

export const library = new Library();
