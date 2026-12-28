import { atRest } from './finger';
import { expect, type Page, test } from './test';

/** Legt Fran auf heute und öffnet Planen. */
async function planFran(page: Page) {
  await page.goto('./#/kalender');
  await page.getByRole('button', { name: 'Planen', exact: true }).click();
  await page.getByRole('button', { name: /^Workout hinzufügen · .* · heute$/ }).click();
  const sheet = page.getByRole('dialog');
  await sheet.getByRole('radio', { name: 'Alle Workouts' }).click();
  await sheet.getByRole('searchbox', { name: 'Workout suchen' }).fill('fran');
  await sheet.getByText('Fran', { exact: true }).click();
  await expect(sheet).toHaveCount(0);
}
const chip = (page: Page) => page.locator('li.today').getByRole('button', { name: 'Fran', exact: true });

async function removeFran(page: Page) {
  await chip(page).click();
  await page.getByRole('button', { name: 'Aus dem Plan nehmen' }).click();
  await expect(chip(page)).toHaveCount(0);
}
const bar = (page: Page) => page.getByRole('status').filter({ hasText: 'Fran entfernt' });

test('Aus dem Plan genommen: „Rückgängig“ legt es auf denselben Tag zurück (E-225)', async ({ page }) => {
  await planFran(page);
  await removeFran(page);
  await expect(bar(page)).toBeVisible();
  await page.getByRole('button', { name: 'Rückgängig' }).click();
  await expect(chip(page)).toHaveCount(1);
  await expect(bar(page)).toHaveCount(0);
});

test('Die Leiste bleibt beim Wechsel der Seite, ist kein Schritt und verschwindet nach 8 Sekunden (E-225)', async ({ page }) => {
  await page.clock.install();
  await planFran(page);
  await removeFran(page);
  await page.goBack();
  await expect(page.getByRole('navigation')).toBeVisible();
  // Über der Leiste unten, am PC rechts neben der Leiste (E-303): Beides bleibt antippbar.
  await atRest(bar(page).locator('.bar'));
  const undo = await bar(page).getByRole('button', { name: 'Rückgängig' }).boundingBox();
  const nav = await page.getByRole('navigation').getByRole('button', { name: 'Start' }).boundingBox();
  const above = (undo?.y ?? 0) + (undo?.height ?? 0) <= (nav?.y ?? 0);
  const beside = (undo?.x ?? 0) >= (nav?.x ?? 0) + (nav?.width ?? 0);
  expect(test.info().project.name === 'pc' ? beside : above).toBe(true);
  await page.getByRole('button', { name: 'Rückgängig' }).click();
  await expect(page.getByText('Fran', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Planen', exact: true }).click();
  await removeFran(page);
  await page.clock.runFor(7_000);
  await expect(bar(page)).toBeVisible();
  await page.clock.runFor(1_500);
  await expect(bar(page)).toHaveCount(0);
  await expect(chip(page)).toHaveCount(0);
});
