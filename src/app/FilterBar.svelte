<script lang="ts">
import { untrack } from 'svelte';
import { directionsOf, PATTERN_FAMILIES, type Pattern, type PatternFamily } from '../core/library/exercise';
import { type PatternChoice, toggled, toggleFamily, togglePattern } from '../core/library/tags';
import { directionLabel, directionName, EX, FAMILY_LABEL, failure, LIB } from '../i18n/de';
import { equipment } from './equipment.svelte';
import FilterSheet from './FilterSheet.svelte';
import type { FilterGroup } from './filter-groups';
import Icon from './ui/Icon.svelte';
import SearchField from './ui/SearchField.svelte';

// Suche und Filter über Übungen und Workouts (E-244): Suchfeld, eine Zeile mit „Filter“ und den Mustern, darunter nur, was
// gewählt ist. Der Ort gilt für beide Listen und bleibt gespeichert (E-151), deshalb steckt er hier und nicht in `groups`.
interface Props {
  search: string;
  query: string;
  onquery: (query: string) => void;
  chosen: PatternChoice;
  onpatterns: (change: Partial<PatternChoice>) => void;
  /** Übungen haben je Muster höchstens eine Richtung, Workouts auch beide (E-283). */
  oneDirection?: boolean;
  groups: readonly FilterGroup[];
  /** Steht im Blatt noch vor dem Ort. */
  first?: FilterGroup;
  /** Ist irgendetwas gewählt oder gesucht? */
  filtered: boolean;
  /** Nichts gefunden: dann steht statt der Zahl dieser Satz mit den Mustern und „Filter zurücksetzen“. */
  none?: ((patterns: string) => string) | undefined;
  /** „18 von 45 Workouts mit Squat + Push“. */
  count: (patterns: string) => string;
  /** „18 Workouts zeigen“ im Blatt. */
  show: string;
  /** Suche und Filter der Liste leeren; den Ort leert FilterBar. */
  onreset: () => void;
}
let {
  search,
  query,
  onquery,
  chosen,
  onpatterns,
  oneDirection = false,
  groups,
  first,
  filtered,
  none,
  count,
  show,
  onreset,
}: Props = $props();

const families = $derived(PATTERN_FAMILIES.filter((f) => chosen.families.includes(f)));
/** „Pull vertikal“; ohne Richtung nur „Pull“, ebenso mit beiden, wo eine reicht. */
function named(f: PatternFamily): string[] {
  const all = directionsOf(f);
  const on = all.filter((p) => chosen.directions.includes(p));
  return !on.length || (oneDirection && on.length === all.length) ? [FAMILY_LABEL[f]] : on.map(directionName);
}
const pickDirection = (p: Pattern) => onpatterns({ directions: (oneDirection ? togglePattern : toggled)(chosen.directions, p) });
/** Auch lesbar, wenn die Taste des Musters aus dem Bild gescrollt ist (E-276). */
const patterns = $derived(families.flatMap(named).join(' + '));
/** Ein schon gewähltes Muster steht beim Öffnen im Bild (E-276). */
function showChosen(row: HTMLElement) {
  const chosen = row.querySelector('[aria-pressed="true"]')?.getBoundingClientRect();
  const first = row.firstElementChild?.getBoundingClientRect();
  if (chosen && first && chosen.right > row.getBoundingClientRect().right) row.scrollLeft = chosen.left - first.left;
}

let open = $state(false);
let error = $state('');
const place = $derived(equipment.filterPlace);

async function setPlace(id: string | undefined) {
  error = '';
  try {
    await equipment.setFilter(id);
  } catch (e) {
    error = failure(EX.saveError, e);
  }
}

const places = $derived<FilterGroup>({
  title: LIB.place,
  options: equipment.data.locations.map((l) => ({
    key: `${LIB.place}:${l.id}`,
    label: l.name,
    active: l.name,
    on: l === place,
    pick: () => setPlace(l === place ? undefined : l.id),
    leads: () => true,
  })),
});
const all = $derived([...(first ? [first] : []), ...(places.options.length ? [places] : []), ...groups]);
const active = $derived(all.flatMap((g) => g.options.filter((o) => o.on)));

function reset() {
  onreset();
  if (place) setPlace(undefined);
}
</script>

<SearchField value={query} label={search} oninput={onquery} />

<div class="row">
  <button class="chip" aria-pressed={active.length > 0} aria-haspopup="dialog" onclick={() => (open = true)}>
    <Icon name="filter" />{LIB.filterCount(active.length)}
  </button>
  <div class="chips" role="group" aria-label={LIB.patterns} {@attach (row) => untrack(() => showChosen(row))}>
    {#each PATTERN_FAMILIES as f (f)}
      <button class="chip" aria-pressed={families.includes(f)} onclick={() => onpatterns(toggleFamily(chosen, f))}><Icon name={f} />{FAMILY_LABEL[f]}</button>
    {/each}
  </div>
</div>

{#each families as f (f)}
  {const directions = directionsOf(f)}
  {#if directions.length}
    <div class="directions" role="group" aria-label={FAMILY_LABEL[f]}>
      <span>{FAMILY_LABEL[f]}</span>
      {#each directions as p (p)}
        <button class="chip" aria-pressed={chosen.directions.includes(p)} onclick={() => pickDirection(p)}>
          <Icon name={p} />{directionLabel(p)}
        </button>
      {/each}
    </div>
  {/if}
{/each}

{#if active.length}
  <div class="chips active" role="group" aria-label={LIB.active}>
    {#each active as o (o.key)}
      <button class="chip" aria-pressed="true" aria-label={LIB.removeFilter(o.active)} onclick={o.pick}>
        <span class="name">{o.active}</span><Icon name="close" size={16} />
      </button>
    {/each}
  </div>
{/if}

{#if none}
  <div class="card empty">
    <p>{none(patterns)}</p>
    {#if filtered}<button class="pill outline" onclick={reset}>{LIB.resetFilter}</button>{/if}
  </div>
{:else if filtered}
  <!-- Ohne Filter steht die Zahl schon im Reiter (E-174). -->
  <div class="status">
    <p>{count(patterns)}{#if place}{` · ${LIB.placeAt(place.name)}`}{/if}</p>
    <button class="chip act" aria-label={LIB.resetFilter} onclick={reset}>{LIB.reset}</button>
  </div>
{/if}
{#if error && !open}<p class="error" role="alert">{error}</p>{/if}

{#if open}
  <FilterSheet groups={all} {show} {error} onreset={active.length ? reset : undefined} onclose={() => (open = false)} />
{/if}

<style>
  /* „Filter“ steht fest, die Muster scrollen daneben bis an den Rand. */
  .row {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .row > .chip {
    flex: none;
  }
  .chips {
    display: flex;
    gap: 8px;
    min-width: 0;
    overflow-x: auto;
    padding: 8px 20px 8px 2px;
    margin: -8px -20px -8px -2px;
    scrollbar-width: none;
  }
  .directions {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  /* Push und Pull untereinander: Die Tasten stehen bündig. */
  .directions span {
    min-width: 36px;
    font-size: 14px;
    font-weight: 700;
    color: var(--ink2);
  }
  .active {
    padding-left: 20px;
    margin-left: -20px;
  }
  .active .chip {
    flex: none;
  }
  /* Lange Namen von Orten kürzen mit „…“ (P-12). */
  .name {
    max-width: 180px;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .status {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }
  p {
    margin: 0;
  }
  .status p {
    font-size: 13px;
    color: var(--ink2);
  }
  .empty {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .empty p {
    font-size: 14px;
    color: var(--ink2);
  }
</style>
