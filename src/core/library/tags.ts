// Tags zum Filtern (E-169): Body Focus und Equipment neben den Mustern. Beide folgen aus dem Steckbrief, damit nichts
// doppelt gepflegt wird: Equipment aus dem Gerät, Body Focus aus den Mustern (überschreibbar mit `focus`).
import { BODY_FOCUS, type BodyFocus, type Exercise, loadKindOf, type Pattern, type PatternFamily } from './exercise';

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

/**
 * Vorschlag aus den Mustern, Hauptfokus zuerst (E-193): Region des Hauptmusters, dahinter die der Nebenmuster; kommt
 * Ober- zu Unterkörper dazu, Full.
 */
export function suggestedFocus(e: Pick<Exercise, 'primary' | 'secondary'>): BodyFocus[] {
  if (!e.primary) return [];
  const main = REGION[e.primary];
  const more = e.secondary.map((s) => REGION[s.pattern]);
  const wholeBody = (main === 'upper' && more.includes('lower')) || (main === 'lower' && more.includes('upper'));
  if (main === 'full' || wholeBody) return ['full'];
  return [main, ...BODY_FOCUS.filter((f) => f !== main && f !== 'full' && more.includes(f))];
}

type FocusFields = Pick<Exercise, 'primary' | 'secondary' | 'focus'>;
/** Alle Body Focus einer Übung, der Hauptfokus zuerst. */
export const focusOf = (e: FocusFields): readonly BodyFocus[] => e.focus ?? suggestedFocus(e);
/** Nur danach finden sich Workouts, sonst träfe „Core“ fast jedes (E-193). */
export const mainFocusOf = (e: FocusFields): BodyFocus | undefined => focusOf(e)[0];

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

/** Body Focus einer Übung an- oder abwählen: Full steht allein, es wählt die anderen ab und umgekehrt (E-193). */
export function toggleFocus(list: readonly BodyFocus[], f: BodyFocus): BodyFocus[] {
  if (f === 'full') return list.includes(f) ? [] : [f];
  return toggled(
    list.filter((x) => x !== 'full'),
    f,
  );
}

/** Jeder gewählte Tag kommt vor: in der Übung selbst bzw. in mindestens einer Übung des Workouts (E-058, E-193). */
export const allTags = <T>(chosen: readonly T[], has: readonly T[]): boolean => chosen.every((x) => has.includes(x));

/** Body Focus einer Übung bzw. eines Workouts: alle gewählten; Upper und Lower zusammen (auch mit Core) heißt ganzer Körper, also Full. */
export const fitsFocus = (chosen: readonly BodyFocus[], has: readonly BodyFocus[]): boolean =>
  allTags(chosen, has) || (has.includes('full') && chosen.includes('upper') && chosen.includes('lower'));
