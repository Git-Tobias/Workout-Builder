/**
 * Bittet den Browser, die Daten nie von selbst zu löschen, auch nicht bei vollem Speicher (E-207). Ohne diese Zusage darf er das;
 * solange es keinen Sync gibt, wäre alles weg. Chrome entscheidet still und sagt bei installierter App zu, deshalb bei jedem Start.
 */
export async function keepStorage(): Promise<void> {
  try {
    if (!(await navigator.storage?.persisted())) await navigator.storage?.persist();
  } catch (err) {
    console.warn('Dauerhafter Speicher nicht verfügbar', err);
  }
}
