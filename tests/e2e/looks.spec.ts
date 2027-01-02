import { DAY, loadTestData, openSheet } from './places';
import { expect, type Page, test } from './test';

// Bildvergleich (Doku 16, „Bildvergleich“, E-334): Die wichtigsten Ansichten mit den Testdaten müssen aussehen wie ihr Bild in
// `looks/`. Ist eine Änderung gewollt: `npx playwright test looks --update-snapshots`, jedes neue Bild ansehen und im PR nennen.
const PAGES = {
  heute: '#/heute',
  uebungen: '#/bibliothek/uebungen',
  steckbrief: '#/bibliothek/uebung/kb-swing',
  'uebung-bearbeiten': '#/bibliothek/uebung/kb-swing/bearbeiten',
  workouts: '#/bibliothek/workouts',
  editor: '#/bibliothek/workout/test-w-karussell',
  start: '#/start',
  briefing: '#/start/test-w-karussell',
  woche: `#/kalender/${DAY}`,
  planen: `#/kalender/${DAY}/planen`,
  monat: `#/kalender/${DAY}/monat`,
  fortschritt: `#/kalender/${DAY}/fortschritt`,
  verlauf: `#/kalender/${DAY}/verlauf`,
  ziele: `#/kalender/${DAY}/ziele`,
  ergebnis: '#/kalender/ergebnis/test-mal-1',
  profil: '#/profil',
  ort: '#/profil/ort/test-ort-box',
} as const;
/** Lange Listen: Der Anfang genügt, weiter unten wiederholt er sich. */
const LISTS = new Set(['uebungen', 'workouts', 'verlauf', 'start']);

/** Am PC ist nur der Aufbau anders, die Farben sind dieselben wie am Handy. */
const onlyOnPhone = (how: string, project: string) => how === 'dunkel' && project === 'pc';

const looks = (page: Page, name: string) =>
  // Die Version ändert sich mit jedem Merge, ihr Aussehen nicht.
  expect.soft(page).toHaveScreenshot(`${name}.png`, { mask: [page.getByRole('button', { name: /^Fehlerbericht/ })] });

/** Die ganze Seite: Das Fenster wird so hoch wie sie. Mit `fullPage` lägen die festen Leisten mitten im Bild. */
async function looksWhole(page: Page, name: string) {
  const window = page.viewportSize();
  if (!window) throw new Error('kein Fenster');
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  await page.setViewportSize({ ...window, height: Math.max(window.height, height) });
  await looks(page, name);
  await page.setViewportSize(window);
}

for (const [colorScheme, how] of [
  ['light', 'hell'],
  ['dark', 'dunkel'],
] as const) {
  test(`Bildvergleich: Seiten (${how})`, async ({ page }, { project }) => {
    test.skip(onlyOnPhone(how, project.name));
    test.slow();
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    await loadTestData(page);
    for (const [name, url] of Object.entries(PAGES)) {
      await page.goto(`./${url}`);
      await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
      await expect(page.getByText('…', { exact: true })).toHaveCount(0);
      await (LISTS.has(name) ? looks : looksWhole)(page, `${name}-${how}`);
    }
  });

  test(`Bildvergleich: Blätter, Timer und Danach (${how})`, async ({ page }, { project }) => {
    test.skip(onlyOnPhone(how, project.name));
    test.slow();
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    await loadTestData(page);
    for (const [name, sheet] of [
      ['blatt-filter', ['#/bibliothek/uebungen', 'Filter']],
      ['blatt-modul', ['#/bibliothek/workout/test-w-karussell', /^Hauptteil/]],
      ['blatt-uebung', ['#/bibliothek/workout/test-w-karussell', /Farmer Carry/]],
    ] as const) {
      await openSheet(page, sheet);
      await looks(page, `${name}-${how}`);
      await page.keyboard.press('Escape');
    }
    // Von hier an läuft die Uhr nur auf Befehl: Im Bild steht immer dieselbe Zeit.
    await page.clock.pauseAt(new Date(`${DAY}T11:00:00`));
    await page.goto('./#/start/test-w-karussell');
    await page.getByRole('button', { name: 'Starten', exact: true }).click();
    await page.clock.runFor(90_000);
    await expect(page.locator('.timer')).toBeVisible();
    await looks(page, `timer-${how}`);
    await page.getByRole('button', { name: 'Mehr', exact: true }).click();
    await page.getByRole('button', { name: 'Workout beenden' }).click();
    await page.clock.runFor(1000);
    await expect(page.getByRole('heading', { name: 'Geschafft' })).toBeVisible();
    await looksWhole(page, `danach-${how}`);
  });

  test(`Bildvergleich: Kopf beim Scrollen (${how})`, async ({ page }, { project }) => {
    test.skip(onlyOnPhone(how, project.name));
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    await loadTestData(page);
    const window = page.viewportSize();
    if (!window) throw new Error('kein Fenster');
    // So niedrig, dass jede Seite weit genug scrollt, auch am PC.
    await page.setViewportSize({ ...window, height: 420 });
    const head = (name: string) =>
      expect.soft(page).toHaveScreenshot(`kopf-${name}-${how}.png`, { clip: { x: 0, y: 0, width: window.width, height: 120 } });
    for (const name of ['woche', 'fortschritt', 'verlauf', 'workouts', 'briefing', 'editor', 'ziele'] as const) {
      await page.goto(`./${PAGES[name]}`);
      await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
      await page.evaluate(() => scrollTo(0, 340));
      await expect(page.locator('[data-stuck]')).toHaveCount(1);
      await head(name);
    }
    await page.goto(`./${PAGES.workouts}`);
    await page.evaluate(() => scrollTo(0, 340));
    await page.locator('.phead').getByRole('button', { name: 'Workout suchen' }).click();
    await page.keyboard.type('fran');
    await expect(page.locator('main .status')).toBeVisible();
    await head('suche');
  });
}
