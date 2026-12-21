// Orte mit eigenem Equipment und Körpergewicht für die Oberfläche (Doku 14, E-154). Liest live aus der Datenbank.
import { liveQuery, type Subscription } from 'dexie';
import {
  deleteLocation,
  type EquipmentData,
  loadEquipment,
  renameOwnGear,
  saveBodyweight,
  savePlace,
  setFilterPlace,
  updatePlace,
  type WorkoutDb,
} from '../adapters/db';
import { newId } from '../adapters/ids';
import { copyPlace, mapGear, newPlace, withGear, withoutGear } from '../core/equipment/catalog';
import { type Bodyweight, type Gear, type Location, latestBodyweight } from '../core/equipment/location';

class EquipmentStore {
  data = $state.raw<EquipmentData>({ locations: [], filterId: undefined, bodyweights: [] });
  status = $state<'loading' | 'ready' | 'error'>('loading');
  #db: WorkoutDb | undefined;
  #sub: Subscription | undefined;

  /** Ort des Ort-Chips in Workouts und Übungen (E-151). */
  readonly filterPlace = $derived(this.data.locations.find((l) => l.id === this.data.filterId));
  readonly bodyweight = $derived(latestBodyweight(this.data.bodyweights));

  init(db: WorkoutDb): void {
    this.#db = db;
    this.#sub?.unsubscribe();
    this.#sub = liveQuery(() => loadEquipment(db)).subscribe({
      next: (d) => {
        this.data = d;
        this.status = 'ready';
      },
      error: (e: unknown) => {
        console.error('Ausstattung ließ sich nicht laden:', e);
        this.status = 'error';
      },
    });
  }

  /** Ort nach Kennung; ein gelöschter Ort gilt als „kein Ort“ (E-154). */
  location(id: string | undefined): Location | undefined {
    return id === undefined ? undefined : this.data.locations.find((l) => l.id === id);
  }

  get #store(): WorkoutDb {
    if (!this.#db) throw new Error('Ausstattung nicht geladen');
    return this.#db;
  }

  /** Ort ändern, immer auf dem gespeicherten Stand (B-050). */
  async update(id: string, change: (place: Location) => Location): Promise<void> {
    await updatePlace(this.#store, id, change);
  }

  async create(name: string, from?: Location): Promise<Location> {
    const place = from ? copyPlace(from, newId(), name) : newPlace(newId(), name);
    await savePlace(this.#store, place);
    return place;
  }

  async remove(id: string): Promise<void> {
    await deleteLocation(this.#store, id);
  }

  async setFilter(id: string | undefined): Promise<void> {
    await setFilterPlace(this.#store, id);
  }

  /** Equipment am Ort ändern oder anlegen. */
  async saveGear(placeId: string, g: Gear): Promise<void> {
    await this.update(placeId, (p) => withGear(p, g));
  }

  /** Eigenes Equipment umbenennen; Übungen und „Nutzbar als“ ziehen mit, in einer Transaktion (E-165, B-074). */
  async rename(placeId: string, gearId: string, name: string): Promise<void> {
    await renameOwnGear(this.#store, placeId, gearId, name);
  }

  /** Equipment auf dem gespeicherten Stand ändern (B-067), z. B. Chips einer Mehrfachauswahl. */
  async changeGear(placeId: string, gearId: string, f: (g: Gear) => Gear): Promise<void> {
    await this.update(placeId, (p) => mapGear(p, gearId, f));
  }

  async removeGear(placeId: string, gearId: string): Promise<void> {
    await this.update(placeId, (p) => withoutGear(p, gearId));
  }

  async saveBodyweight(b: Bodyweight): Promise<void> {
    await saveBodyweight(this.#store, b);
  }
}

export const equipment = new EquipmentStore();
