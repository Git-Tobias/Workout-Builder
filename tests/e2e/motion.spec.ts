import { expect, type Page, test } from './test';

/** Name der Einblendung, „none“ ohne. */
const motion = (page: Page, selector: string) => page.locator(selector).evaluate((el) => getComputedStyle(el).animationName);

async function openDuration(page: Page) {
  await page.goto('./#/profil');
  await expect(page.getByRole('heading', { name: 'Profil', level: 1 })).toBeVisible();
  await page.getByRole('button', { name: /^Dauer/ }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
}

test('Seiten und Blätter erscheinen weich (E-229)', async ({ page }) => {
  await openDuration(page);
  expect(await motion(page, 'main')).not.toBe('none');
  expect(await motion(page, '[role="dialog"]')).not.toBe('none');
  // Danach steht das Blatt genau am unteren Rand.
  const bottom = () => page.getByRole('dialog').evaluate((el) => Math.round(innerHeight - el.getBoundingClientRect().bottom));
  await expect.poll(bottom).toBe(0);
});

test('„Bewegung reduzieren“: nichts bewegt sich (E-229)', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openDuration(page);
  expect(await motion(page, 'main')).toBe('none');
  expect(await motion(page, '[role="dialog"]')).toBe('none');
});

test('Die Aktionstasten im Briefing stehen vom ersten Moment an unten (E-229)', async ({ page }) => {
  await page.goto('./#/start');
  await page.getByText('Cindy', { exact: true }).click();
  const gap = await page.locator('.actionbar').evaluate((el) => Math.round(innerHeight - el.getBoundingClientRect().bottom));
  expect(gap).toBe(0);
});

test('Ein anderer Tag oder eine andere Woche blendet nichts ein (E-229, E-187)', async ({ page }) => {
  await page.goto('./#/kalender/2026-12-17');
  await page.locator('main').evaluate((el) => el.setAttribute('data-same', ''));
  await page.getByRole('button', { name: 'Nächste Woche' }).click();
  await expect(page.getByRole('heading', { name: 'Woche 52', level: 1 })).toBeVisible();
  await expect(page.locator('main[data-same]')).toHaveCount(1);
});
