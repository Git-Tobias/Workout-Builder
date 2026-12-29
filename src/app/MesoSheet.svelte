<script lang="ts">
import { addDays, isoWeek, weekStart } from '../core/calendar/dates';
import {
  defaultMicros,
  lastName,
  MAX_NAME,
  MAX_NUMBER,
  MAX_WEEKS,
  MESO_NAMES,
  MICRO_GROUPS,
  type Micro,
  nextNumber,
  nextStart,
  weekNames,
} from '../core/calendar/meso';
import { CAL, MESO, shortDate } from '../i18n/de';
import { goals } from './goals.svelte';
import { Saving } from './saving.svelte';
import { currentDay } from './today.svelte';
import ChoiceSheet from './ui/ChoiceSheet.svelte';
import Icon from './ui/Icon.svelte';
import PrevNext from './ui/PrevNext.svelte';
import Sheet from './ui/Sheet.svelte';
import Stepper from './ui/Stepper.svelte';
import { undo } from './undo.svelte';

// ATP-Namen für alle Wochen eines Mesozyklus auf einmal (E-310). Geändert wird nur der Name, eingetragene Ziele bleiben.
interface Props {
  /** Montag, mit dem es beginnt; ohne ihn hinter der letzten benannten Woche. */
  from?: string;
  /** Neue Namen je Montag, auch nach „Rückgängig“; `undefined` = keiner. */
  onnamed?: (names: ReadonlyMap<string, string | undefined>) => void;
  onclose: () => void;
}
let { from, onnamed, onclose }: Props = $props();

const saving = new Saving();
/** Nur beim Öffnen vorgeschlagen; danach gilt, was gewählt ist. */
// svelte-ignore state_referenced_locally
let start = $state(from ?? nextStart(weekStart(currentDay.iso), goals.data));
// svelte-ignore state_referenced_locally
const known = lastName(start, goals.data);
const isStandard = (n: string) => MESO_NAMES.some((m) => m === n);
/** Leer = eigener Name. */
let picked = $state<string>(isStandard(known) ? known : '');
let own = $state(isStandard(known) ? '' : known);
let weeks = $state(4);
/** Von Hand gewählt; sonst gilt der Vorschlag, der dem Namen und dem Beginn folgt. */
let chosenNumber = $state<number | undefined>();
let chosen = $state<Record<number, Micro>>({});
let changing = $state<number | undefined>();

const name = $derived(picked || own.trim());
const number = $derived(chosenNumber ?? nextNumber(name, start, goals.data));
const micros = $derived(defaultMicros(name, weeks).map((m, i) => chosen[i] ?? m));
const names = $derived(weekNames({ start, name: name || MESO.own, number, micros }));
const rows = $derived([...names].map(([week, text], i) => ({ week, text, micro: micros[i] ?? 'Build', was: goals.get(week)?.atp })));

const choices = Object.entries(MICRO_GROUPS).flatMap(([group, all]) =>
  all.map((m) => ({ id: m, name: m, sub: MESO.groups[group as keyof typeof MICRO_GROUPS] })),
);

function pick(next: string) {
  picked = next;
  chosenNumber = undefined;
  chosen = {};
}

const save = () =>
  saving.once(async () => {
    const next = new Map(names);
    const before = await goals.rename(next);
    onnamed?.(next);
    undo.offer(MESO.done(next.size), async () => {
      await goals.rename(before);
      onnamed?.(before);
    });
    onclose();
  });
</script>

<Sheet title={MESO.title} {onclose}>
  <div class="names" role="group" aria-label={MESO.name}>
    {#each MESO_NAMES as m (m)}<button class="chip" aria-pressed={picked === m} onclick={() => pick(m)}>{m}</button>{/each}
    <button class="chip" aria-pressed={!picked} onclick={() => pick('')}>{MESO.own}</button>
  </div>
  {#if !picked}
    <input class="box" type="text" maxlength={MAX_NAME} placeholder={MESO.placeholder} aria-label={MESO.own} bind:value={own} />
  {/if}
  <div class="fields">
    <Stepper label={MESO.number} unit={MESO.noNumber} value={number} step={1} min={0} max={MAX_NUMBER} onchange={(v) => (chosenNumber = v)} />
    <Stepper label={MESO.weeks} value={weeks} step={1} min={1} max={MAX_WEEKS} onchange={(v) => (weeks = v)} />
    <div class="from">
      <span aria-live="polite">{MESO.from(isoWeek(start).week)}<small>{shortDate(start)}</small></span>
      <PrevNext prevLabel={MESO.earlier} nextLabel={MESO.later} onprev={() => (start = addDays(start, -7))} onnext={() => (start = addDays(start, 7))} />
    </div>
  </div>
  <ul>
    {#each rows as r, i (r.week)}
      {const kw = $derived(CAL.kw(isoWeek(r.week).week))}
      <li>
        <span class="kw">{kw}</span>
        <span class="text"
          ><b>{r.text.slice(0, -` · ${r.micro}`.length)}</b>{#if r.was && r.was !== r.text}<small>{MESO.was(r.was)}</small>{/if}</span
        >
        <button aria-haspopup="dialog" aria-label={MESO.micro(kw, r.micro)} onclick={() => (changing = i)}>{r.micro}<Icon name="down" size={16} /></button>
      </li>
    {/each}
  </ul>
  {#if saving.error}<p class="error" role="alert">{saving.error}</p>{/if}
  <div class="sheetfoot"><button class="pill solid" disabled={!name || saving.busy} onclick={save}>{MESO.save(weeks)}</button></div>
</Sheet>

{#if changing !== undefined}
  {const at = $derived(changing)}
  <ChoiceSheet
    title={rows[at]?.text ?? ''}
    {choices}
    value={micros[at] ?? ''}
    onchoose={(id) => {
      chosen = { ...chosen, [at]: id as Micro };
      changing = undefined;
    }}
    onclose={() => (changing = undefined)}
  />
{/if}

<style>
  .names {
    display: flex;
    flex-wrap: wrap;
    gap: 16px 8px;
  }
  .fields {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .from {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 48px;
    font-size: 16px;
  }
  .from > span,
  .text {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
    border-top: 1px solid var(--line);
  }
  li {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 56px;
    border-bottom: 1px solid var(--line);
  }
  li:last-child {
    border-bottom: 0;
  }
  .kw {
    flex: none;
    width: 40px;
    font-size: 12px;
    font-weight: 700;
    color: var(--ink2);
  }
  .text {
    flex: 1;
    min-width: 0;
  }
  b {
    font-size: 16px;
    font-weight: 750;
    overflow-wrap: anywhere;
  }
  .text small {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  li button {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 4px;
    min-width: 116px;
    min-height: 48px;
    padding: 0 12px;
    font-size: 14px;
    font-weight: 750;
    border: 1.5px solid var(--line2);
    border-radius: var(--r-inner);
    background: var(--bg);
  }
  .sheetfoot .pill {
    flex: 1;
  }
</style>
