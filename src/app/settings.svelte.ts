import { applyTheme, loadSettings, saveSettings } from '../adapters/settings-store';
import type { Settings } from '../core/settings';
import { EX } from '../i18n/de';
import { problem } from './problems';

/** Was im Profil eingestellt ist (E-199, E-200): gilt sofort und bleibt auf diesem Gerät. */
class SettingsStore {
  data = $state.raw<Settings>(loadSettings());
  /** Letzter Fehler beim Speichern; steht an der Zeile, die ihn ausgelöst hat (P-19). */
  error = $state.raw<{ name: keyof Settings; text: string } | undefined>();

  constructor() {
    applyTheme(this.data.theme);
  }

  /** Lässt sich nichts speichern, gilt die Wahl bis zum Neuladen. */
  set<K extends keyof Settings>(name: K, value: Settings[K]): void {
    this.data = { ...this.data, [name]: value };
    applyTheme(this.data.theme);
    try {
      saveSettings(this.data);
      this.error = undefined;
    } catch (e) {
      this.error = { name, text: problem(EX.saveError, e) };
    }
  }
}

export const settings = new SettingsStore();
