// Gruppen im Blatt „Filter“ (E-244): Übungen und Workouts beschreiben, was zur Wahl steht, FilterBar und FilterSheet zeigen es.
import { toggled } from '../core/library/tags';

export interface FilterOption {
  /** Eindeutig über alle Gruppen: Zwei Orte dürfen gleich heißen, und einer darf „Power“ heißen (B-194). */
  readonly key: string;
  readonly label: string;
  /** Text des Chips über der Liste, wenn die Beschriftung ohne ihre Überschrift nicht reicht („bis 20 min“). */
  readonly active: string;
  readonly on: boolean;
  readonly pick: () => void;
  /** Bleiben mit dieser Wahl Treffer übrig? Sonst ist sie blass und gesperrt, damit niemand in eine leere Liste läuft. */
  readonly leads: () => boolean;
}

export interface FilterGroup {
  readonly title: string;
  readonly options: readonly FilterOption[];
  /** Was die gewählten Optionen genau heißen, wenn ein kurzer Satz reicht. */
  readonly hint?: string | undefined;
  /** Sonst ein Fragezeichen neben der Überschrift, das alle Optionen erklärt (E-319), auch die gesperrten. */
  readonly help?: { readonly intro: string; readonly items: readonly (readonly [name: string, text: string])[] } | undefined;
  /** Kleine Taste neben der Überschrift. */
  readonly action?: { readonly label: string; readonly name: string; readonly run: () => void } | undefined;
}

interface Spec<T extends string | number> {
  readonly title: string;
  readonly options: readonly T[];
  readonly label: (x: T) => string;
  readonly active?: (x: T) => string;
  readonly hint?: (x: T) => string | undefined;
  readonly help?: { readonly intro: string; readonly of: Readonly<Record<T, string>> };
  readonly chosen: readonly T[];
  readonly onchange: (list: T[]) => void;
  /** Gibt es mit dieser Wahl Treffer? */
  readonly hits: (list: T[]) => boolean;
  readonly toggle?: (list: readonly T[], x: T) => T[];
  /** Reicht eines der gewählten (E-193)? Dann zählt jede Option für sich. */
  readonly any?: boolean;
}

export function filterGroup<T extends string | number>({
  title,
  options,
  label,
  active = label,
  hint,
  help,
  chosen,
  onchange,
  hits,
  toggle = toggled,
  any,
}: Spec<T>): FilterGroup {
  return {
    title,
    hint: chosen.flatMap((x) => hint?.(x) ?? []).join(' ') || undefined,
    help: help && { intro: help.intro, items: options.map((x) => [label(x), help.of[x]] as const) },
    options: options.map((x) => ({
      key: `${title}:${x}`,
      label: label(x),
      active: active(x),
      on: chosen.includes(x),
      pick: () => onchange(toggle(chosen, x)),
      leads: () => hits(any ? [x] : toggle(chosen, x)),
    })),
  };
}
