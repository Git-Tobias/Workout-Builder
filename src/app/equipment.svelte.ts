// Orte, Ausstattung und Körpergewicht für die Oberfläche (Doku 14). Liest live aus der Datenbank wie die Bibliothek.
import { liveQuery, type Subscription } from 'dexie';
import {
  deleteLocation,
  type EquipmentData,
  loadEquipment,
  saveBodyweight,
  saveLocation,
  setActiveLocation,
  type WorkoutDb,
} from '../adapters/db';
import { newId } from '../adapters/ids';
import { type Bodyweight, copyLocation, type Gear, type Location, latestBodyweight, newLocation } from '../core/equipment/location';

class EquipmentStore {
  data = $state.raw<EquipmentData>({ locations: [], activeId: undefined, bodyweights: [] });
  status = $state<'loading' | 'ready' | 'error'>('loading');
  #db: WorkoutDb | undefined;
  #sub: Subscription | undefined;

  readonly active = $derived(this.data.locations.find((l) => l.id === this.data.activeId));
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

  location(id: string): Location | undefined {
    return this.data.locations.find((l) => l.id === id);
  }

  get #store(): WorkoutDb {
    if (!this.#db) throw new Error('Ausstattung nicht geladen');
    return this.#db;
  }

  async save(loc: Location): Promise<void> {
    await saveLocation(this.#store, loc);
  }

  /** Neuer Ort; der erste wird gleich aktiv, damit Runden und Filter sofort greifen. */
  async create(name: string, from?: Location): Promise<Location> {
    const loc = from ? copyLocation(from, newId(), name, () => newId()) : newLocation(newId(), name);
    await this.save(loc);
    if (!this.data.activeId) await this.setActive(loc.id);
    return loc;
  }

  async remove(id: string): Promise<void> {
    await deleteLocation(this.#store, id);
  }

  async setActive(id: string): Promise<void> {
    await setActiveLocation(this.#store, id);
  }

  async saveGear(locId: string, gear: Gear): Promise<void> {
    const loc = this.location(locId);
    if (!loc) throw new Error('Ort nicht gefunden');
    const has = loc.gear.some((g) => g.id === gear.id);
    await this.save({ ...loc, gear: has ? loc.gear.map((g) => (g.id === gear.id ? gear : g)) : [...loc.gear, gear] });
  }

  async removeGear(locId: string, gearId: string): Promise<void> {
    const loc = this.location(locId);
    if (loc) await this.save({ ...loc, gear: loc.gear.filter((g) => g.id !== gearId) });
  }

  async saveBodyweight(b: Bodyweight): Promise<void> {
    await saveBodyweight(this.#store, b);
  }
}

export const equipment = new EquipmentStore();
