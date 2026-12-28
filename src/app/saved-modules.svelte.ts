// Gespeicherte Module für die Oberfläche (E-285).
import { deleteModule, loadModules, saveModule } from '../adapters/db';
import { newId } from '../adapters/ids';
import type { Module } from '../core/timer/model';
import { nameProblem } from '../core/workout/collection';
import { findNamed, type SavedModule, toSaved } from '../core/workout/saved-module';
import { MAX_TITLE } from '../core/workout/schema';
import { EDIT_PROBLEM, MOD, NOTICE } from '../i18n/de';
import { LiveStore } from './live-store.svelte';

class SavedModuleStore extends LiveStore<readonly SavedModule[]> {
  constructor() {
    super([], loadModules, NOTICE.loadError.modules);
  }

  /** Nach Name. */
  get list(): readonly SavedModule[] {
    return this.data;
  }

  /** Prüft den getippten Namen gegen alle anderen; beim Speichern ist ein vorhandener erlaubt, er ersetzt. */
  readName(text: string, others: readonly SavedModule[] = []): { ok: true } | { ok: false; error: string } {
    const taken = others.map((s) => s.module.title);
    const problem = nameProblem(text, taken, MAX_TITLE);
    return problem ? { ok: false, error: problem === 'taken' ? EDIT_PROBLEM.nameTaken : MOD.invalid } : { ok: true };
  }

  /** Speichert unter diesem Namen, gleicher Name ersetzt. Zurück kommt, was es rückgängig macht. */
  async save(m: Module, name: string): Promise<() => Promise<void>> {
    const before = findNamed(this.list, name);
    const now = toSaved(before?.id ?? newId(), m, name);
    await saveModule(this.db, now);
    return () => (before ? saveModule(this.db, before) : this.remove(now.id));
  }

  async rename(s: SavedModule, name: string): Promise<void> {
    await saveModule(this.db, toSaved(s.id, s.module, name));
  }

  async remove(id: string): Promise<void> {
    await deleteModule(this.db, id);
  }
}

export const savedModules = new SavedModuleStore();
