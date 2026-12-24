import { expect, test } from './test';

// Was von außen kaputt ankommt, darf die App nie leer oder hängend zurücklassen (Gesamtprüfung 24.12.2026).

test('unlesbare oder unmögliche Adressen zeigen eine Seite, keine leere App (B-155)', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('./#/start/%');
  await expect(page.getByText('Dieses Workout gibt es nicht')).toBeVisible();
  // Von Hand geänderte Adresse, ohne die App neu zu laden.
  await page.evaluate(() => {
    location.hash = '#/kalender/9999-12-31/monat';
  });
  await expect(page.getByRole('heading', { level: 1, name: /^Woche \d+$/ })).toBeVisible();
  await page.evaluate(() => {
    location.hash = '#/kalender/2026-13-45/planen';
  });
  await expect(page.getByRole('heading', { level: 1, name: /^Woche \d+$/ })).toBeVisible();
  expect(errors).toEqual([]);
});

test('lässt sich die Datenbank nicht öffnen, steht das oben, statt leere Listen zu zeigen (B-154)', async ({ page }) => {
  await page.addInitScript(() => {
    IDBFactory.prototype.open = () => {
      throw new DOMException('gesperrt', 'InvalidStateError');
    };
  });
  await page.goto('./#/kalender/2026-12-24/verlauf');
  await expect(page.getByRole('alert')).toContainText('nicht laden');
});
