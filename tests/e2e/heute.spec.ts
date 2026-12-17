import { expect, test } from '@playwright/test';

test('Heute springt um Mitternacht auf den neuen Tag (B-028)', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 11, 17, 23, 59, 0) });
  await page.goto('./#/heute');
  await expect(page.getByText('Donnerstag, 17. Dezember')).toBeVisible();
  await expect(page.getByText(/^Woche 51/)).toBeVisible();
  // Sonntag → Montag wechselt auch die Woche; hier reicht Do → Fr.
  await page.clock.fastForward('02:00');
  await expect(page.getByText('Freitag, 18. Dezember')).toBeVisible();
});
