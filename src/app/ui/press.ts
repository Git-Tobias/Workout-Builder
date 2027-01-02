/**
 * Ein Feld übernimmt seine Eingabe beim Verlassen. Verlässt man es mit einem Tipp auf eine Taste, geschieht das schon beim
 * Aufsetzen: Kommt dadurch darüber etwas dazu oder fällt weg, rutscht die Taste weg, und der Tipp geht ins Leere (B-248).
 * Deshalb wartet die Eingabe auf den Klick und gilt unmittelbar davor: Die Taste rechnet schon mit der neuen Zahl.
 */
let pressed = false;
let waiting: (() => void)[] = [];

function release(): void {
  pressed = false;
  const now = waiting;
  waiting = [];
  for (const f of now) f();
}

const options = { capture: true };
// Auch ein Tipp mit dem Finger meldet sich als `mousedown`, `mouseup`, `click`; erst dabei wechselt der Fokus.
addEventListener(
  'mousedown',
  () => {
    release();
    pressed = true;
  },
  options,
);
addEventListener('click', release, options);
// Kein Klick, wenn man woanders loslässt oder etwas zieht.
addEventListener('mouseup', () => setTimeout(release), options);
addEventListener('dragend', release, options);

/** Führt `f` sofort aus, während eines Tipps erst mit seinem Klick. */
export function afterPress(f: () => void): void {
  if (pressed) waiting.push(f);
  else f();
}

/** Wer eine Taste gedrückt hält, wartet nicht auf einen Klick: Was noch im Feld steht, gilt jetzt. */
export function settle(): void {
  if (document.activeElement instanceof HTMLInputElement) document.activeElement.blur();
  release();
}
