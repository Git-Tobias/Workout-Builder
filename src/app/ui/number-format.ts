import { readClock, typeClock } from '../../core/timer/format';
import { min } from '../../i18n/de';

/** Eigene Schreibweise einer Zahl im Zähler: wie sie dasteht und was Getipptes heißt (E-320). */
export interface NumberFormat {
  show: (v: number) => string;
  /** undefined: nicht zu lesen, der alte Wert bleibt. */
  read: (text: string, max: number) => number | undefined;
  /** Ordnet den Text schon beim Tippen. */
  typing?: (text: string) => string;
}

/** Sekunden als m:ss. */
export const CLOCK: NumberFormat = { show: min, read: readClock, typing: typeClock };
