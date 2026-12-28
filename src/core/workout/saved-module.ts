// Gespeicherte Module (E-285, docs/spezifikation/bibliothek.md „Module speichern“): ein Modul mit Namen, das als Kopie in jedes
// Workout kommt. Der Name ist der eigene Titel des Moduls.
import { type Parsed, parseWith } from '../parse';
import { sameContent } from '../same';
import * as z from '../schema';
import type { Module } from '../timer/model';
import { sameName } from './collection';
import { copyOf, DIRECT, newModule, ROLES } from './edit';
import { ModuleSchema, type StoredWorkout } from './schema';

const SavedModuleSchema = z.object({
  id: z.string().check(z.minLength(1)),
  module: ModuleSchema.check(z.refine((m) => !!m.title.trim(), 'ohne Namen')),
  v: z.literal(1),
});

export interface SavedModule {
  readonly id: string;
  readonly module: Module;
  readonly v: 1;
}

export const parseSavedModule = (x: unknown): Parsed<SavedModule> => parseWith(SavedModuleSchema, x);

/** „AMRAP in der Restzeit“ läuft nur mit dem Modul davor; ohne Übungen gibt es nichts wieder zu brauchen, auch bei Pause. */
export const canSave = (m: Module): boolean => m.entries.length > 0 && m.format.kind !== 'amrapUntilCap';

export const findNamed = (list: readonly SavedModule[], name: string): SavedModule | undefined =>
  list.find((s) => sameName(s.module.title, name));

/** Der Übergang gehört zum Workout und bleibt dort. */
export const toSaved = (id: string, m: Module, name: string): SavedModule => ({
  id,
  module: { ...m, title: name.trim(), transition: DIRECT },
  v: 1,
});

type Role = (typeof ROLES)[number];
/** Pause und unbekannte Rollen aus eingelesenem Text („Timer“) stehen wie der Hauptteil. */
export const roleOf = (m: Module): Role => ROLES.find((r) => r === m.role) ?? 'Hauptteil';
const rank = (m: Module) => ROLES.indexOf(roleOf(m));

/** Nach Rolle in der Reihenfolge eines Workouts; leere Gruppen fehlen. */
export const groupByRole = <T extends { readonly module: Module }>(list: readonly T[]): { readonly role: Role; readonly list: T[] }[] =>
  ROLES.map((role) => ({ role, list: list.filter((s) => roleOf(s.module) === role) })).filter((g) => g.list.length);

/** Setzt eine Kopie nach ihrer Rolle ein: hinter das letzte Modul, das vor ihr kommt oder dieselbe Rolle hat. */
export function insertModule(w: StoredWorkout, m: Module, newId: () => string): { readonly workout: StoredWorkout; readonly id: string } {
  const copy = copyOf(m, newId);
  const put = (at: number, gone: number) => ({
    workout: { ...w, modules: [...w.modules.slice(0, at), copy, ...w.modules.slice(at + gone)] },
    id: copy.id,
  });
  // Ein neues Workout bringt ein leeres Modul mit; unberührt macht es dem Hauptteil Platz.
  const blank = roleOf(m) === 'Hauptteil' ? w.modules.findIndex((x) => sameContent(x, newModule(x.id))) : -1;
  if (blank >= 0) return put(blank, 1);
  let at = w.modules.findLastIndex((x) => rank(x) <= rank(m)) + 1;
  // Der „AMRAP in der Restzeit“ braucht sein Modul direkt davor (E-102).
  while (w.modules[at]?.format.kind === 'amrapUntilCap') at++;
  return put(at, 0);
}
