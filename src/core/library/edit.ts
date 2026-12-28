// Steckbrief bearbeiten (E-047: alle Werte anpassbar). Rein: prüft Entwürfe und baut neue Übungen.
import { sameContent } from '../same';
import type { TempoKind } from '../timer/model';
import {
  BODY_FOCUS,
  type BodyFocus,
  byId,
  EXERCISE_CATEGORIES,
  type Exercise,
  type ExerciseCategory,
  isCountable,
  isUnilateral,
  measureOfKind,
  parseExercise,
} from './exercise';
import { suggestedFocus } from './tags';

/** Was beim Speichern nicht passt, je Feld, in Worten für die Oberfläche (Texte in i18n). */
export type EditProblem = 'nameMissing' | 'nameTaken' | 'invalid';

/** Leere eigene Übung als Startpunkt für „Neue Übung“. */
export function blankExercise(id: string): Exercise {
  return {
    id,
    name: '',
    patterns: [],
    tempi: ['reps'],
    equipmentCount: 1,
    unilateral: false,
    tempo: {},
    source: 'own',
    v: 1,
  };
}

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Prüft einen Entwurf gegen alle anderen Übungen; leer = speicherbar. */
export function editProblems(draft: Exercise, others: readonly Exercise[]): EditProblem[] {
  const out: EditProblem[] = [];
  if (!draft.name.trim()) out.push('nameMissing');
  else if (others.some((o) => o.id !== draft.id && sameName(o.name, draft.name))) out.push('nameTaken');
  if (out.length === 0 && !parseExercise(finish(draft)).ok) out.push('invalid');
  return out;
}

/** Tempo wird Standard (E-159, E-160): es rückt nach vorn, die anderen behalten ihre Reihenfolge. */
export const withStandard = (tempi: readonly TempoKind[], k: TempoKind): TempoKind[] => [k, ...tempi.filter((x) => x !== k)];

/** Tempo an- oder abwählen; es ersetzt ein anderes derselben Einheit an dessen Stelle (E-169). */
export function toggleTempo(tempi: readonly TempoKind[], k: TempoKind): TempoKind[] {
  if (tempi.includes(k)) return tempi.filter((x) => x !== k);
  const same = tempi.findIndex((x) => measureOfKind(x) === measureOfKind(k));
  return same < 0 ? [...tempi, k] : tempi.map((x, i) => (i === same ? k : x));
}

/**
 * Body Focus wählen, Hauptfokus zuerst (E-193); gemerkt wird nur, was vom Vorschlag aus den Mustern abweicht (E-169).
 * Die weiteren stehen in fester Reihenfolge, damit dieselbe Wahl immer gleich gespeichert ist. Leer = Vorschlag.
 */
export function withFocus(e: Exercise, list: readonly BodyFocus[]): Exercise {
  const { focus: _, ...rest } = e;
  const [main] = list;
  if (!main) return rest;
  const focus = [main, ...BODY_FOCUS.filter((f) => f !== main && list.includes(f))];
  return focus.join() === suggestedFocus(rest).join() ? rest : { ...rest, focus };
}

/** Kategorien wählen (E-278), immer in fester Reihenfolge, damit dieselbe Wahl gleich gespeichert ist (P-29). */
export function withCategories({ categories: _, ...rest }: Exercise, list: readonly ExerciseCategory[]): Exercise {
  const categories = EXERCISE_CATEGORIES.filter((c) => list.includes(c));
  return categories.length ? { ...rest, categories } : rest;
}

/** Lesezeichen setzen oder wegnehmen (E-279). */
export function withMine({ mine: _, ...rest }: Exercise, on: boolean): Exercise {
  return on ? { ...rest, mine: true } : rest;
}

