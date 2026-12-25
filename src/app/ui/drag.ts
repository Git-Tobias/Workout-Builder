/** So weit und so schnell (px je ms) muss ein kurzer Wisch mindestens sein. */
const FLICK_PX = 20;
const FLICK_SPEED = 0.5;
/** Wer länger stehen bleibt, bevor er loslässt, wischt nicht mehr. */
const FLICK_MS = 80;

/** Ein Finger auf einer Achse (E-221, E-226): wie weit gezogen und ob das Loslassen zählt. */
export class Drag {
  distance = 0;
  readonly #from: number;
  #movedAt: number;
  #speed = 0;

  constructor(from: number, time: number) {
    this.#from = from;
    this.#movedAt = time;
  }

  move(to: number, time: number): void {
    const next = to - this.#from;
    this.#speed = (next - this.distance) / Math.max(1, time - this.#movedAt);
    this.#movedAt = time;
    this.distance = next;
  }

  /** Weit genug gezogen oder kurz und schnell in dieselbe Richtung gewischt. */
  counts(time: number, enoughPx: number): boolean {
    const way = Math.abs(this.distance);
    const flick = way > FLICK_PX && this.#speed * Math.sign(this.distance) > FLICK_SPEED && time - this.#movedAt < FLICK_MS;
    return way > enoughPx || flick;
  }
}
