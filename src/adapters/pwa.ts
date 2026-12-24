import { registerSW } from 'virtual:pwa-register';

// Service Worker für Offline und Installation (E-124). Eine neue Version lädt nur neu,
// solange die App frei ist: kein Timer, keine Ergebnisse, kein fortsetzbares Workout, kein Formular und kein
// offenes Blatt (B-159). Sonst greift sie, sobald die App wieder frei ist.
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
    // Zwischen „übernehmen“ und dem Neuladen kann Zeit liegen, weil der alte Service Worker erst fertig werden muss (B-161).
    onNeedReload() {
      pending = () => location.reload();
      applyIfFree();
    },
    // Der Browser sucht nur beim Öffnen nach Updates; eine installierte App liegt oft tagelang im Hintergrund (E-207).
    onRegisteredSW(_url, registration) {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState !== 'visible') return;
        registration?.update().catch((err: unknown) => console.warn('Update-Suche fehlgeschlagen', err));
      });
    },
    onRegisterError(err) {
      console.warn('Service Worker nicht registriert', err);
    },
  });
}
