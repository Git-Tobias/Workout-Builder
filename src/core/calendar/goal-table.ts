// Ziele mehrerer Wochen auf einmal ändern (E-325). Ein Feld der Tabelle ist ein Wert in einer Woche; jede Änderung gibt eine
// neue Woche zurück, der Name bleibt immer, wie er ist.
import { PATTERN_FAMILIES, type PatternFamily } from '../library/exercise';
import { GOAL_MAX, named, type PatternGoal, unitsOf, type WeekAims, type WeekGoals } from './goals';

export type GoalKey = 'units' | 'minutes' | PatternFamily;
export const isPattern = (k: GoalKey): k is PatternFamily => k !== 'units' && k !== 'minutes';

export const stepOf = (k: GoalKey): number => (k === 'minutes' ? 5 : 1);
export const maxOf = (k: GoalKey): number => (isPattern(k) ? GOAL_MAX.pattern : GOAL_MAX[k]);

/** Gemacht und noch geplant, in Einheiten oder Minuten. */
export interface Share {
  readonly done: number;
  readonly planned: number;
}
/** Was davon in den Balken eines Ziels passt (E-326): Gemachtes zuerst, voll heißt erreicht. */
export function filled(goal: number, share: Share): Share {
  const done = Math.min(goal, share.done);
  return { done, planned: Math.min(goal - done, share.planned) };
}

export const goalIn = (g: WeekGoals, k: GoalKey): number => (isPattern(k) ? unitsOf(g.patterns[k]) : (g[k] ?? 0));

function withPattern(g: WeekGoals, f: PatternFamily, goal: PatternGoal | undefined): WeekGoals {
  const { [f]: _old, ...rest } = g.patterns;
  return { ...g, patterns: goal ? { ...rest, [f]: goal } : rest };
}

/** 0 = kein Ziel; bei einem Muster fällt dann auch das Wdh-Ziel weg. */
export function withGoal(g: WeekGoals, k: GoalKey, v: number): WeekGoals {
  const n = Math.min(maxOf(k), Math.max(0, Math.round(v)));
  if (isPattern(k)) return withPattern(g, k, n ? { ...g.patterns[k], units: n } : undefined);
  const { [k]: _old, ...rest } = g;
  return n ? { ...rest, [k]: n } : rest;
}

/** 0 = kein Wdh-Ziel; ein neues braucht mindestens eine Einheit (B-331). */
export function withReps(g: WeekGoals, f: PatternFamily, reps: number): WeekGoals {
  const units = unitsOf(g.patterns[f]);
  if (reps) return withPattern(g, f, { units: units || 1, reps });
  return units ? withPattern(g, f, { units }) : g;
}

/** Zum nächsten vollen Schritt, wie − und + überall: 123 min werden mit + zu 125. */
export function stepped(g: WeekGoals, k: GoalKey, by: 1 | -1): WeekGoals {
  const at = goalIn(g, k) / stepOf(k);
  return withGoal(g, k, (by > 0 ? Math.floor(at) + 1 : Math.ceil(at) - 1) * stepOf(k));
}

/** Dieselben Ziele in einer anderen Woche; ihr Name bleibt, sonst hieße W2 wieder W1 (E-310). */
export const copyGoals = (from: WeekGoals, into: WeekGoals): WeekGoals => named({ ...from, week: into.week }, into.atp);

/** Eine leichte Woche: Deload heißt 30 bis 50 % weniger Umfang (atp-kontext.md). */
export const EASY_CUT = 0.4;
/** Alles um `EASY_CUT` weniger; was ein Ziel hatte, behält mindestens eine Einheit. */
export function easier(g: WeekGoals): WeekGoals {
  const less = (v: number, step: number) => (v ? Math.max(step, Math.round((v * (1 - EASY_CUT)) / step) * step) : 0);
  return {
    ...withGoal(withGoal(g, 'units', less(g.units ?? 0, 1)), 'minutes', less(g.minutes ?? 0, 5)),
    patterns: Object.fromEntries(
      Object.entries(g.patterns).map(([f, p]) => [
        f,
        { units: less(unitsOf(p), 1), ...(p.reps ? { reps: less(p.reps, p.reps < 50 ? 1 : 10) } : {}) },
      ]),
    ),
  };
}

/** Einheiten und Wdh-Ziel eines Musters auf andere; ohne Ziel verlieren auch sie es. */
export const spread = (g: WeekGoals, from: PatternFamily, to: readonly PatternFamily[]): WeekGoals =>
  to.reduce((sum, f) => withPattern(sum, f, g.patterns[from]), g);

/** `next`, aber was pausiert ist, bleibt wie in `was`: Unsichtbares ändert sich nie (E-286). */
export const keepPaused = (was: WeekGoals, next: WeekGoals, paused: readonly PatternFamily[]): WeekGoals =>
  paused.reduce((sum, f) => withPattern(sum, f, was.patterns[f]), next);

/** Muster mit mehr Einheiten, als die Woche hat: Das geht nicht auf, denn ein Workout zählt für jedes Muster höchstens einmal. */
export const tooMany = (g: WeekAims): PatternFamily[] =>
  g.units ? PATTERN_FAMILIES.filter((f) => !g.paused?.includes(f) && unitsOf(g.patterns[f]) > (g.units ?? 0)) : [];
