import type { Attachment } from 'svelte/attachments';
import { calm } from './motion';

const LEAVE_MS = 200;

/**
 * Weich hinaus (E-230): Was über der Seite lag, gleitet nach dem Schließen noch zu `to`, egal wodurch es schloss.
 * Zu diesem Zeitpunkt ist es für die App, für Zurück und für Vorleser schon weg; nur sein Bild kommt für die Bewegung zurück.
 * So wartet niemand, und die neue Seite darunter lässt sich sofort bedienen.
 */
export const leave =
  (to: PropertyIndexedKeyframes): Attachment<HTMLElement> =>
  (el) => {
    const home = el.parentElement;
    // Beim Entfernen vergisst der Browser, wie weit gescrollt war.
    let top = 0;
    const remember = () => {
      top = el.scrollTop;
    };
    el.addEventListener('scroll', remember, { passive: true });
    return () => {
      el.removeEventListener('scroll', remember);
      if (calm()) return;
      el.inert = true;
      el.ariaHidden = 'true';
      el.removeAttribute('role');
      el.removeAttribute('aria-modal');
      el.style.animation = 'none';
      (home?.isConnected ? home : document.body).append(el);
      el.scrollTop = top;
      el.animate(to, { duration: LEAVE_MS, easing: 'ease-out' }).onfinish = () => el.remove();
    };
  };
