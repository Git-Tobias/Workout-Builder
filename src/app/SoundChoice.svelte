<script lang="ts">
import type { SoundLevel } from '../core/settings';
import { SET } from '../i18n/de';
import SettingChoice from './SettingChoice.svelte';

// Klänge des Timers (E-199): dieselbe Wahl im Profil und im Timer unter „Mehr“.
let { onpick }: { onpick?: (level: SoundLevel) => void } = $props();
</script>

<SettingChoice name="sound" label={SET.sound} options={SET.sounds} {onpick} />
