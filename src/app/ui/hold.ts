import type { Attachment } from 'svelte/attachments';
import { settle } from './press';

const HOLD_MS = 500;
/** So weit darf der Finger dabei zittern. */
const STILL_PX = 10;

/** Das Loslassen nach dem langen Drücken ist kein Tipp, auch nicht auf das, was inzwischen unter dem Finger liegt. */
function ignoreRelease(): void {
  const listening = new AbortController();
  const options = { capture: true, signal: listening.signal };
  addEventListener(
    'click',
    (e) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      listening.abort();
    },
    options,
  );
  for (const next of ['pointerdown', 'keydown']) addEventListener(next, () => listening.abort(), options);
}

/**
 * Lange drücken (E-228), am PC Rechtsklick oder Menütaste. Android meldet langes Drücken selbst als `contextmenu`,
 * das iPhone gar nicht; deshalb zählt, was zuerst kommt.
 */
export const hold =
  (run: () => void): Attachment<HTMLElement> =>
  (el) => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let at = { x: 0, y: 0 };
    /** Die eigene Uhr war schneller als das `contextmenu` desselben Fingerdrucks. */
    let held = false;

    const stop = () => clearTimeout(timer);
    const open = () => {
      ignoreRelease();
      run();
    };
    const down = (e: PointerEvent) => {
      stop();
      held = false;
      at = { x: e.clientX, y: e.clientY };
      if (e.isPrimary && e.pointerType !== 'mouse')
        timer = setTimeout(() => {
          held = true;
          open();
        }, HOLD_MS);
    };
    const move = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - at.x, e.clientY - at.y) > STILL_PX) stop();
    };
    const menu = (e: Event) => {
      e.preventDefault();
      stop();
      if (!held) open();
      held = false;
    };

    const listening = new AbortController();
    const options = { signal: listening.signal };
    el.addEventListener('pointerdown', down, options);
    el.addEventListener('pointermove', move, options);
    el.addEventListener('pointerup', stop, options);
    el.addEventListener('pointercancel', stop, options);
    el.addEventListener('contextmenu', menu, options);
    return () => {
      stop();
      listening.abort();
    };
  };

/** So schnell zählt eine gehaltene Taste weiter: zügig, aber man kann noch beim richtigen Wert loslassen. */
const REPEAT_MS = 100;
/** Die Tippfläche reicht ringsum so weit über die sichtbare Taste hinaus (ui/StepButton). */
const AROUND_PX = 8;

let holds = 0;
let current: number | undefined;
/** Nummer des laufenden Gedrückthaltens: Was sich darin ändert, ist zusammen ein Schritt für Rückgängig. */
export const holding = (): number | undefined => current;

/** Gedrückt halten wiederholt `step`, bis man loslässt oder `step` mit `false` endet (E-340). Kurz tippen bleibt ein Klick. */
export const repeat =
  (step: () => boolean): Attachment<HTMLElement> =>
  (el) => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    /** Gilt von Aufsetzen bis Loslassen. */
    let pressing: AbortController | undefined;

    const stop = () => {
      if (!pressing) return;
      clearTimeout(timer);
      pressing.abort();
      pressing = undefined;
      current = undefined;
    };
    // Der nächste Schritt wird erst nach diesem bestellt: Ein langsames Handy zählt langsamer, statt nachzulaufen.
    const go = () => {
      if (step()) timer = setTimeout(go, REPEAT_MS);
      else stop();
    };
    const down = (e: PointerEvent) => {
      if (!e.isPrimary || e.button) return;
      stop();
      pressing = new AbortController();
      const options = { signal: pressing.signal };
      // Am Fenster: Die Maus lässt auch neben der Taste los, und eine an der Grenze gesperrte Taste hört nichts mehr.
      // Scrollt der Finger, kommt `pointercancel`, beim Mausrad nicht.
      for (const end of ['pointerup', 'pointercancel', 'blur', 'wheel']) addEventListener(end, stop, options);
      // Wo die Taste beim Aufsetzen stand: Kommt durch die neue Zahl darüber eine Zeile dazu, zählt sie weiter.
      const box = el.getBoundingClientRect();
      addEventListener(
        'pointermove',
        (to) => {
          const x = Math.max(box.left - to.clientX, to.clientX - box.right);
          const y = Math.max(box.top - to.clientY, to.clientY - box.bottom);
          if (Math.max(x, y) > AROUND_PX) stop();
        },
        options,
      );
      // Android meldet langes Drücken als Menü und bräche es damit ab.
      el.addEventListener('contextmenu', (menu) => menu.preventDefault(), options);
      timer = setTimeout(() => {
        ignoreRelease();
        settle();
        current = ++holds;
        go();
      }, HOLD_MS);
    };

    el.addEventListener('pointerdown', down);
    return () => {
      stop();
      el.removeEventListener('pointerdown', down);
    };
  };
