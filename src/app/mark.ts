import { withMine } from '../core/library/edit';
import type { Exercise } from '../core/library/exercise';
import { EX, LIB } from '../i18n/de';
import { library } from './library.svelte';
import { notice } from './notice.svelte';
import { undo } from './undo.svelte';

const set = (id: string, on: boolean) => library.update(id, (e) => withMine(e, on));

/** Macht eine Übung zum Favoriten oder nimmt sie heraus (E-279). In der Liste verschwindet sie dabei unter dem Finger, dort mit „Rückgängig“. */
export async function mark({ id, name }: Exercise, on: boolean, inList = false): Promise<void> {
  try {
    await set(id, on);
    if (inList && !on) undo.offer(LIB.unmarked(name), () => set(id, true));
  } catch (e) {
    notice.report(EX.saveError, e);
  }
}
