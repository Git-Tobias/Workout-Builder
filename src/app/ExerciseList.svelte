<script lang="ts">
import { withMine } from '../core/library/edit';
import { BODY_FOCUS, type Exercise, familyOf } from '../core/library/exercise';
import { type ExerciseFilter, filterExercises, isFiltered, matches, NO_FILTER } from '../core/library/filter';
import { sameName } from '../core/library/match';
import { CATEGORY_FILTERS, EQUIP_FILTERS, toggleFocus } from '../core/library/tags';
import { CATEGORY_LABEL, ED, EQUIP_FILTER_LABEL, exerciseEquipLabel, FAMILY_LABEL, FOCUS_LABEL, LIB, PAUSE } from '../i18n/de';
import { EXERCISE_DRAG } from './editor/drag';
import { equipment } from './equipment.svelte';
import FilterBar from './FilterBar.svelte';
import { filterGroup } from './filter-groups';
import { library } from './library.svelte';
import { type Kept, keep } from './library-filter.svelte';
import MarkButton from './MarkButton.svelte';
import { pauses } from './pauses.svelte';
import { router } from './router.svelte';
import { currentDay } from './today.svelte';
import { growing } from './ui/growing.svelte';
import Icon from './ui/Icon.svelte';
import { undo } from './undo.svelte';

interface Props {
  exercises: readonly Exercise[];
  /** Suche und Filter der Bibliothek (E-276); fehlt im Editor, dort beginnt die Liste immer ohne. */
  kept?: Kept<ExerciseFilter>;
  /** Im Editor: Antippen fügt die Übung ein, statt den Steckbrief zu öffnen (Doku 15). */
  onpick?: ((e: Exercise) => void) | undefined;
  /** Am PC: Zeilen lassen sich in den Editor ziehen (Doku 15 „Bibliothek daneben“). */
  draggable?: boolean;
  /** Stellen im Modul je Übung, die schon darin steht (E-186): dieselben Nummern wie im Editor. */
  places?: ReadonlyMap<string, readonly number[]> | undefined;
}
let { exercises, kept = keep(NO_FILTER), onpick, draggable = false, places }: Props = $props();

function dragStart(ev: DragEvent, e: Exercise) {
  ev.dataTransfer?.setData(EXERCISE_DRAG, e.id);
  if (ev.dataTransfer) ev.dataTransfer.effectAllowed = 'copy';
}

const filter = $derived(kept.value);
const current = $derived<ExerciseFilter>({ ...filter, place: equipment.filterPlace });
const shown = $derived(filterExercises(exercises, current));
const rows = growing(() => exercises.length);
/** „Meine Übungen“ stehen vorn (E-279), Pausiertes unten (E-286); ohne beides bleibt es eine Liste ohne Überschriften. */
const parts = $derived.by(() => {
  const of = (key: string, title: string, list: readonly Exercise[]) => ({ key, title: LIB.part(title, list.length), list });
  const active = shown.filter((e) => !pauses.of(e));
  const mine = active.filter((e) => e.mine);
  const all =
    mine.length || active.length < shown.length
      ? [
          of('mine', LIB.mine, mine),
          of(
            'others',
            LIB.others,
            active.filter((e) => !e.mine),
          ),
          of(
            'paused',
            PAUSE.title,
            shown.filter((e) => pauses.of(e)),
          ),
        ]
      : [{ key: 'others', title: '', list: shown }];
  let left = rows.count;
  return all.flatMap((part) => {
    const list = part.list.slice(0, left);
    left -= list.length;
    return list.length ? [{ ...part, list }] : [];
  });
});

/** Wechselt die Zeile mit dem Fokus gleich in den anderen Teil, geht es mit der Tastatur bei der nächsten weiter (P-38). */
let beside: HTMLElement | undefined;
$effect.pre(() => {
  void parts;
  const marks = [...document.querySelectorAll<HTMLElement>('.list .mark')];
  const at = marks.findIndex((m) => m.matches(':focus'));
  beside = at < 0 ? undefined : (marks[at + 1] ?? marks[at - 1]);
});
$effect(() => {
  void parts;
  if (beside?.isConnected && document.activeElement === document.body) beside.focus({ preventScroll: true });
});

function marked(e: Exercise, on: boolean) {
  if (!on) undo.offer(LIB.unmarked(e.name), () => library.update(e.id, (x) => withMine(x, true)));
}

