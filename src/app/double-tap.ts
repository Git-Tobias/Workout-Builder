import { router } from './router.svelte';

/**
 * Doppelt getippt zählt einmal (B-301): Der zweite Tipp auf dieselbe Stelle gilt nur derselben Taste. Hat der erste die Seite
 * gewechselt, ein Blatt geöffnet oder eine Zeile entfernt, träfe er sonst, was jetzt zufällig dort liegt.
 */
const DOUBLE_MS = 350;
const SAME_SPOT_PX = 24;

let last: { readonly at: number; readonly x: number; readonly y: number; readonly on: unknown } | undefined;

addEventListener(
  'click',
  (e) => {
    // Tasten der Tastatur und Vorleser haben keine Stelle.
    if (!e.detail) return;
    const on = e.target instanceof Element ? (e.target.closest('button, a, label, input') ?? e.target) : e.target;
    const again = last && e.timeStamp - last.at < DOUBLE_MS && Math.hypot(e.clientX - last.x, e.clientY - last.y) < SAME_SPOT_PX;
    if (last && again && (router.moving || on !== last.on)) {
      e.preventDefault();
      e.stopPropagation();
      // Auch ein dritter schneller Tipp gehört noch zum ersten.
      last = { ...last, at: e.timeStamp };
    } else last = { at: e.timeStamp, x: e.clientX, y: e.clientY, on };
  },
  { capture: true },
);
