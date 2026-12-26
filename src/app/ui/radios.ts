import type { Attachment } from 'svelte/attachments';

const STEP: Readonly<Record<string, number>> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

/**
 * „Eins von mehreren“ mit der Tastatur (E-248): Die Gruppe ist ein einziger Halt für Tab, die Pfeiltasten gehen hindurch, Leertaste
 * oder Enter wählt. Die Pfeile wählen nicht selbst, denn manche Auswahl schließt gleich ihr Blatt.
 */
export const radios: Attachment<HTMLElement> = (group) => {
  const options = () => [...group.querySelectorAll<HTMLElement>('[role="radio"]')];
  const halt = (at?: HTMLElement) => {
    const all = options();
    const one = at ?? all.find((o) => o.ariaChecked === 'true') ?? all[0];
    for (const o of all) o.tabIndex = o === one ? 0 : -1;
  };
  const onfocus = (e: FocusEvent) => halt(options().find((o) => o === e.target));
  const onkey = (e: KeyboardEvent) => {
    const step = STEP[e.key];
    if (!step || e.altKey || e.ctrlKey || e.metaKey) return;
    const all = options();
    const at = all.indexOf(e.target as HTMLElement);
    if (at < 0) return;
    e.preventDefault();
    all.at((at + step) % all.length)?.focus();
  };
  halt();
  group.addEventListener('focusin', onfocus);
  group.addEventListener('keydown', onkey);
  return () => {
    group.removeEventListener('focusin', onfocus);
    group.removeEventListener('keydown', onkey);
  };
};
