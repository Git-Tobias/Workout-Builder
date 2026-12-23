// Übungen aus älteren Ständen der Datenbank.
import { withFocus } from './edit';
import { BODY_FOCUS, type BodyFocus, type Exercise, type Pattern, sortedPatterns } from './exercise';
import { suggestedFocus } from './tags';

/** Übung bis E-203: ein Hauptmuster, dazu Nebenmuster mit Faktor. */
export interface WithFactors {
  readonly primary?: Pattern | undefined;
  readonly secondary?: readonly { readonly pattern: Pattern; readonly factor: number }[];
}

/** Startübungen, bei denen ein Nebenmuster unter Faktor 1 zum vollen Muster wird, weil sie es ganz ausführen (E-204). */
const NOW_FULL: Readonly<Record<string, Pattern>> = {
  'wall-ball': 'pushV',
  'sumo-deadlift-high-pull': 'hinge',
  'kb-high-pull': 'hinge',
  'kb-clean-and-press': 'hinge',
  'single-arm-kb-clean-and-press': 'hinge',
  'bar-muscle-up': 'pushV',
  'ring-muscle-up': 'pushV',
  'jumping-lunge': 'lunge',
};

const regionOf = (p: Pattern) => suggestedFocus({ patterns: [p] })[0];

/** Vorschlag bis E-203: Hauptmuster zuerst, Nebenmuster jeder Größe dahinter. */
function focusBefore(primary: Pattern | undefined, others: readonly Pattern[]): BodyFocus[] {
  const main = primary && regionOf(primary);
  if (!main) return [];
  const more = others.map(regionOf);
  const wholeBody = (main === 'upper' && more.includes('lower')) || (main === 'lower' && more.includes('upper'));
  if (main === 'full' || wholeBody) return ['full'];
  return [main, ...BODY_FOCUS.filter((f) => f !== main && f !== 'full' && more.includes(f))];
}

/**
 * Was voll zählte, bleibt als Muster (E-202, E-204); kleinere Faktoren fallen weg. Der Body Focus bleibt, wie er war, auch wo
 * ihn bisher ein kleines Nebenmuster vorschlug (KB Swing = Lower und Core).
 */
export function withoutFactors(old: Exercise & WithFactors): Exercise {
  const { primary, secondary = [], ...rest } = old;
  // Schon im neuen Stand.
  if (rest.patterns) return rest;
  const full = secondary.filter((s) => s.factor >= 1 || NOW_FULL[old.id] === s.pattern).map((s) => s.pattern);
  const others = secondary.map((s) => s.pattern);
  return withFocus({ ...rest, patterns: sortedPatterns(primary ? [primary, ...full] : full) }, rest.focus ?? focusBefore(primary, others));
}
