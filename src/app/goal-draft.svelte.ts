// Was in den Wochenzielen geändert, aber noch nicht gespeichert ist (E-325): nur die geänderten Wochen, Namen getrennt. So folgt
// die Tabelle dem Gespeicherten, wenn „Mesozyklus anlegen“ oder ein „Rückgängig“ es von außen ändert (B-306).
import { addDays } from '../core/calendar/dates';
import { keepPaused } from '../core/calendar/goal-table';
import { emptyGoals, GOAL_MAX, named, type WeekGoals } from '../core/calendar/goals';
import { type Pause, pausedFamilies, pausedOn } from '../core/library/pause';
import { sameContent } from '../core/same';
import { GOALS } from '../i18n/de';
import { goals } from './goals.svelte';
import { settings } from './settings.svelte';
import { holding } from './ui/hold';
import { undo } from './undo.svelte';

interface Edits {
  /** Montag → Ziele. */
  readonly goals: ReadonlyMap<string, WeekGoals>;
  /** Montag → eingetippter Name, auch leer. */
  readonly names: ReadonlyMap<string, string>;
}

const savedOf = (week: string): WeekGoals => goals.get(week) ?? emptyGoals(week);

/** Was am Sonntag dieser Woche pausiert ist, hat in ihr kein Ziel (E-286). */
export const restingIn = (week: string): Pause[] => pausedOn(addDays(week, 6), settings.data.pauses);

export class GoalDraft {
  #now = $state.raw<Edits>({ goals: new Map(), names: new Map() });
  #past = $state.raw<readonly Edits[]>([]);
  /** Woche, deren Name gerade getippt wird: Das ist ein Schritt, nicht einer je Buchstabe. */
  #typing: string | undefined;
  /** Das Gedrückthalten, aus dem der letzte Schritt stammt: Auch das ist nur einer (E-340). */
  #held: number | undefined;

  readonly canUndo = $derived(this.#past.length > 0);
  /** Wochen, die anders sind als gespeichert. */
  readonly changed = $derived(
    [...new Set([...this.#now.goals.keys(), ...this.#now.names.keys()])]
      .map((w) => this.of(w))
      .filter((g) => !sameContent(g, savedOf(g.week))),
  );

  of(week: string): WeekGoals {
    const saved = savedOf(week);
    const typed = this.#now.names.get(week)?.trim();
    return named(this.#now.goals.get(week) ?? saved, typed ?? saved.atp);
  }

  /** Ändert die Ziele dieser Wochen in einem Schritt; Pausiertes bleibt, wie es ist. */
  change(weeks: readonly string[], f: (g: WeekGoals) => WeekGoals): void {
    const next = weeks.map((w) => {
      const was = this.of(w);
      return { was, now: keepPaused(was, f(was), pausedFamilies(restingIn(w))) };
    });
    if (next.every(({ was, now }) => sameContent(was, now))) return;
    this.#typing = undefined;
    this.#step({ ...this.#now, goals: new Map([...this.#now.goals, ...next.map(({ now }) => [now.week, now] as const)]) });
  }

  rename(week: string, text: string): void {
    const next = { ...this.#now, names: new Map(this.#now.names).set(week, text.slice(0, GOAL_MAX.atp)) };
    if (this.#typing === week) this.#now = next;
    else this.#step(next);
    this.#typing = week;
  }

  /** Diese Wochen heißen jetzt, wie es gespeichert ist; Getipptes davor gilt auch nach „Rückgängig“ nicht mehr (B-309). */
  forgetNames(weeks: Iterable<string>): void {
    const gone = new Set(weeks);
    const without = (e: Edits): Edits => ({ ...e, names: new Map([...e.names].filter(([w]) => !gone.has(w))) });
    this.#past = this.#past.map(without);
    this.#now = without(this.#now);
    this.#typing = undefined;
  }

  undo(): void {
    this.#now = this.#past.at(-1) ?? this.#now;
    this.#past = this.#past.slice(0, -1);
    this.#typing = undefined;
  }

  async save(): Promise<void> {
    if (!this.changed.length) return;
    const before = await goals.save(this.changed);
    undo.offer(GOALS.saved(before.length), async () => void (await goals.save(before)));
  }

  #step(next: Edits): void {
    const held = holding();
    if (held === undefined || held !== this.#held) this.#past = [...this.#past, this.#now];
    this.#held = held;
    this.#now = next;
  }
}
