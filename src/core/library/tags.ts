// Tags zum Filtern (E-169): Body Focus und Equipment neben den Mustern. Beide folgen aus dem Steckbrief, damit nichts
// doppelt gepflegt wird: Equipment aus dem Gerät, Body Focus aus den Mustern (überschreibbar mit `focus`).
import { type BodyFocus, type Exercise, loadKindOf, type Pattern, type PatternFamily } from './exercise';

/** Tag-Kategorie „Equipment“: grobe Gruppen, das genaue Equipment steht im Steckbrief. */
export const EQUIP_TAGS = ['bodyweight', 'kettlebell', 'dumbbell', 'barbell', 'ball', 'oddObject', 'erg'] as const;
export type EquipTag = (typeof EQUIP_TAGS)[number];

export function equipTagOf(e: Pick<Exercise, 'equipment' | 'ownWeights'>): EquipTag {
  const kind = loadKindOf(e);
  if (kind !== 'weights') return kind === 'none' ? 'erg' : 'bodyweight';
  const q = e.equipment;
  if (q === 'kettlebell' || q === 'dumbbell' || q === 'barbell') return q;
  if (q === 'wallBall' || q === 'medBall' || q === 'slamBall') return 'ball';
  // Sandbag, Sled und eigenes Equipment mit Gewichten.
  return 'oddObject';
}

const REGION: Record<Pattern, BodyFocus> = {
  squat: 'lower',
  lunge: 'lower',
  hinge: 'lower',
  gait: 'lower',
  jump: 'lower',
  pushH: 'upper',
  pushV: 'upper',
  pullH: 'upper',
  pullV: 'upper',
  core: 'core',
  carry: 'full',
};

/** Vorschlag aus den Mustern: Region des Hauptmusters; kommt über ein Nebenmuster Ober- zu Unterkörper dazu, Full. */
export function suggestedFocus(e: Pick<Exercise, 'primary' | 'secondary'>): BodyFocus | undefined {
  if (!e.primary) return undefined;
  const main = REGION[e.primary];
  if (main !== 'upper' && main !== 'lower') return main;
  const other = main === 'upper' ? 'lower' : 'upper';
  return e.secondary.some((s) => REGION[s.pattern] === other) ? 'full' : main;
}

export const focusOf = (e: Pick<Exercise, 'primary' | 'secondary' | 'focus'>): BodyFocus | undefined => e.focus ?? suggestedFocus(e);

/** Gewählte Tags je Kategorie; eine leere Kategorie filtert nicht. */
export interface TagFilter {
  readonly families: readonly PatternFamily[];
  readonly focus: readonly BodyFocus[];
  readonly equip: readonly EquipTag[];
}
export const NO_TAGS: TagFilter = { families: [], focus: [], equip: [] };
export const hasTags = (t: TagFilter): boolean => t.families.length + t.focus.length + t.equip.length > 0;

/** An- oder abwählen. */
export const toggled = <T>(list: readonly T[], x: T): T[] => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x]);

/** Übung: je Kategorie mindestens ein gewählter Tag, über die Kategorien hinweg alle. */
export const anyTag = <T>(chosen: readonly T[], has: readonly (T | undefined)[]): boolean =>
  !chosen.length || chosen.some((x) => has.includes(x));

/** Workout: jeder gewählte Tag kommt in mindestens einer seiner Übungen vor (wie bisher bei den Mustern, E-058). */
export const allTags = <T>(chosen: readonly T[], has: readonly T[]): boolean => chosen.every((x) => has.includes(x));
