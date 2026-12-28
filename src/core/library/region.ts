// Körperregionen der Figur (E-291, Doku 11): Sie folgen nur aus den Bewegungsmustern, bei keiner Übung trägt man Muskeln ein (E-048).
import type { Pattern, PatternFamily } from './exercise';
import { familyOf } from './exercise';

export const REGIONS = ['press', 'pull', 'core', 'quads', 'glutes', 'hamstrings', 'calves', 'grip'] as const;
export type Region = (typeof REGIONS)[number];

/** Welche Muster eine Region belasten. Beim Ziehen und Heben halten die Unterarme das Gewicht, nicht nur beim Tragen. */
export const REGION_FAMILIES: Readonly<Record<Region, readonly PatternFamily[]>> = {
  press: ['push'],
  pull: ['pull'],
  core: ['core'],
  quads: ['squat', 'lunge'],
  glutes: ['squat', 'lunge', 'hinge'],
  hamstrings: ['hinge'],
  calves: ['jump', 'gait'],
  grip: ['pull', 'hinge', 'carry'],
};

/** Regionen, die diese Muster belasten, jede einmal: Ein Squat Clean ist Squat und Hinge, das Gesäß arbeitet trotzdem nur einmal. */
export const regionsOf = (patterns: readonly Pattern[]): Region[] =>
  REGIONS.filter((r) => patterns.some((p) => REGION_FAMILIES[r].includes(familyOf(p))));
