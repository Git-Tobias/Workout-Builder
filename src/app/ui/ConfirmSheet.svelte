<script lang="ts">
import { W } from '../../i18n/de';
import Sheet from './Sheet.svelte';

// Rückfrage vor etwas, das sich nicht rückgängig machen lässt (Löschen).
interface Props {
  title: string;
  text: string;
  confirmLabel: string;
  onconfirm: () => void;
  onclose: () => void;
}
let { title, text, confirmLabel, onconfirm, onclose }: Props = $props();
</script>

<Sheet {title} {onclose}>
  <p>{text}</p>
  <div class="pair">
    <button class="pill outline" onclick={onclose}>{W.cancel}</button>
    <button class="pill danger" onclick={onconfirm}>{confirmLabel}</button>
  </div>
</Sheet>

<style>
  p {
    margin: 0;
    font-size: 16px;
    line-height: 1.4;
  }
  .pair {
    display: flex;
    gap: 10px;
  }
  .pill {
    flex: 1;
  }
  .danger {
    background: var(--err);
    color: var(--surf);
  }
</style>
