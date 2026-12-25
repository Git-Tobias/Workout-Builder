import { mount } from 'svelte';
import { setupPwa } from './adapters/pwa';
import { keepStorage } from './adapters/storage';
import App from './app/App.svelte';
import { calm } from './app/ui/motion';
import './app/theme.css';

const target = document.getElementById('app');
if (!target) throw new Error('#app fehlt in index.html');
mount(App, { target });

// Die Seite steht und ist bedienbar; die Ladeanimation aus index.html blendet nur noch aus (E-230).
const splash = document.getElementById('splash');
splash?.animate({ opacity: 0 }, { duration: calm() ? 0 : 150, fill: 'forwards' }).addEventListener('finish', () => splash.remove());

setupPwa();
void keepStorage();
