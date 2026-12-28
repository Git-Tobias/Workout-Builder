import type { Locator } from '@playwright/test';
import { expect, type Page, test } from './test';

// Doppelt getippt zählt einmal (B-301), Sätze aus docs/spezifikation/README.md „Einmal ist einmal“.

test.use({ realTaps: true });

/** Zwei Tipps auf dieselbe Stelle, wie ein Finger sie macht; sofort oder erst, wenn die nächste Seite schon da ist. */
async function twice(page: Page, target: Locator, gap: number) {
  await target.scrollIntoViewIfNeeded();
  const box = await target.boundingBox();
  if (!box) throw new Error('Nichts zum Antippen');
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.click(x, y);
  await page.waitForTimeout(gap);
  await page.mouse.click(x, y);
  // Lange genug, damit auch ein zweites Mal fertig wäre.
  await page.waitForTimeout(400);
}
const GAPS = [0, 90];

/** Wie viele Zeilen eine Liste der Datenbank hat. */
const count = (page: Page, table: string) =>
  page.evaluate(
    (name) =>
      new Promise<number>((resolve, reject) => {
        const open = indexedDB.open('workout-builder');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const rows = open.result.transaction(name).objectStore(name).count();
          rows.onsuccess = () => {
            open.result.close();
            resolve(rows.result);
          };
        };
      }),
    table,
  );

for (const gap of GAPS) {
  test(`Neues Workout und Workout kopieren: ein neues, sein Editor bleibt offen (${gap} ms, B-301)`, async ({ page }) => {
    await page.goto('./#/bibliothek/workouts');
    await twice(page, page.getByRole('button', { name: 'Neues Workout' }), gap);
    await expect(page.getByLabel('Name des Workouts')).toBeVisible();
    expect(await count(page, 'workouts')).toBe(1);
    await page.getByLabel('Name des Workouts').fill('Test');
    await twice(page, page.getByRole('button', { name: 'Workout kopieren' }), gap);
    await expect(page.getByLabel('Name des Workouts')).toHaveValue('Test (Kopie)');
    expect(await count(page, 'workouts')).toBe(2);
  });

  test(`Speichern und Zurück gehen nur eine Seite zurück (${gap} ms, B-301)`, async ({ page }) => {
    await page.goto('./#/heute');
    await page.getByRole('navigation').getByRole('button', { name: 'Kalender' }).click();
    await page.getByRole('button', { name: 'Ziele eintragen' }).click();
    await expect(page.getByRole('heading', { name: 'Wochenziele' })).toBeVisible();
    await twice(page, page.getByRole('button', { name: 'Speichern' }), gap);
    await expect(page).toHaveURL(/kalender$/);
    await page.getByRole('navigation').getByRole('button', { name: 'Bibliothek' }).click();
    await page.getByRole('button', { name: /^Fran/ }).click();
    await page.getByRole('button', { name: 'Anpassen' }).click();
    await expect(page.getByLabel('Name des Workouts')).toBeVisible();
    await twice(page, page.getByRole('button', { name: 'Zurück' }), gap);
    await expect(page).toHaveURL(/start\/std-fran$/);
  });
}

test('Wo sich nur eine Zahl oder ein Tag ändert, zählt jeder schnelle Tipp (B-301)', async ({ page }) => {
  await page.goto('./#/kalender/2026-12-07');
  const week = page.getByRole('heading', { level: 1 });
  await expect(week).toHaveText('Woche 50');
  const next = page.getByRole('button', { name: 'Nächste Woche' });
  await next.dblclick();
  await expect(week).toHaveText('Woche 52');
});