/** Räumt einen Entwurf auf: Namen ohne Rand, Seitenablauf nur bei einseitig (E-173), Anzahl nur mit Gewichten (E-174), leere Felder weg. */
export function finish(draft: Exercise): Exercise {
  const { sides, cue, aliases, description, standard, ...rest } = draft;
  const trimmedCue = cue?.trim();
  const text = description?.trim();
  // Eingefügte Aufzählungen bringen ihre Punkte mit; die App setzt eigene.
  const points = (standard ?? '')
    .split('\n')
    .map((p) => p.replace(/^\s*[-–•*]\s+/, '').trim())
    .filter(Boolean)
    .join('\n');
  const cleanAliases = (aliases ?? []).map((a) => a.trim()).filter(Boolean);
  return {
    ...rest,
    name: draft.name.trim(),
    unilateral: isUnilateral(draft),
    ...(isCountable(draft) ? {} : { equipmentCount: 1 }),
    ...(isUnilateral(draft) ? { sides: sides ?? 'sequential' } : {}),
    ...(trimmedCue ? { cue: trimmedCue } : {}),
    ...(text ? { description: text } : {}),
    ...(points ? { standard: points } : {}),
    ...(cleanAliases.length ? { aliases: cleanAliases } : {}),
  };
}

/** Persönliche Werte statt Steckbrief-Standards: Tempo (E-159), 1RM, Arbeitsgewichte (auch BW), Tempo je Bereich, frühere Werte (E-290), Lesezeichen (E-279). */
function personal(e: Exercise): Partial<Exercise> {
  return {
    tempo: e.tempo,
    ...(e.oneRm ? { oneRm: e.oneRm } : {}),
    ...(e.weights ? { weights: e.weights } : {}),
    ...(e.tempoByRange ? { tempoByRange: e.tempoByRange } : {}),
    ...(e.bwTotals ? { bwTotals: e.bwTotals } : {}),
    ...(e.bwOneRm ? { bwOneRm: e.bwOneRm } : {}),
    ...(e.maxReps ? { maxReps: e.maxReps } : {}),
    ...(e.pastOneRm ? { pastOneRm: e.pastOneRm } : {}),
    ...(e.pastBwOneRm ? { pastBwOneRm: e.pastBwOneRm } : {}),
    ...(e.pastMaxReps ? { pastMaxReps: e.pastMaxReps } : {}),
    ...(e.mine ? { mine: e.mine } : {}),
  };
}

const withoutPersonal = (e: Exercise) => {
  const { tempo: _p, oneRm: _o, weights: _w, tempoByRange: _t, bwTotals: _b, bwOneRm: _r, maxReps: _m, mine: _l, ...known } = e;
  const { pastOneRm: _po, pastBwOneRm: _pb, pastMaxReps: _pm, ...rest } = known;
  return rest;
};

/** Standardwerte zurückholen; persönliche Werte (Tempo, 1RM, Arbeitsgewichte) bleiben (E-075, E-159). */
export function resetToStandard(current: Exercise, standard: Exercise): Exercise {
  return { ...standard, ...personal(current) };
}

/**
 * Alle geänderten Standardübungen, zurück auf dem Standard (E-274). Trägt eine andere Übung den Namen, bleibt der geänderte,
 * sonst gäbe es ihn zweimal. Ein behaltener Name kann den nächsten sperren, deshalb wird bis zum Ende weitergesucht (B-253).
 */
export function resetExercises(all: readonly Exercise[], standard: readonly Exercise[]): Exercise[] {
  const start = byId(standard);
  const keep = new Set(all.filter((e) => !start.has(e.id)));
  for (let before = -1; before < keep.size; ) {
    before = keep.size;
    for (const e of all) if (!keep.has(e) && [...keep].some((k) => sameName(k.name, start.get(e.id)?.name ?? ''))) keep.add(e);
  }
  return all.flatMap((e) => {
    const std = start.get(e.id);
    if (!std) return [];
    const back = resetToStandard(e, keep.has(e) ? { ...std, name: e.name } : std);
    return isChanged(e, back) ? [back] : [];
  });
}

/** Weicht eine Standardübung vom Auslieferungsstand ab? Persönliche Werte zählen nicht. */
export function isChanged(current: Exercise, standard: Exercise | undefined): boolean {
  if (!standard) return false;
  return !sameContent(withoutPersonal(current), withoutPersonal(standard));
}
