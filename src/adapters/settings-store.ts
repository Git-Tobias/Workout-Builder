import { DEFAULT_SETTINGS, parseSettings, type Settings, type Theme } from '../core/settings';

// localStorage statt Datenbank: Die Darstellung muss vor dem ersten Bild feststehen.
const KEY = 'wb.settings.v1';

export function loadSettings(): Settings {
  try {
    return parseSettings(localStorage.getItem(KEY));
  } catch (err) {
    console.warn('Einstellungen nicht lesbar', err);
    return DEFAULT_SETTINGS;
  }
}

/** Wirft, wenn der Speicher voll oder gesperrt ist; die Seite zeigt den Fehler (P-19). */
export function saveSettings(s: Settings): void {
  localStorage.setItem(KEY, JSON.stringify(s));
}

/** Die Farben stehen in theme.css; „auto“ überlässt die Wahl dem System. */
export function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
}
