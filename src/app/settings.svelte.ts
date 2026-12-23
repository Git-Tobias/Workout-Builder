import { applyTheme, loadSettings, saveSettings } from '../adapters/settings-store';
import type { Settings } from '../core/settings';

/** Kurze Vorbereitung vor Zeit-Übungen in Sekunden; im Editor je Übung änderbar, 0 = keine (E-123). Noch nicht einstellbar. */
export const HOLD_PREP_SEC = 3;

/** Einstellungen aus dem Profil (E-199): gelten sofort und bleiben auf diesem Gerät. */
class SettingsStore {
  data = $state.raw<Settings>(loadSettings());

  constructor() {
    applyTheme(this.data.theme);
  }

  /** Wirft, wenn sich nichts speichern lässt; die Wahl gilt dann bis zum Neuladen. */
  set(change: Partial<Settings>): void {
    this.data = { ...this.data, ...change };
    applyTheme(this.data.theme);
    saveSettings(this.data);
  }
}

export const settings = new SettingsStore();
