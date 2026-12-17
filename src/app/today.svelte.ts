// Der heutige Tag für die ganze Oberfläche (B-028, P-17): springt um Mitternacht weiter und wird beim
// Zurückkehren in die App neu bestimmt; Handys halten Zeitgeber im Hintergrund an.
import { msUntilTomorrow, todayIso } from '../adapters/clock';

class Today {
  iso = $state(todayIso());

  constructor() {
    this.#tick();
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') this.iso = todayIso();
    });
  }

  #tick = (): void => {
    this.iso = todayIso();
    // Eine Sekunde Luft, damit der Zeitgeber nicht knapp vor Mitternacht feuert.
    setTimeout(this.#tick, msUntilTomorrow() + 1000);
  };
}

export const currentDay = new Today();
