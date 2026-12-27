import type { Attachment } from 'svelte/attachments';

/**
 * Für jede Fläche, auf der die App das Ziehen mit dem Finger selbst behandelt oder sperrt (`touch-action`).
 * Chrome am Handy hält einen schnellen Wisch dort trotzdem für Schwung, obwohl nichts scrollt: Der nächste Tipp, egal wohin,
 * bremst dann nur diesen Schwung und löst keinen Klick aus (B-247). Das verhindert nur `preventDefault` auf `touchmove`.
 * `sideways`: nur waagerechte Wische gehören der App, senkrecht scrollt der Browser.
 */
export const noMomentum =
  ({ sideways = false } = {}): Attachment<HTMLElement> =>
  (el) => {
    let from: Touch | undefined;
    /** Entscheidet die erste Bewegung, wie beim Browser. */
    let ours: boolean | undefined;

    const start = (e: TouchEvent) => {
      from = e.touches[0];
      ours = sideways ? undefined : true;
    };
    const move = (e: TouchEvent) => {
      const to = e.touches[0];
      // Zwei Finger zoomen.
      if (!from || !to || e.touches.length > 1) return;
      ours ??= Math.abs(to.clientX - from.clientX) > Math.abs(to.clientY - from.clientY);
      if (ours && e.cancelable) e.preventDefault();
    };

    const listening = new AbortController();
    const { signal } = listening;
    el.addEventListener('touchstart', start, { passive: true, signal });
    el.addEventListener('touchmove', move, { passive: false, signal });
    return () => listening.abort();
  };
