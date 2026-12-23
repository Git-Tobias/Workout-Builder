<script lang="ts">
import { CAL } from '../i18n/de';
import { router } from './router.svelte';
import { currentDay } from './today.svelte';
import Segmented from './ui/Segmented.svelte';

// Umschalter der vier Kalender-Seiten (E-180, E-203): überall gleich breit an derselben Stelle.
type View = 'woche' | 'monat' | 'fortschritt' | 'verlauf';
interface Props {
  view: View;
  /** Tag in der Adresse; bleibt beim Umschalten erhalten. */
  date: string;
}
let { view, date }: Props = $props();

function go(v: View) {
  // Aus dem aktuellen Monat zurück auf heute, sonst auf den gewählten Tag (E-143).
  const toToday = view === 'monat' && v === 'woche' && date.slice(0, 7) === currentDay.iso.slice(0, 7);
  router.go({ tab: 'kalender', view: v, date: toToday ? currentDay.iso : date });
}
</script>

<Segmented
  label={CAL.views}
  options={[
    { value: 'woche', label: CAL.week },
    { value: 'monat', label: CAL.month },
    // Das längste Wort bekommt mehr Platz, damit es bei 360 px ganz zu lesen ist.
    { value: 'fortschritt', label: CAL.progress, grow: 1.5 },
    { value: 'verlauf', label: CAL.history },
  ]}
  value={view}
  onchange={go}
/>
