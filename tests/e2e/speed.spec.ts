import type { Locator } from '@playwright/test';
import { addDays } from '../../src/core/calendar/dates';
import type { Workout } from '../../src/core/timer/model';
import { problems } from '../../src/core/workout/edit';
import { workoutMaker } from '../core/random-workout';
import { expect, type Page, putRows, test } from './test';

// Leistungsziele (Doku 16, „Leistungsziele“, E-105, E-335): nach drei Jahren Training am Handy, der Rechner dafür vierfach gebremst.
// Es zählt der beste von mehreren Versuchen: Was andere Programme gerade tun, macht nur langsamer, nie schneller.
const SLOWER = 4;
const TRIES = 4;
const WORKOUTS = 200;
const TRAININGS = 1000;
const START_MS = 1000;
const INPUT_MS = 100;
const TAB_MS = 300;

/** Rechnerzeit statt `page.clock`: Mit angehaltener Uhr ließe sich nichts messen. */
const today = new Date().toISOString().slice(0, 10);

async function threeYears(page: Page) {
  const { randomWorkout, played } = workoutMaker(335);
  const some = Array.from({ length: 150 }, randomWorkout).filter((w) => !problems(w).length);
  const pick = <T>(list: readonly T[], i: number) => structuredClone(list[i % list.length] as T);
  const saved = (w: Workout, i: number) => ({ ...w, id: `w${i}`, name: `Workout ${i}`, v: 1, createdAt: i, updatedAt: i });
  const done = some.map((w) => played(w));
  const long = some.find((w) => w.modules.some((m) => m.role === 'Hauptteil' && m.format.kind === 'forTime' && m.entries.length > 2));
  if (!long) throw new Error('kein passendes Workout für den Editor');
  await page.goto('./#/heute');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await putRows(page, 'workouts', [
    ...Array.from({ length: WORKOUTS }, (_, i) => saved(pick(some, i), i)),
    { ...saved(long, WORKOUTS), id: 'editor' },
  ]);
  await putRows(
    page,
    'history',
    Array.from({ length: TRAININGS }, (_, i) => {
      const date = addDays(today, -Math.floor((i * 3 * 365) / TRAININGS));
      return { ...pick(done, i), id: `h${i}`, workoutId: `w${i % WORKOUTS}`, date, endedAt: Date.parse(date) + i };
    }),
  );
}

const brake = async (page: Page) => (await page.context().newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: SLOWER });

/** Vom Tipp bis zum nächsten gezeichneten Bild, in ms; mit `newPage` bis zu dem Bild, in dem eine andere Seite steht. */
const answer = (target: Locator, newPage = false) =>
  target.evaluate(
    (el, away) =>
      new Promise<number>((done) => {
        const title = () => document.querySelector('main h1')?.textContent;
        const before = title();
        const from = performance.now();
        const look = () => {
          // Zurück zu „Heute“ läuft über die Geschichte des Browsers: Das erste Bild zeigt noch die alte Seite.
          if (away && (!title() || title() === before)) return void requestAnimationFrame(look);
          const { port1, port2 } = new MessageChannel();
          port1.onmessage = () => done(performance.now() - from);
          port2.postMessage(0);
        };
        (el as HTMLElement).click();
        requestAnimationFrame(look);
      }),
    newPage,
  );

/** Der beste Versuch zählt; alle stehen dabei, falls er zu langsam war. */
function check(name: string, times: readonly number[], limit: number) {
  const all = `${name}, in ms: ${times.map(Math.round).join(' · ')}`;
  console.warn(all); // Steht so im Protokoll der CI, auch wenn alles schnell genug war.
  expect.soft(Math.min(...times), all).toBeLessThan(limit);
}

test('Start und Reaktion bleiben auch nach drei Jahren Training schnell', async ({ page }, { project }) => {
  test.skip(project.name !== 'handy', 'Der PC ist nie langsamer als das Handy.');
  test.slow();
  await threeYears(page);
  // Wann der Titel der Seite zum ersten Mal gezeichnet ist, gerechnet vom Öffnen.
  await page.addInitScript(() => {
    const look = new MutationObserver(() => {
      if (!document.querySelector('main h1')) return;
      look.disconnect();
      requestAnimationFrame(() => Object.assign(window, { shownAt: performance.now() }));
    });
    look.observe(document, { childList: true, subtree: true });
  });
  await brake(page);

  for (const url of ['heute', 'start', 'kalender']) {
    const times: number[] = [];
    for (let i = 0; i < TRIES; i++) {
      await page.goto('about:blank');
      await page.goto(`./#/${url}`);
      const shown = await page.waitForFunction(() => (window as { shownAt?: number }).shownAt);
      times.push((await shown.jsonValue()) as number);
    }
    check(`Öffnen auf „${url}“`, times, START_MS);
  }

  const nav = page.getByRole('navigation', { name: 'Hauptnavigation' });
  for (const name of ['Heute', 'Bibliothek', 'Kalender']) {
    const times: number[] = [];
    for (let i = 0; i < TRIES; i++) {
      await nav.getByRole('button', { name: 'Profil' }).click();
      await expect(page.getByRole('heading', { level: 1, name: 'Profil' })).toBeVisible();
      times.push(await answer(nav.getByRole('button', { name }), true));
      await expect(nav.getByRole('button', { name })).toHaveAttribute('aria-current', 'page');
    }
    check(`Tab ${name}`, times, TAB_MS);
  }

  // Eine Eingabe im Editor rechnet die ganze Bilanz neu.
  await page.goto('./#/bibliothek/workout/editor');
  await page
    .getByRole('button', { name: /^Hauptteil.*For Time/ })
    .first()
    .click();
  const more = page.getByRole('dialog').getByRole('button', { name: 'Runden mehr' });
  await expect(more).toBeVisible();
  const times: number[] = [];
  for (let i = 0; i < TRIES; i++) times.push(await answer(more));
  check('Runden im Editor', times, INPUT_MS);
});
