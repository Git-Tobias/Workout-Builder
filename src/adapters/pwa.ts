import { registerSW } from 'virtual:pwa-register';
import { loadSession } from './session-store';

// Service Worker für Offline und Installation (E-124). Eine neue Version lädt nur neu,
// wenn gerade kein Workout läuft; sonst greift sie beim nächsten Öffnen der App.
export function setupPwa(): void {
  if (!('serviceWorker' in navigator)) return;
  const update = registerSW({
    onNeedRefresh() {
      if (!loadSession()) void update(true);
    },
    onRegisterError(err) {
      console.warn('Service Worker nicht registriert', err);
    },
  });
}
