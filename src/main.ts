import { mount } from 'svelte';
import { setupPwa } from './adapters/pwa';
import { keepStorage } from './adapters/storage';
import App from './app/App.svelte';
import './app/double-tap';
import { watchKeyboard } from './app/ui/keyboard';
import { calm } from './app/ui/motion';
import './app/theme.css';

const target = document.getElementById('app');
if (!target) throw new Error('#app fehlt in index.html');
mount(App, { target, props: { onready: leaveSplash } });

/** Die Seite steht und ist bedienbar; die Ladeanimation aus index.html blendet nur noch aus (E-230). */
function leaveSplash() {
  const splash = document.getElementById('splash');
  const logo = splash?.querySelector('svg');
  if (!splash || !logo) return;
  // War das Logo noch nicht zu sehen, geht sie sofort, sonst blitzte es jetzt erst auf (B-179).
  const unseen = getComputedStyle(logo).opacity === '0';
  const fade = splash.animate({ opacity: 0 }, { duration: unseen || calm() ? 0 : 150, fill: 'forwards' });
  fade.addEventListener('finish', () => splash.remove());
}

watchKeyboard();
setupPwa();
void keepStorage();
