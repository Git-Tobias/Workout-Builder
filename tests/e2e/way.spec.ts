import { loadTestData } from './places';
import { expect, type Page, test } from './test';

// „Heute leichter oder schwerer“ im Briefing (E-298), Sätze aus docs/spezifikation/start.md.
const chip = (page: Page, name: string) => page.getByRole('main').getByRole('button', { name, exact: true });
const sheet = (page: Page) => page.getByRole('dialog', { name: 'Heute leichter oder schwerer' });

test('Eine Runde weniger nur für diesen Start: Ablauf, Timer und Verlauf nehmen es, das Original bleibt', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await loadTestData(page);
  await page.goto('./#/start/test-w-karussell');
  await expect(page.getByText('Hauptteil · For Time · 4 Runden')).toBeVisible();
  await chip(page, 'Leichter oder schwerer').click();
  await expect(sheet(page).getByRole('radio', { name: 'Wie es ist' })).toHaveAttribute('aria-checked', 'true');
  await expect(sheet(page).getByText('Gilt nur für diesen Start.')).toBeVisible();
  await sheet(page)
    .getByRole('radio', { name: /^Kürzer.*4 → 3 Runden/ })
    .click();
  await expect(sheet(page)).toHaveCount(0);
  await expect(page.getByText('Hauptteil · For Time · 3 Runden')).toBeVisible();
  await expect(page.getByText('4 → 3 Runden, nur für diesen Start')).toBeVisible();

  // Zurück zu „Wie es ist“ geht jederzeit.
  await chip(page, 'Heute leichter').click();
  await sheet(page).getByRole('radio', { name: 'Wie es ist' }).click();
  await expect(page.getByText('Hauptteil · For Time · 4 Runden')).toBeVisible();
  await chip(page, 'Leichter oder schwerer').click();
  await sheet(page)
    .getByRole('radio', { name: /^Kürzer/ })
    .click();
  await page.getByRole('button', { name: 'Starten', exact: true }).click();
  await page.clock.runFor(11_000);
  for (let i = 0; i < 3; i++) {
    await page.clock.fastForward(70_000);
    await page.getByRole('button', { name: 'Runde fertig' }).click();
  }
  await expect(page.getByRole('heading', { name: 'Geschafft' })).toBeVisible();
  // Leichter gemacht und leicht gewesen: Das sagt nichts über das Original.
  await page.getByRole('radiogroup', { name: 'Gesamt-RPE' }).getByRole('radio', { name: 'RPE 5', exact: true }).click();
  await page.getByRole('radiogroup', { name: 'RPE Double KB Front Squat' }).getByRole('radio', { name: 'RPE 5', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Nächstes Mal' })).toHaveCount(0);
  await page.getByRole('radiogroup', { name: 'Sterne' }).getByRole('radio', { name: '4 von 5' }).click();
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByRole('heading', { name: 'Geschafft' })).toHaveCount(0);

  await page.goto('./#/start/test-w-karussell');
  await expect(page.getByText('Hauptteil · For Time · 4 Runden')).toBeVisible();
  await expect(chip(page, 'Leichter oder schwerer')).toBeVisible();
  await expect(page.getByText('Seit dem letzten Mal: 3 → 4 Runden')).toBeVisible();
  await page
    .getByRole('main')
    .getByRole('button', { name: /4 → 3 Runden/ })
    .click();
  await expect(page.getByText(/leichter als geplant/)).toBeVisible();
  // Hat es sich bewährt, lässt es sich übernehmen.
  await expect(page.getByRole('heading', { name: 'Das Workout sonst' })).toBeVisible();
  await page.getByRole('button', { name: 'So übernehmen' }).click();
  await expect(page.getByRole('status')).toContainText('Übernommen vom 25. Dez');
  await page.goto('./#/start/test-w-karussell');
  await expect(page.getByText('Hauptteil · For Time · 3 Runden')).toBeVisible();
});

test('Andere Gewichte: Bereitlegen beginnt neu, und nach langer Pause steht ein Hinweis da', async ({ page }) => {
  await loadTestData(page);
  await page.goto('./#/start/test-w-karussell');
  await expect(page.getByText(/^Letztes Workout vor/)).toHaveCount(0);
  await page
    .getByRole('checkbox', { name: /^Kettlebell/ })
    .first()
    .click();
  await expect(page.getByText('1 von 1')).toBeVisible();
  await chip(page, 'Leichter oder schwerer').click();
  await sheet(page)
    .getByRole('radio', { name: /^Leichtere Gewichte/ })
    .click();
  await expect(page.getByText('0 von 1')).toBeVisible();
  await expect(page.getByText(/Double KB Front Squat 2 × 20 → 2 × 16 kg · und 3 weitere, nur für diesen Start/)).toBeVisible();

  await page.clock.setFixedTime(new Date('2027-01-20T10:00:00'));
  await page.goto('./#/start/std-fran');
  await page.reload();
  await expect(page.getByText(/^Letztes Workout vor \d+ Tagen\. Zum Einstieg reicht etwa die Hälfte\.$/)).toBeVisible();
  await chip(page, 'Leichter oder schwerer').click();
  await expect(sheet(page).getByRole('radio', { name: /^Weniger je Übung.*21-15-9 → 11-8-5/ })).toBeVisible();
});
