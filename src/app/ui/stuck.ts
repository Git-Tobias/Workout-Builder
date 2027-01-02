import type { Attachment } from 'svelte/attachments';

/** So viel vom Kopf einer Seite bleibt beim Scrollen stehen; dieselbe Zahl wie `--head` in theme.css. */
const BAR = 56;
/** Die letzten Pixel gehören schon dazu: Sonst käme das Kleine erst nach dem Halt. */
const NEAR = 4;

/** Ist dieses Stück der Seite ganz unter dem festen Kopf verschwunden? */
export const gone = (el: Element | null | undefined): el is Element => !!el && el.getBoundingClientRect().bottom < BAR;

/**
 * Fester Kopf einer Seite (E-346): setzt `data-stuck`, sobald er oben steht, und ruft `read` nach jedem Scrollen und wenn sich
 * der Inhalt der Seite ändert, höchstens einmal je Bild. `data-flat` = die Seite passt ganz auf den Bildschirm. Dann gibt es
 * nichts zu scrollen, und der Browser hielte eine ans Scrollen gebundene Bewegung fest, wo sie zuletzt war (B-349).
 */
export const stuck =
  (read?: (page: HTMLElement, on: boolean) => void): Attachment<HTMLElement> =>
  (bar) => {
    const page = bar.closest('main');
    if (!page) return;
    let next = 0;
    const look = () => {
      next = 0;
      const on = scrollY > 0 && bar.getBoundingClientRect().bottom <= BAR + NEAR;
      bar.toggleAttribute('data-stuck', on);
      bar.toggleAttribute('data-flat', document.documentElement.scrollHeight <= innerHeight);
      read?.(page, on);
    };
    const ask = () => {
      next ||= requestAnimationFrame(look);
    };
    const listening = new AbortController();
    for (const type of ['scroll', 'resize']) addEventListener(type, ask, { passive: true, signal: listening.signal });
    const changes = new MutationObserver(ask);
    changes.observe(page, { childList: true, characterData: true, subtree: true });
    ask();
    return () => {
      listening.abort();
      changes.disconnect();
      cancelAnimationFrame(next);
    };
  };
