// Eigenes Equipment umbenennen (E-165): Übungen und „Nutzbar als“ anderer Equipments ziehen den neuen Namen mit,
// solange kein anderes eigenes Equipment den alten Namen noch trägt (gleicher Name = dasselbe Gerät).
import { ownKindElsewhere, renameKindAt, renameKindIn } from '../core/equipment/catalog';
import type { Gear } from '../core/equipment/location';
import { ownKind } from '../core/library/exercise';
import { equipment } from './equipment.svelte';
import { library } from './library.svelte';

export async function renameGear(placeId: string, gear: Gear, name: string): Promise<void> {
  const locs = equipment.data.locations;
  await equipment.saveGear(placeId, { ...gear, name });
  if (gear.builtin || !gear.name) return;
  const from = ownKind(gear.name);
  const to = ownKind(name);
  if (from === to || ownKindElsewhere(locs, from, placeId, gear.id)) return;
  for (const l of locs) if (renameKindAt(l, from, to) !== l) await equipment.update(l.id, (p) => renameKindAt(p, from, to));
  for (const e of library.exercises) if (renameKindIn(e, from, to)) await library.update(e.id, (x) => renameKindIn(x, from, to) ?? x);
}
