import { now } from '../adapters/clock';
import { REPORT } from '../i18n/de';
import { problems } from './problems';
import { settings } from './settings.svelte';
import { VERSION } from './version';

const matches = (query: string) => window.matchMedia(query).matches;

/** Fehlerbericht als Text (E-331): Version, Browser, Ansicht und die letzten Fehler, keine Trainings- oder Körperdaten. */
export const report = (): string => {
  const { theme } = settings.data;
  return REPORT.text({
    at: now(),
    version: VERSION,
    browser: navigator.userAgent,
    width: innerWidth,
    height: innerHeight,
    dark: theme === 'auto' ? matches('(prefers-color-scheme: dark)') : theme === 'dark',
    installed: matches('(display-mode: standalone)'),
    problems: problems(),
  });
};
