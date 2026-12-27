/** Um so viel wird das Bild mindestens kürzer, wenn die Tastatur kommt; die Adresszeile des Browsers macht viel weniger aus. */
const KEYBOARD_PX = 150;

/**
 * Tastatur am Handy (E-272). Dank `interactive-widget` in index.html macht der Browser die Seite um ihre Höhe kürzer.
 * Hier kommt dazu: Das Feld rückt in den Rest, und `data-keyboard` an der Seite lässt feste Leisten Platz machen (theme.css).
 * Gemessen wird die Höhe, nicht der Fokus: Die Zurück-Taste schließt die Tastatur, der Fokus bleibt aber im Feld.
 */
export function watchKeyboard(): void {
  const touch = matchMedia('(pointer: coarse)');
  let width = innerWidth;
  let full = innerHeight;
  let open = false;

  addEventListener('resize', () => {
    if (innerWidth === width) full = Math.max(full, innerHeight);
    else {
      // Gedreht: Ohne Tastatur wäre die Seite jetzt fast so hoch wie eben breit. Fehlt viel, ist die Tastatur noch offen.
      const stillOpen = open && innerHeight < width * 0.7;
      full = innerHeight + (stillOpen ? KEYBOARD_PX : 0);
      width = innerWidth;
    }
    const field = document.activeElement?.closest('input, textarea');
    open = touch.matches && !!field && full - innerHeight >= KEYBOARD_PX;
    document.documentElement.toggleAttribute('data-keyboard', open);
    // Höhere Felder überlässt man dem Browser: Er hält die Schreibmarke im Bild.
    if (open && field && field.clientHeight < innerHeight / 2) field.scrollIntoView({ block: 'nearest' });
  });
}
