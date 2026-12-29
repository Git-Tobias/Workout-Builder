<script lang="ts">
import Help from '../ui/Help.svelte';
import Points from './Points.svelte';

// Was mehrere Wörter zur Wahl heißen, je eins mit einem Satz und einem Beispiel (E-319).
interface Props {
  title: string;
  intro: string;
  items: readonly (readonly [name: string, text: string])[];
}
let { title, intro, items }: Props = $props();
</script>

<Help {title} small>
  <p>{intro}</p>
  <Points {items} />
</Help>
