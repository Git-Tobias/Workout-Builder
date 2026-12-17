// Meldungen, die eine Seite überleben müssen (P-19): Fehler beim Speichern nach dem Workout oder beim
// Verlassen des Editors. App zeigt sie oben auf jeder Seite, bis sie geschlossen oder überholt werden.
class Notice {
  text = $state('');

  /** Meldet einen Fehler sichtbar und mit Ursache in der Konsole (ohne sensible Daten). */
  report(message: string, e: unknown): void {
    console.error(message, e);
    this.text = `${message} ${String(e)}`;
  }

  clear(): void {
    this.text = '';
  }
}

export const notice = new Notice();
