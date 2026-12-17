// Steckbrief bearbeiten (M2.2, E-047: alle Werte anpassbar). Rein: prüft Entwürfe und baut neue Übungen.
import { type Exercise, type Pattern, parseExercise } from './exercise';

/** Was beim Speichern nicht passt, je Feld, in Worten für die Oberfläche (Texte in i18n). */
export type EditProblem = 'nameMissing' | 'nameTaken' | 'secondaryIsPrimary' | 'secondaryTwice' | 'noMeasure' | 'tempo' | 'invalid';

/** Leere eigene Übung als Startpunkt für „Neue Übung“. */
export function blankExercise(id: string): Exercise {
  return {
    id,
    name: '',
    secondary: [],
    measures: ['reps'],
    equipmentCount: 1,
    withWeights: false,
    unilateral: false,
    tempo: 3,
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
  if (!(draft.tempo > 0)) out.push('tempo');
  if (out.length === 0 && !parseExercise(finish(draft)).ok) out.push('invalid');
  return out;
}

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

/** Standardwerte zurückholen; „Meine Übungen“ ist eine eigene Auswahl und bleibt (E-058). */
export function resetToStandard(current: Exercise, standard: Exercise): Exercise {
  return { ...standard, mine: current.mine };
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

/** Weicht eine Standardübung vom Auslieferungsstand ab? („Meine Übungen“ zählt nicht.) */
export function isChanged(current: Exercise, standard: Exercise | undefined): boolean {
  if (!standard) return false;
  return canonical({ ...current, mine: false }) !== canonical({ ...standard, mine: false });
}

/** Nebenmuster, die noch frei sind (nicht Hauptmuster, nicht schon gewählt). */
export function freeSecondary(draft: Exercise, all: readonly Pattern[]): Pattern[] {
  const taken = new Set([draft.primary, ...draft.secondary.map((s) => s.pattern)]);
  return all.filter((p) => !taken.has(p));
}
