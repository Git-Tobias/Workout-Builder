<script lang="ts">
import type { Module } from '../../core/timer/model';
import { findNamed, roleOf } from '../../core/workout/saved-module';
import { MOD, ownTitle } from '../../i18n/de';
import { savedModules } from '../saved-modules.svelte';
import InputSheet from '../ui/InputSheet.svelte';
import { undo } from '../undo.svelte';

// Modul unter einem Namen speichern oder das gleichnamige ersetzen (E-285).
interface Props {
  module: Module;
  onsaved: (name: string) => void;
  onclose: () => void;
}
let { module: m, onsaved, onclose }: Props = $props();

const taken = (name: string) => findNamed(savedModules.list, name);

async function save(text: string) {
  const name = text.trim();
  const takeBack = await savedModules.save(m, name);
  onsaved(name);
  undo.offer(MOD.saved(name), takeBack);
}
</script>

<InputSheet
  title={MOD.save}
  label={MOD.name}
  placeholder={MOD.placeholder}
  value={ownTitle(m)}
  read={(text) => savedModules.readName(text)}
  action={(text) => (taken(text) ? MOD.replace : MOD.saveYes)}
  onsave={save}
  {onclose}
>
  {#snippet info(text)}
    {const same = $derived(taken(text))}
    <p class={same ? 'callout' : 'hint'} role="status">{same ? MOD.taken(same.module.title) : MOD.info(roleOf(m))}</p>
  {/snippet}
</InputSheet>

<style>
  .hint {
    margin: 0;
    font-size: 14px;
    color: var(--ink2);
  }
</style>
