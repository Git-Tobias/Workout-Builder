// Bildschirm bleibt im Training an (E-033). Der Browser gibt die Sperre beim Wechsel in den
// Hintergrund frei; beim Zurückkommen wird sie neu angefordert.
let sentinel: WakeLockSentinel | undefined;
let wanted = false;

async function request(): Promise<void> {
  if (!wanted || !('wakeLock' in navigator) || document.visibilityState !== 'visible') return;
  try {
    sentinel = await navigator.wakeLock.request('screen');
  } catch (err) {
    console.warn('Wake Lock abgelehnt', err);
  }
}

function onVisibility(): void {
  if (document.visibilityState === 'visible') void request();
}

export function keepAwake(on: boolean): void {
  wanted = on;
  if (on) {
    document.addEventListener('visibilitychange', onVisibility);
    void request();
  } else {
    document.removeEventListener('visibilitychange', onVisibility);
    void sentinel?.release();
    sentinel = undefined;
  }
}
