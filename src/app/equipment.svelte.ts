// Orte mit eigenem Equipment und Körpergewicht für die Oberfläche (Doku 14, E-154). Liest live aus der Datenbank.
import {
  deleteLocation,
  type EquipmentData,
  loadEquipment,
  renameOwnGear,
  saveBodyweight,
  savePlace,
  setFilterPlace,
  updatePlace,
} from '../adapters/db';
import { newId } from '../adapters/ids';
import { copyPlace, mapGear, newPlace, withGear, withoutGear } from '../core/equipment/catalog';
import { type Bodyweight, type Gear, type Location, latestBodyweight } from '../core/equipment/location';
import { NOTICE } from '../i18n/de';
import { LiveStore } from './live-store.svelte';

class EquipmentStore extends LiveStore<EquipmentData> {
  constructor() {
    super({ locations: [], filterId: undefined, bodyweights: [] }, loadEquipment, NOTICE.loadError.equipment);
  }

  /** Ort des Ort-Chips in Workouts und Übungen (E-151). */
  readonly filterPlace = $derived(this.data.locations.find((l) => l.id === this.data.filterId));
  readonly bodyweight = $derived(latestBodyweight(this.data.bodyweights));

  /** Ort nach Kennung; ein gelöschter Ort gilt als „kein Ort“ (E-154). */
  location(id: string | undefined): Location | undefined {
    return id === undefined ? undefined : this.data.locations.find((l) => l.id === id);
  }

  /** Ort ändern, immer auf dem gespeicherten Stand (B-050). */
  async update(id: string, change: (place: Location) => Location): Promise<void> {
    await updatePlace(this.db, id, change);
  }

  async create(name: string, from?: Location): Promise<Location> {
    const place = from ? copyPlace(from, newId(), name) : newPlace(newId(), name);
    await savePlace(this.db, place);
    return place;
  }

  async remove(id: string): Promise<void> {
    await deleteLocation(this.db, id);
  }

  async setFilter(id: string | undefined): Promise<void> {
    await setFilterPlace(this.db, id);
  }

  /** Equipment am Ort ändern oder anlegen. */
  async saveGear(placeId: string, g: Gear): Promise<void> {
    await this.update(placeId, (p) => withGear(p, g));
  }

  /** Eigenes Equipment umbenennen; Übungen und „Nutzbar als“ ziehen mit, in einer Transaktion (E-165, B-074). */
  async rename(placeId: string, gearId: string, name: string): Promise<void> {
    await renameOwnGear(this.db, placeId, gearId, name);
  }

  /** Equipment auf dem gespeicherten Stand ändern (B-067), z. B. Chips einer Mehrfachauswahl. */
  async changeGear(placeId: string, gearId: string, f: (g: Gear) => Gear): Promise<void> {
    await this.update(placeId, (p) => mapGear(p, gearId, f));
  }

  async removeGear(placeId: string, gearId: string): Promise<void> {
    await this.update(placeId, (p) => withoutGear(p, gearId));
  }

  async saveBodyweight(b: Bodyweight): Promise<void> {
    await saveBodyweight(this.db, b);
  }
}

export const equipment = new EquipmentStore();
