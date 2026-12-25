// Testdaten zum Ausprobieren (E-241): laden und entfernen. Der Inhalt kommt erst beim Laden dazu, damit die App klein startet.
import { addTestData, removeTestData, testDataDate } from '../adapters/test-data';
import { NOTICE } from '../i18n/de';
import { equipment } from './equipment.svelte';
import { library } from './library.svelte';
import { LiveStore } from './live-store.svelte';
import { settings } from './settings.svelte';
import { currentDay } from './today.svelte';

/** Tag, an dem die Testdaten geladen wurden; undefined = keine da. */
class TestDataStore extends LiveStore<string | undefined> {
  /** Übungen und Körpergewicht müssen da sein, sonst rechnet es mit den falschen. */
  readonly ready = $derived([this.status, library.status, equipment.status].every((s) => s === 'ready'));

  constructor() {
    super(undefined, testDataDate, NOTICE.loadError.testData);
  }

  async add(): Promise<void> {
    const { testData } = await import('./test-data/build');
    const today = currentDay.iso;
    const rows = testData({
      today,
      exercises: library.exercises,
      bodyweight: equipment.bodyweight?.kg,
      holdPrepSec: settings.data.holdPrepSec,
    });
    await addTestData(this.db, today, rows);
  }

  async remove(): Promise<void> {
    await removeTestData(this.db);
  }
}

export const testDataStore = new TestDataStore();
