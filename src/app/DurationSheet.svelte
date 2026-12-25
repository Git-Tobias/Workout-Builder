<script lang="ts">
import { MAX_MINUTES_CHOICES } from '../core/settings';
import { FIT } from '../i18n/de';
import ChoiceSheet from './ui/ChoiceSheet.svelte';

// „Wie lang höchstens?“ für Vorschläge: auf Heute und im Profil (E-217).
interface Props {
  minutes: number;
  onchoose: (minutes: number) => void;
  onclose: () => void;
}
let { minutes, onchoose, onclose }: Props = $props();
const choices = MAX_MINUTES_CHOICES.map((n) => ({ id: String(n), name: n ? FIT.upTo(n) : FIT.noLimitTitle }));
</script>

<ChoiceSheet
  title={FIT.howLong}
  {choices}
  value={String(minutes)}
  onchoose={(id) => {
    onchoose(Number(id));
    onclose();
  }}
  {onclose}
/>
