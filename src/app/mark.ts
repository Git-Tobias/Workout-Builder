import { withMine } from '../core/library/edit';
import type { Exercise } from '../core/library/exercise';
import { EX, LIB } from '../i18n/de';
import { library } from './library.svelte';
import { notice } from './notice.svelte';
import { undo } from './undo.svelte';

const set = (id: string, on: boolean) => library.update(id, (e) => withMine(e, on));

/** Macht eine Übung zum Favoriten oder nimmt sie heraus (E-279). Die Leiste sagt es und nimmt es zurück (E-314). */
export async function mark({ id, name }: Exercise, on: boolean): Promise<void> {
  try {
    await set(id, on);
    undo.offer(LIB.marked(name, on), () => set(id, !on));
  } catch (e) {
    notice.report(EX.saveError, e);
  }
}
