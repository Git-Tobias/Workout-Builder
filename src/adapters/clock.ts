/**
 * Wanduhr in ms. Bewusst nicht `performance.now()`: Das bleibt auf Handys im Ruhezustand
 * stehen und hat nach einem Neuladen einen anderen Nullpunkt. Das gespeicherte Ereignis-
 * Protokoll braucht eine Zeit, die über Schlaf und Neuladen hinweg weiterläuft.
 */
export const now = (): number => Date.now();
