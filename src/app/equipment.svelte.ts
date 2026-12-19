// Equipment-Katalog, Orte und Körpergewicht für die Oberfläche (Doku 14, E-151). Liest live aus der Datenbank.
import { liveQuery, type Subscription } from 'dexie';
import {
  deleteLocation,
  type EquipmentData,
  loadEquipment,
  saveBodyweight,
  saveEquipment,
  setActiveLocation,
  setFilterPlace,
  type WorkoutDb,
} from '../adapters/db';
import { newId } from '../adapters/ids';
import {
  copyPlace,
  type GearDef,
  loadAt,
  newPlace,
  type Place,
  type PlaceGear,
  placeGearFor,
  withoutGear,
} from '../core/equipment/catalog';
import { type Bodyweight, type Location, latestBodyweight } from '../core/equipment/location';

class EquipmentStore {
  data = $state.raw<EquipmentData>({ defs: [], places: [], locations: [], activeId: undefined, filterId: undefined, bodyweights: [] });
  status = $state<'loading' | 'ready' | 'error'>('loading');
  #db: WorkoutDb | undefined;
  #sub: Subscription | undefined;

  readonly active = $derived(this.data.locations.find((l) => l.id === this.data.activeId));
  /** Ort des Ort-Chips in Workouts und Übungen (E-151). */
  readonly filterPlace = $derived(this.data.locations.find((l) => l.id === this.data.filterId));
  readonly bodyweight = $derived(latestBodyweight(this.data.bodyweights));
  readonly defById = $derived(new Map(this.data.defs.map((d) => [d.id, d])));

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

  /** Aufgelöste Ansicht eines Ortes (für Rechnen und Anzeige). */
  location(id: string): Location | undefined {
    return this.data.locations.find((l) => l.id === id);
  }

  place(id: string): Place | undefined {
    return this.data.places.find((p) => p.id === id);
  }

  def(id: string): GearDef | undefined {
    return this.defById.get(id);
  }

  /** Orte, an denen das Equipment ausgewählt ist, mit seinem Eintrag dort. */
  placesWith(defId: string): { place: Place; entry: PlaceGear }[] {
    return this.data.places.flatMap((place) => {
      const entry = place.gear.find((g) => g.gear === defId);
      return entry ? [{ place, entry }] : [];
    });
  }

  get #store(): WorkoutDb {
    if (!this.#db) throw new Error('Ausstattung nicht geladen');
    return this.#db;
  }

  async savePlace(place: Place): Promise<void> {
    await saveEquipment(this.#store, { places: [place] });
  }

  async saveDef(def: GearDef): Promise<void> {
    await saveEquipment(this.#store, { defs: [def] });
  }

  /** Neue Gewichtsart: Gewichte der alten Art an allen Orten verwerfen (die Seite fragt vorher nach). */
  async setKind(def: GearDef, kind: GearDef['kind']): Promise<void> {
    const next = { ...def, kind };
    const places = this.placesWith(def.id).map(({ place }) => ({
      ...place,
      gear: place.gear.map((g) => (g.gear === def.id ? { ...g, load: loadAt(g, next) } : g)),
    }));
    await saveEquipment(this.#store, { defs: [next], places });
  }

  /** Eigenes Equipment löschen: auch an allen Orten und aus allen Bedingungen. */
  async removeDef(defId: string): Promise<void> {
    const places = this.placesWith(defId).map(({ place }) => withoutGear(place, defId));
    await saveEquipment(this.#store, { places, removeDef: defId });
  }

  /** Neuer Ort; der erste wird gleich aktiv, damit Runden und Filter sofort greifen. */
  async create(name: string, from?: Place): Promise<Place> {
    const place = from ? copyPlace(from, newId(), name) : newPlace(newId(), name);
    await this.savePlace(place);
    if (!this.data.activeId) await this.setActive(place.id);
    return place;
  }

  async remove(id: string): Promise<void> {
    await deleteLocation(this.#store, id);
  }

  async setFilter(id: string | undefined): Promise<void> {
    await setFilterPlace(this.#store, id);
  }

  async setActive(id: string): Promise<void> {
    await setActiveLocation(this.#store, id);
  }

  /** Eintrag am Ort ändern oder anlegen. */
  async savePlaceGear(placeId: string, entry: PlaceGear): Promise<void> {
    const place = this.place(placeId);
    if (!place) throw new Error('Ort nicht gefunden');
    const has = place.gear.some((g) => g.gear === entry.gear);
    await this.savePlace({ ...place, gear: has ? place.gear.map((g) => (g.gear === entry.gear ? entry : g)) : [...place.gear, entry] });
  }

  /** Hantelscheiben am Ort auswählen (Hinweis bei Scheiben/Stapel ohne Scheiben). */
  async addToPlace(placeId: string, def: GearDef): Promise<void> {
    await this.savePlaceGear(placeId, placeGearFor(def));
  }

  async removeFromPlace(placeId: string, defId: string): Promise<void> {
    const place = this.place(placeId);
    if (place) await this.savePlace(withoutGear(place, defId));
  }

  async saveBodyweight(b: Bodyweight): Promise<void> {
    await saveBodyweight(this.#store, b);
  }
}

export const equipment = new EquipmentStore();
