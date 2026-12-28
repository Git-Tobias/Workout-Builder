// Tags zum Filtern (E-169): Body Focus und Equipment neben den Mustern. Beide folgen aus dem Steckbrief, damit nichts
// doppelt gepflegt wird: Equipment aus dem Gerät, Body Focus aus den Mustern (überschreibbar mit `focus`).
import {
  type BodyFocus,
  EXERCISE_CATEGORIES,
  type Exercise,
  familyOf,
  kindKey,
  loadKindOf,
  type Pattern,
  type PatternFamily,
  sortedPatterns,
} from './exercise';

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

/** Zur Wahl beim Filtern: „No Equipment“ und die Tags (E-244). */
export const EQUIP_FILTERS = ['none', ...EQUIP_TAGS] as const;
export type EquipFilter = (typeof EQUIP_FILTERS)[number];

/** Geht ohne jedes Equipment, auch auf Reisen (E-244). Laufen zählt dazu: „Running“ ist eine Strecke, kein Ding zum Mitnehmen. */
export const needsNothing = (e: Pick<Exercise, 'equipment' | 'second'>): boolean =>
  (!e.equipment || kindKey(e.equipment) === 'run') && !e.second;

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

/** Vorschlag aus den Mustern, Hauptfokus zuerst (E-193): ihre Regionen; Ober- und Unterkörper zusammen ist Full. */
export function suggestedFocus({ patterns }: Pick<Exercise, 'patterns'>): BodyFocus[] {
  const regions = [...new Set(patterns.map((p) => REGION[p]))];
  return regions.includes('full') || (regions.includes('upper') && regions.includes('lower')) ? ['full'] : regions;
}

type FocusFields = Pick<Exercise, 'patterns' | 'focus'>;
/** Alle Body Focus einer Übung, der Hauptfokus zuerst. */
export const focusOf = (e: FocusFields): readonly BodyFocus[] => e.focus ?? suggestedFocus(e);
/** Nur danach finden sich Workouts, sonst träfe „Core“ fast jedes (E-193). */
export const mainFocusOf = (e: FocusFields): BodyFocus | undefined => focusOf(e)[0];

/** Zur Wahl beim Filtern: die Kategorien und „Ohne Sprünge“ (E-278). */
export const CATEGORY_FILTERS = [...EXERCISE_CATEGORIES, 'noJump'] as const;
export type CategoryFilter = (typeof CATEGORY_FILTERS)[number];

/** Jede gewählte Kategorie passt (wie bei Mustern und Body Focus, E-193); „Ohne Sprünge“ heißt ohne das Muster Jump. */
export const fitsCategories = (chosen: readonly CategoryFilter[], e: Pick<Exercise, 'categories' | 'patterns'>): boolean =>
  chosen.every((c) => (c === 'noJump' ? !e.patterns.includes('jump') : !!e.categories?.includes(c)));

/** Gewählte Tags je Kategorie; eine leere Kategorie filtert nicht. */
export interface TagFilter {
  readonly families: readonly PatternFamily[];
  readonly focus: readonly BodyFocus[];
  readonly equip: readonly EquipFilter[];
  /** Richtungen gewählter Muster (E-283), nie ohne ihr Muster in `families`; keine eines Musters = beide. */
  readonly directions: readonly Pattern[];
}
/** Was die Leiste der Muster ändert. */
export type PatternChoice = Pick<TagFilter, 'families' | 'directions'>;
export const NO_TAGS: TagFilter = { families: [], focus: [], equip: [], directions: [] };
export const hasTags = (t: TagFilter): boolean => t.families.length + t.focus.length + t.equip.length > 0;

/** An- oder abwählen. */
export const toggled = <T>(list: readonly T[], x: T): T[] => (list.includes(x) ? list.filter((y) => y !== x) : [...list, x]);

/** An- oder abwählen, wo nur eines gewählt sein kann. */
export const only = <T>(list: readonly T[], x: T): T[] => (list.includes(x) ? [] : [x]);

/** An- oder abwählen, wobei `alone` allein steht: Es wählt die anderen ab und umgekehrt. */
const toggledAlone =
  <T>(alone: T) =>
  (list: readonly T[], x: T): T[] =>
    x === alone
      ? only(list, x)
      : toggled(
          list.filter((y) => y !== alone),
          x,
        );
/** Body Focus einer Übung: Full schließt die anderen ein (E-193). */
export const toggleFocus = toggledAlone<BodyFocus>('full');
/** Equipment eines Workouts: „No Equipment“ schließt jedes andere aus (E-244). */
export const toggleEquip = toggledAlone<EquipFilter>('none');

/**
 * Muster und „No Equipment“ aus der anderen Hälfte der Bibliothek, der Rest von `own` bleibt (E-276).
 * `toggle` tippt „No Equipment“ nach der Regel der eigenen Liste an.
 */
export function withShared<F extends TagFilter>(own: F, from: TagFilter, toggle: typeof toggleEquip): F {
  const same = own.equip.includes('none') === from.equip.includes('none');
  return { ...own, families: from.families, directions: from.directions, equip: same ? own.equip : toggle(own.equip, 'none') };
}

/** Muster im Filter an- oder abwählen; seine Richtung geht mit ihm (E-283). */
export const toggleFamily = ({ families, directions }: PatternChoice, f: PatternFamily): PatternChoice => ({
  families: toggled(families, f),
  directions: directions.filter((p) => familyOf(p) !== f),
});

/** Bewegungsmuster einer Übung: bei Push und Pull höchstens eine Richtung, die neue wählt die andere ab (E-268). */
export const togglePattern = (list: readonly Pattern[], p: Pattern): Pattern[] =>
  sortedPatterns(list.includes(p) ? toggled(list, p) : [...list.filter((q) => familyOf(q) !== familyOf(p)), p]);

/** Jeder gewählte Tag kommt vor: in der Übung selbst bzw. in mindestens einer Übung des Workouts (E-058, E-193). */
export const allTags = <T>(chosen: readonly T[], has: readonly T[]): boolean => chosen.every((x) => has.includes(x));

/** Übung in einer der gewählten Richtungen je Muster (E-283); beide kommen nur aus den Workouts, dann ist es egal. */
export const fitsDirections = (chosen: readonly Pattern[], has: readonly Pattern[]): boolean =>
  chosen.every((p) => has.some((q) => chosen.includes(q) && familyOf(q) === familyOf(p)));

/** Body Focus einer Übung bzw. eines Workouts: alle gewählten; Upper und Lower zusammen (auch mit Core) heißt ganzer Körper, also Full. */
export const fitsFocus = (chosen: readonly BodyFocus[], has: readonly BodyFocus[]): boolean =>
  allTags(chosen, has) || (has.includes('full') && chosen.includes('upper') && chosen.includes('lower'));
