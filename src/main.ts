import { mount } from 'svelte';
import { setupPwa } from './adapters/pwa';
import { keepStorage } from './adapters/storage';
import App from './app/App.svelte';
import './app/theme.css';

const target = document.getElementById('app');
if (!target) throw new Error('#app fehlt in index.html');
mount(App, { target });
setupPwa();
void keepStorage();
