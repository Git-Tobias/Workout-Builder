import { tick } from 'svelte';
import type { Attachment } from 'svelte/attachments';
import { Drag } from './drag';
import { noMomentum } from './momentum';
import { calm } from './motion';

/** Ab hier ist es ein Wisch und kein zittriger Tipp. */
const START_PX = 10;
const TURN_PX = 60;
const SLIDE_MS = 200;

/**
 * Waagerecht wischen blättert (E-226): nach links `turn(1)`, nach rechts `turn(-1)`. Der Browser behält das senkrechte
 * Scrollen und meldet es mit `pointercancel`; ein Wisch löst deshalb auch keinen Klick aus.
 * Nur für Seiten ohne feste Leisten darin: Während der Bewegung stünden sie nicht mehr am Bildschirm fest.
 */
export const swipe =
  (turn: (step: 1 | -1) => void): Attachment<HTMLElement> =>
  (el) => {
    el.style.touchAction = 'pan-y pinch-zoom';
    // Auch die leere Fläche unter einer kurzen Seite wischt.
    el.style.minHeight = '100svh';
    let drag: Drag | undefined;
    let sliding = false;
    let running: Animation | undefined;

    /** Nur solange sich etwas bewegt, darf nichts über den Rand ragen: Sonst zoomt der Browser am Handy heraus. */
    const clip = (on: boolean) => {
      if (el.parentElement) el.parentElement.style.overflowX = on ? 'clip' : '';
    };
    const settle = () => {
      running?.cancel();
      el.style.translate = '';
      clip(false);
    };
    const slide = (from: number) => {
      settle();
      if (calm()) return;
      clip(true);
      running = el.animate({ translate: [`${from}px`, '0px'] }, { duration: SLIDE_MS, easing: 'ease-out' });
      running.onfinish = settle;
    };

    const down = (e: PointerEvent) => {
      if (!e.isPrimary || e.pointerType === 'mouse') return;
      settle();
      drag = new Drag(e.clientX, e.timeStamp);
      sliding = false;
    };
    const move = (e: PointerEvent) => {
      if (!drag || !e.isPrimary) return;
      drag.move(e.clientX, e.timeStamp);
      sliding ||= Math.abs(drag.distance) > START_PX;
      if (!sliding || calm()) return;
      clip(true);
      el.style.translate = `${drag.distance}px`;
    };
    const end = async (e: PointerEvent) => {
      if (!drag || !e.isPrimary) return;
      const { distance } = drag;
      const turned = e.type === 'pointerup' && sliding && drag.counts(e.timeStamp, TURN_PX);
      drag = undefined;
      if (!sliding) return;
      if (!turned) return slide(distance);
      const step = distance < 0 ? 1 : -1;
      turn(step);
      await tick();
      // Das Neue schließt an das Weggeschobene an wie die nächste Seite in einem Heft.
      slide(step * el.offsetWidth + distance);
    };

    const listening = new AbortController();
    const options = { signal: listening.signal };
    el.addEventListener('pointerdown', down, options);
    el.addEventListener('pointermove', move, options);
    el.addEventListener('pointerup', end, options);
    el.addEventListener('pointercancel', end, options);
    const release = noMomentum({ sideways: true })(el);
    return () => {
      release?.();
      settle();
      listening.abort();
    };
  };
