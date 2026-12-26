// Lange Listen in Stücken: Der erste Bildschirm steht sofort da, der Rest folgt Bild für Bild, damit die App dabei
// auf jeden Tipp antwortet (E-256). Nach Zurück gleich alles, sonst fände der Browser die alte Stelle nicht (E-187).
import { router } from '../router.svelte';

const FIRST = 30;
const STEP = 60;

/** So viele Zeilen sind gerade zu zeigen; `total` = die längste der Listen. */
export function growing(total: () => number): { readonly count: number } {
  let count = $state(router.returned ? Number.POSITIVE_INFINITY : FIRST);
  $effect(() => {
    if (count >= total()) return;
    const next = requestAnimationFrame(() => (count += STEP));
    return () => cancelAnimationFrame(next);
  });
  return {
    get count() {
      return count;
    },
  };
}