const set = (change: Partial<ExerciseFilter>) => (kept.value = { ...filter, ...change });
const hits = (change: Partial<ExerciseFilter>) => exercises.some((e) => matches(e, { ...current, ...change }));
const groups = $derived([
  filterGroup({
    title: LIB.equip,
    options: EQUIP_FILTERS,
    label: (x) => EQUIP_FILTER_LABEL[x],
    hint: (x) => LIB.equipHint[x],
    chosen: filter.equip,
    onchange: (equip) => set({ equip }),
    hits: (equip) => hits({ equip }),
    any: true,
  }),
  filterGroup({
    title: LIB.category,
    options: CATEGORY_FILTERS,
    label: (x) => CATEGORY_LABEL[x],
    hint: (x) => LIB.categoryHint[x],
    chosen: filter.categories,
    onchange: (categories) => set({ categories }),
    hits: (categories) => hits({ categories }),
  }),
  ...(filter.mine || exercises.some((e) => e.mine)
    ? [
        filterGroup({
          title: LIB.collection,
          options: ['mine'],
          label: () => LIB.mine,
          chosen: filter.mine ? ['mine'] : [],
          onchange: (list) => set({ mine: list.length > 0 }),
          hits: (list) => hits({ mine: list.length > 0 }),
        }),
      ]
    : []),
  filterGroup({
    title: LIB.focus,
    options: BODY_FOCUS,
    label: (x) => FOCUS_LABEL[x],
    chosen: filter.focus,
    onchange: (focus) => set({ focus }),
    hits: (focus) => hits({ focus }),
    toggle: toggleFocus,
  }),
]);

/** Gerät hinter den Mustern; steckt es schon im Namen (Airbike), steht „ohne Muster“ (E-027, E-127). */
function meta(e: Exercise): string {
  const equip = exerciseEquipLabel(e);
  if (!e.patterns.length) return sameName(equip, e.name) ? LIB.noPattern : equip;
  return ` · ${equip}`;
}

/** Muster einmal je Familie; Ergometer haben keins (E-027). */
function families(e: Exercise): string {
  const list = [...new Set(e.patterns.map(familyOf))];
  return list.map((f) => FAMILY_LABEL[f]).join(' · ');
}
</script>

<FilterBar
  search={LIB.search}
  query={filter.query}
  onquery={(query) => set({ query })}
  chosen={filter}
  onpatterns={set}
  oneDirection
  {groups}
  filtered={isFiltered(current)}
  none={shown.length ? undefined : LIB.none}
  count={(patterns) => LIB.count(shown.length, exercises.length, patterns)}
  show={LIB.show(shown.length)}
  onreset={() => (kept.value = NO_FILTER)}
/>

{#each parts as part (part.key)}
  {#if part.title}<h2 class="section">{part.title}</h2>{/if}
  <ul class="card list" aria-label={part.title || LIB.exercises}>
    {#each part.list as e (e.id)}
      {const at = $derived(places?.get(e.id))}
      {const pause = $derived(pauses.of(e))}
      <li>
        <button
          class="rowbtn"
          {draggable}
          ondragstart={(ev) => dragStart(ev, e)}
          onclick={() => (onpick ? onpick(e) : router.go({ tab: 'bibliothek', view: 'uebung', id: e.id }))}
        >
          <span class="text">
            <span class={['name', { paused: pause }]}>{e.name}</span>
            <span class="meta">{#if e.patterns.length}<span class="pat">{families(e)}</span>{/if}{meta(e)}</span>
            {#if pause}<span class="meta why"><Icon name="pause" size={16} />{PAUSE.reason(pause, currentDay.iso)}</span>{/if}
          </span>
          {#if at}<span class="at" role="img" aria-label={ED.pickedAt(at)}>{ED.pickedShort(at)}</span>{/if}
          {#if onpick}<Icon name="plus" />{/if}
        </button>
        {#if !onpick}<MarkButton exercise={e} onchange={(on) => marked(e, on)} />{/if}
      </li>
    {/each}
  </ul>
{/each}

<style>
  .list {
    list-style: none;
    margin: 0;
  }
  li {
    display: flex;
    align-items: center;
    border-bottom: 1px solid var(--line);
  }
  /* Bündig mit dem Rand der Karte, die Tippfläche ragt darüber hinaus. */
  li > :global(.mark) {
    margin-right: -12px;
  }
  .rowbtn {
    flex: 1;
    min-width: 0;
    min-height: 60px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 10px 0;
    text-align: left;
    color: var(--ink);
  }
  .rowbtn > :global(svg) {
    flex-shrink: 0;
    color: var(--ink2);
  }
  .text {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
    flex: 1;
  }
  .at {
    flex-shrink: 0;
    min-width: 28px;
    height: 28px;
    padding: 0 8px;
    display: grid;
    place-items: center;
    border-radius: 999px;
    background: var(--acc-soft);
    color: var(--acc-ink);
    font-size: 14px;
    font-weight: 800;
  }
  li:last-child {
    border-bottom: 0;
  }
  .name {
    font-size: 16px;
    font-weight: 750;
  }
  .meta {
    font-size: 13px;
    color: var(--ink2);
  }
  .paused {
    color: var(--ink2);
  }
  .why {
    display: flex;
    align-items: center;
    gap: 4px;
  }
  .pat {
    color: var(--acc-ink);
    font-weight: 650;
  }
</style>
