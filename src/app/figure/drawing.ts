import type { Region } from '../../core/library/region';

interface Side {
  readonly box: string;
  readonly hair: string;
  /** Kopf, Hände, Knie und Füße: gehören zu keiner Region. */
  readonly rest: string;
  readonly regions: Readonly<Partial<Record<Region, string>>>;
}
export interface Drawing {
  readonly front: Side;
  readonly back: Side;
}

/** Jede Figur ist eine eigene Datei, die erst kommt, wenn sie zu sehen ist (E-222). */
export const loadDrawing = async (figure: 'male' | 'female'): Promise<Drawing> =>
  (await (figure === 'male' ? import('./male.json') : import('./female.json'))).default;
