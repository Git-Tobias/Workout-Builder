// Orte mit eigenem Equipment und Körpergewicht für die Oberfläche (Doku 14, E-153). Liest live aus der Datenbank.
import { liveQuery, type Subscription } from 'dexie';
import {
  deleteLocation,
  type EquipmentData,
  loadEquipment,
  saveBodyweight,
  savePlace,
  setFilterPlace,
  type WorkoutDb,
} from '../adapters/db';
import { newId } from '../adapters/ids';
import { copyPlace, newPlace, withGear, withoutGear } from '../core/equipment/catalog';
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

  /** Ort nach Kennung; ein gelöschter Ort gilt als „kein Ort“ (E-153). */
  location(id: string | undefined): Location | undefined {
    return id === undefined ? undefined : this.data.locations.find((l) => l.id === id);
  }

  get #store(): WorkoutDb {
    if (!this.#db) throw new Error('Ausstattung nicht geladen');
    return this.#db;
  }

  async savePlace(place: Location): Promise<void> {
    await savePlace(this.#store, place);
  }

  async create(name: string, from?: Location): Promise<Location> {
    const place = from ? copyPlace(from, newId(), name) : newPlace(newId(), name);
    await this.savePlace(place);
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
    const place = this.location(placeId);
    if (!place) throw new Error('Ort nicht gefunden');
    await this.savePlace(withGear(place, g));
  }

  async removeGear(placeId: string, gearId: string): Promise<void> {
    const place = this.location(placeId);
    if (place) await this.savePlace(withoutGear(place, gearId));
  }

  async saveBodyweight(b: Bodyweight): Promise<void> {
    await saveBodyweight(this.#store, b);
  }
}

export const equipment = new EquipmentStore();
