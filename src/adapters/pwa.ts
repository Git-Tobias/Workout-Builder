import { registerSW } from 'virtual:pwa-register';

// Service Worker für Offline und Installation (E-124). Eine neue Version lädt nur neu,
// solange die App frei ist: kein Timer, keine Ergebnisse, kein fortsetzbares Workout.
// Kommt sie während eines Workouts, greift sie, sobald die App wieder frei ist.
let busy = false;
let pending: (() => void) | undefined;

function applyIfFree(): void {
  if (!busy && pending) {
    const apply = pending;
    pending = undefined;
    apply();
  }
}

export function setAppBusy(value: boolean): void {
  busy = value;
  applyIfFree();
}

export function setupPwa(): void {
  if (!('serviceWorker' in navigator)) return;
  const update = registerSW({
    onNeedRefresh() {
      pending = () => void update(true);
      applyIfFree();
    },
    onRegisterError(err) {
      console.warn('Service Worker nicht registriert', err);
    },
  });
}
