// „Fran entfernt · Rückgängig“ (E-225): statt einer Rückfrage vor kleinen Schritten. App zeigt die Leiste auf jeder Seite.
import { EX } from '../i18n/de';
import { notice } from './notice.svelte';

/** Lang genug zum Lesen und Tippen mit müden Händen, kurz genug, um nicht zu stören. */
const SHOWN_MS = 8000;

interface Offer {
  readonly text: string;
  readonly run: () => Promise<void>;
}

class Undo {
  offered = $state.raw<Offer | undefined>();
  #timer: ReturnType<typeof setTimeout> | undefined;

  /** Neues ersetzt, was gerade dasteht. */
  offer(text: string, run: () => Promise<void>): void {
    clearTimeout(this.#timer);
    this.offered = { text, run };
    this.#timer = setTimeout(() => (this.offered = undefined), SHOWN_MS);
  }

  /** Gilt nicht mehr, zum Beispiel weil die Seite zu ist; Neueres bleibt stehen. */
  withdraw(run: () => Promise<void>): void {
    if (this.offered?.run === run) this.offered = undefined;
  }

  async take(): Promise<void> {
    const offer = this.offered;
    clearTimeout(this.#timer);
    this.offered = undefined;
    try {
      await offer?.run();
    } catch (e) {
      notice.report(EX.saveError, e);
    }
  }
}

export const undo = new Undo();
