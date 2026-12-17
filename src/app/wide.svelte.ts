// PC-Anordnung ab 1100 px Breite (Doku 15 „Handy und PC“, Entwurf P-PCEditor): Bibliothek links, Bilanz rechts.
export const WIDE_QUERY = '(min-width: 1100px)';

class Wide {
  on = $state(false);

  constructor() {
    const mq = matchMedia(WIDE_QUERY);
    this.on = mq.matches;
    mq.addEventListener('change', (e) => {
      this.on = e.matches;
    });
  }
}

export const wide = new Wide();
