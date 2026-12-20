// Steckbrief bearbeiten (M2.2, E-047: alle Werte anpassbar). Rein: prüft Entwürfe und baut neue Übungen.
import type { Measure } from '../timer/model';
import { type Exercise, type Pattern, parseExercise } from './exercise';

/** Was beim Speichern nicht passt, je Feld, in Worten für die Oberfläche (Texte in i18n). */
export type EditProblem = 'nameMissing' | 'nameTaken' | 'secondaryIsPrimary' | 'secondaryTwice' | 'noMeasure' | 'invalid';

/** Leere eigene Übung als Startpunkt für „Neue Übung“. */
export function blankExercise(id: string): Exercise {
  return {
    id,
    name: '',
    secondary: [],
    measures: ['reps'],
    equipmentCount: 1,
    unilateral: false,
    tempo: {},
    mine: true,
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
  const sec = draft.secondary.map((s) => s.pattern);
  if (draft.primary && sec.includes(draft.primary)) out.push('secondaryIsPrimary');
  if (new Set(sec).size !== sec.length) out.push('secondaryTwice');
  if (draft.measures.length === 0) out.push('noMeasure');
  if (out.length === 0 && !parseExercise(finish(draft)).ok) out.push('invalid');
  return out;
}

/** Messart wird Standard (E-159): sie rückt nach vorn, die anderen behalten ihre Reihenfolge. */
export const withStandardMeasure = (measures: readonly Measure[], m: Measure): Measure[] => [m, ...measures.filter((x) => x !== m)];

/** Räumt einen Entwurf auf: Namen ohne Rand, Seitenablauf nur bei einseitig, leere Felder weg. */
export function finish(draft: Exercise): Exercise {
  const { sides, cue, aliases, ...rest } = draft;
  const trimmedCue = cue?.trim();
  const cleanAliases = (aliases ?? []).map((a) => a.trim()).filter(Boolean);
  return {
    ...rest,
    name: draft.name.trim(),
    ...(draft.unilateral ? { sides: sides ?? 'sequential' } : {}),
    ...(trimmedCue ? { cue: trimmedCue } : {}),
    ...(cleanAliases.length ? { aliases: cleanAliases } : {}),
  };
}

/** Persönliche Werte statt Steckbrief-Standards: „Meine Übungen“, Tempo (E-159), 1RM, Arbeitsgewichte (auch BW), Tempo je Bereich. */
function personal(e: Exercise): Partial<Exercise> {
  return {
    mine: e.mine,
    tempo: e.tempo,
    ...(e.oneRm ? { oneRm: e.oneRm } : {}),
    ...(e.weights ? { weights: e.weights } : {}),
    ...(e.tempoByRange ? { tempoByRange: e.tempoByRange } : {}),
    ...(e.bwTotals ? { bwTotals: e.bwTotals } : {}),
  };
}

const withoutPersonal = (e: Exercise) => {
  const { mine: _m, tempo: _p, oneRm: _o, weights: _w, tempoByRange: _t, bwTotals: _b, ...rest } = e;
  return rest;
};

/** Standardwerte zurückholen; persönliche Werte (Meine Übungen, Tempo, 1RM, Arbeitsgewichte) bleiben (E-058, E-075, E-159). */
export function resetToStandard(current: Exercise, standard: Exercise): Exercise {
  return { ...standard, ...personal(current) };
}

/** Vergleichbarer Text, unabhängig von der Reihenfolge der Felder. */
function canonical(x: unknown): string {
  if (Array.isArray(x)) return `[${x.map(canonical).join(',')}]`;
  if (x && typeof x === 'object') {
    const entries = Object.entries(x).filter(([, v]) => v !== undefined);
    return `{${entries
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .map(([k, v]) => `${k}:${canonical(v)}`)
      .join(',')}}`;
  }
  return JSON.stringify(x);
}

/** Weicht eine Standardübung vom Auslieferungsstand ab? Persönliche Werte zählen nicht. */
export function isChanged(current: Exercise, standard: Exercise | undefined): boolean {
  if (!standard) return false;
  return canonical(withoutPersonal(current)) !== canonical(withoutPersonal(standard));
}

/** Nebenmuster, die noch frei sind (nicht Hauptmuster, nicht schon gewählt). */
export function freeSecondary(draft: Exercise, all: readonly Pattern[]): Pattern[] {
  const taken = new Set([draft.primary, ...draft.secondary.map((s) => s.pattern)]);
  return all.filter((p) => !taken.has(p));
}
