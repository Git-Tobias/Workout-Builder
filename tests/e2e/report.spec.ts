import { expect, type Page, test } from './test';

// Sätze aus docs/spezifikation/profil.md „Fehlerbericht“ (E-331).
test.use({ permissions: ['clipboard-read', 'clipboard-write'] });
const clipboard = (page: Page) => page.evaluate(() => navigator.clipboard.readText());

test('Profil zeigt die Version, der Bericht lässt sich ansehen und kopieren', async ({ page }) => {
  await page.goto('./#/profil');
  const row = page.getByRole('button', { name: /^Fehlerbericht/ });
  await expect(row).toContainText(/Version \w+ · \d+\. \w+/);
  await page.evaluate(() => void Promise.reject(new Error('Testfehler')));
  await expect(page.getByRole('alert')).toBeVisible();
  await row.click();
  const sheet = page.getByRole('dialog', { name: 'Fehlerbericht' });
  const text = (await sheet.locator('pre').textContent()) ?? '';
  expect(text).toMatch(/^MetCon Buddy, Fehlerbericht vom/);
  expect(text).toContain('#/profil\nUnerwarteter Fehler: Testfehler');
  await sheet.getByRole('button', { name: 'Fehlerbericht kopieren' }).click();
  await expect(sheet.getByRole('button', { name: 'Kopiert' })).toBeVisible();
  expect(await clipboard(page)).toBe(text);
});

test('Geht das Kopieren nicht, steht der Grund im Blatt, und der Text lässt sich markieren', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.clipboard.writeText = () => Promise.reject(new Error('gesperrt'));
  });
  await page.goto('./#/profil');
  await page.getByRole('button', { name: /^Fehlerbericht/ }).click();
  const sheet = page.getByRole('dialog', { name: 'Fehlerbericht' });
  await sheet.getByRole('button', { name: 'Fehlerbericht kopieren' }).click();
  await expect(sheet.getByRole('alert')).toHaveText('Kopieren ging nicht: gesperrt');
  await expect(sheet.locator('pre')).toHaveCSS('user-select', 'text');
});

test('Eine abgestürzte Seite bietet den Bericht gleich an, mit der Stelle im Code', async ({ page }) => {
  await page.goto('./#/heute');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.evaluate(() => {
    String.prototype.localeCompare = () => {
      throw new Error('Testfehler');
    };
  });
  await page.evaluate(() => {
    location.hash = '#/bibliothek/uebungen';
  });
  await expect(page.getByRole('heading', { name: 'Diese Seite hat einen Fehler' })).toBeVisible();
  await page.getByRole('button', { name: 'Fehlerbericht kopieren' }).click();
  await expect(page.getByRole('button', { name: 'Kopiert' })).toBeVisible();
  expect(await clipboard(page)).toMatch(/#\/bibliothek\/uebungen\nMeldung: Testfehler\nat /);
});
