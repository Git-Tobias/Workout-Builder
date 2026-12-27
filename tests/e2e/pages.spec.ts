import axe from 'axe-core';
import { expect, type Page, test } from './test';

// Alle Seiten, die wichtigsten Blätter und der Timer mit den Testdaten (docs/spezifikation/README.md „Tastatur und Vorleser“, E-248).
// axe prüft Kontrast, Namen der Tasten, Überschriften ohne Sprung und eindeutige Kennungen; dazu: Nichts ist breiter als das Bild.
const DAY = '2026-12-25';
const PAGES = [
  '#/heute',
  '#/bibliothek/uebungen',
  '#/bibliothek/uebung/kb-swing',
  '#/bibliothek/uebung/kb-swing/bearbeiten',
  '#/bibliothek/uebung/pull-up',
  '#/bibliothek/uebung/row',
  '#/bibliothek/workouts',
  '#/bibliothek/workout/test-w-karussell',
  '#/start',
  '#/start/test-w-karussell',
  '#/start/std-murph',
  `#/kalender/${DAY}`,
  `#/kalender/${DAY}/planen`,
  `#/kalender/${DAY}/monat`,
  `#/kalender/${DAY}/fortschritt`,
  `#/kalender/${DAY}/verlauf`,
  `#/kalender/${DAY}/ziele`,
  `#/kalender/${DAY}/nachtragen`,
  '#/kalender/ergebnis/test-mal-1',
  '#/kalender/ergebnis/test-mal-1/bearbeiten',
  '#/profil',
  '#/profil/orte',
  '#/profil/ort/test-ort-box',
  '#/profil/ort/test-ort-box/auswahl',
  '#/profil/ort/test-ort-box/equipment/eq-barbell',
  '#/profil/ort/test-ort-box/equipment/eq-kettlebell',
  '#/profil/ort/test-ort-box/scheiben/test-satz-box',
];
/** Seite und die Taste, die dort ein Blatt öffnet. */
const SHEETS: readonly (readonly [string, string | RegExp])[] = [
  ['#/bibliothek/uebungen', 'Filter'],
  ['#/bibliothek/workouts', 'Filter'],
  ['#/bibliothek/uebung/kb-swing', /^Heavy/],
  ['#/bibliothek/uebung/kb-swing/bearbeiten', /^Equipment:/],
  ['#/bibliothek/workout/test-w-karussell', /^Hauptteil/],
  ['#/bibliothek/workout/test-w-karussell', /Farmer Carry/],
  ['#/bibliothek/workout/test-w-karussell', 'Als Text'],
  [`#/kalender/${DAY}/planen`, /^Workout hinzufügen · So/],
  [`#/kalender/${DAY}/fortschritt`, /^Zeitraum/],
  ['#/start/test-plan-1', 'Umplanen'],
  ['#/profil', /^Körpergewicht/],
  ['#/profil', /^Standardinhalte/],
  ['#/start/std-fran', /^Sammlungen/],
  ['#/profil', 'Erklärung: So wählt die App aus'],
  ['#/bibliothek/uebung/kb-swing', 'Erklärung: Last'],
  ['#/bibliothek/uebung/pull-up', 'Erklärung: Last'],
  ['#/start/test-w-karussell', 'Erklärung: So schätzt die App'],
  [`#/kalender/${DAY}`, 'Erklärung: Belastung'],
  [`#/kalender/${DAY}/nachtragen`, 'Erklärung: Gesamt-RPE'],
];

async function prepare(page: Page, colorScheme: 'light' | 'dark') {
  test.slow();
  await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
  await page.clock.install({ time: new Date(`${DAY}T10:00:00`) });
  await page.goto('./#/profil');
  await page.getByRole('button', { name: 'Testdaten laden' }).click();
  await expect(page.getByText('Geladen am 25. Dez.')).toBeVisible();
  await page.evaluate(axe.source);
}

const check = (page: Page, where: string) =>
  test.step(where, async () => {
    const found = await page.evaluate(async () => {
      const { run } = (window as unknown as { axe: typeof axe }).axe;
      const { violations } = await run(document, { resultTypes: ['violations'], rules: { region: { enabled: false } } });
      const wide = document.documentElement.scrollWidth - document.documentElement.clientWidth;
      return [
        ...violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(' ')} ${n.any[0]?.message ?? ''}`)),
        ...(wide > 0 ? [`${wide} px zu breit`] : []),
      ];
    });
    expect.soft(found, where).toEqual([]);
  });

for (const [colorScheme, how] of [
  ['light', 'hell'],
  ['dark', 'dunkel'],
] as const) {
  test(`Alle Seiten: lesbar, benannt, gegliedert und nie zu breit (${how})`, async ({ page }) => {
    await prepare(page, colorScheme);
    for (const url of PAGES) {
      await page.goto(`./${url}`);
      await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
      await expect(page.getByText('…', { exact: true })).toHaveCount(0);
      await check(page, url);
    }
  });

  test(`Blätter, Timer und Danach: lesbar, benannt, gegliedert und nie zu breit (${how})`, async ({ page }) => {
    await prepare(page, colorScheme);
    for (const [url, name] of SHEETS) {
      await page.goto(`./${url}`);
      await page
        .getByRole('main')
        .getByRole('button', { name, exact: typeof name === 'string' })
        .first()
        .click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await check(page, `${url} › ${name}`);
      await page.keyboard.press('Escape');
    }

    await page.goto('./#/start/test-w-karussell');
    await page.getByRole('button', { name: 'Starten', exact: true }).click();
    await expect(page.locator('.timer')).toBeVisible();
    await check(page, 'Vorlauf');
    await page.clock.runFor(12_000);
    await check(page, 'Arbeit');
    await page.getByRole('button', { name: 'Pause' }).click();
    await check(page, 'Angehalten');
    await page.getByRole('button', { name: 'Mehr', exact: true }).click();
    await check(page, 'Menü');
    await page.getByRole('button', { name: 'Workout beenden' }).click();
    await expect(page.getByRole('heading', { name: 'Geschafft' })).toBeVisible();
    await check(page, 'Danach');
  });
}
