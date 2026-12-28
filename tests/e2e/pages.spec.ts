import axe from 'axe-core';
import { loadTestData, openSheet, PAGES, SHEETS } from './places';
import { expect, type Page, test } from './test';

// Alle Seiten, die wichtigsten Blätter und der Timer mit den Testdaten (docs/spezifikation/README.md „Tastatur und Vorleser“, E-248).
// axe prüft Kontrast, Namen der Tasten, Überschriften ohne Sprung und eindeutige Kennungen; dazu: Nichts ist breiter als das Bild.
async function prepare(page: Page, colorScheme: 'light' | 'dark') {
  test.slow();
  await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
  await loadTestData(page);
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
      await openSheet(page, [url, name]);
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
    await page.getByRole('radiogroup', { name: /^RPE / }).first().getByRole('radio').last().click();
    const next = page.getByRole('group', { name: /^Nächstes Mal/ }).first();
    await next.getByRole('button').first().click();
    await check(page, 'Danach › Nächstes Mal');
  });
}
