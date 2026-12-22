import { expect, type Page, test } from './test';

// Was man öffnet, beginnt oben; Zurück behält die Stelle (E-187, B-118, P-28).
const scrollY = (page: Page) => page.evaluate(() => Math.round(window.scrollY));
const toBottom = (page: Page) => page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));

test('Seite öffnen beginnt oben, Zurück führt an die alte Stelle der Liste (B-118)', async ({ page }) => {
  await page.goto('./#/bibliothek/uebungen');
  const wallBall = page.getByRole('button', { name: /^Wall Ball/ }).first();
  await wallBall.scrollIntoViewIfNeeded();
  const before = await scrollY(page);
  expect(before).toBeGreaterThan(300);
  await wallBall.click();
  await expect(page.getByRole('heading', { name: 'Wall Ball', level: 1 })).toBeVisible();
  expect(await scrollY(page)).toBe(0);

  await page.getByRole('button', { name: 'Zurück' }).click();
  await expect(wallBall).toBeInViewport();
  await expect.poll(() => scrollY(page)).toBe(before);
});

test('Ersetzte Seite beginnt oben: neue Übung nach dem Speichern (B-118)', async ({ page }, info) => {
  test.skip(info.project.name === 'pc', 'Der kurze Steckbrief passt am PC ganz auf den Bildschirm');
  await page.goto('./#/bibliothek/uebung/neu');
  await page.getByRole('textbox', { name: 'Name', exact: true }).fill('Sandbag Test');
  await toBottom(page);
  expect(await scrollY(page)).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Speichern' }).last().click();
  await expect(page.getByRole('heading', { name: 'Sandbag Test', level: 1 })).toBeVisible();
  expect(await scrollY(page)).toBe(0);
});

test('Danach und die Seite nach dem Speichern beginnen oben, auch auf kleinem Bildschirm (B-118)', async ({ page }) => {
  await page.setViewportSize({ width: 740, height: 360 });
  await page.clock.install();
  await page.goto('./#/start');
  const cindy = page.getByRole('button', { name: /Cindy/ }).first();
  await cindy.scrollIntoViewIfNeeded();
  await cindy.click();
  await toBottom(page);
  await page.getByRole('button', { name: 'Starten', exact: true }).click();
  await page.clock.fastForward(12_000);
  await expect(page.getByRole('button', { name: 'Runde +1' })).toBeAttached();
  expect(await scrollY(page)).toBe(0);
  await page.getByRole('button', { name: 'Runde +1' }).click();
  await toBottom(page);
  await page.getByRole('button', { name: 'Mehr' }).click();
  await toBottom(page);
  await page.getByRole('button', { name: 'Workout beenden' }).click();
  await expect(page.getByRole('heading', { name: 'Geschafft' })).toBeVisible();
  expect(await scrollY(page)).toBe(0);

  await page.getByRole('radiogroup', { name: 'Sterne' }).getByRole('radio', { name: '4 von 5' }).click();
  await toBottom(page);
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByRole('heading', { name: 'Start', level: 1 })).toBeVisible();
  await expect.poll(() => scrollY(page)).toBe(0);
});

test('Kalender: ein anderer Tag derselben Woche lässt die Seite stehen (E-187)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 500 });
  await page.goto('./#/kalender/2026-12-16');
  const thursday = page.getByRole('group', { name: 'Tage' }).getByRole('button').nth(3);
  await thursday.waitFor();
  await page.evaluate(() => window.scrollTo(0, 60));
  await thursday.click();
  await expect(thursday).toHaveAttribute('aria-pressed', 'true');
  expect(await scrollY(page)).toBe(60);
});

test('Modul duplizieren öffnet das Blatt der Kopie oben (B-119)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 500 });
  await page.goto('./#/bibliothek/workouts');
  await page.getByRole('button', { name: 'Neues Workout' }).click();
  await page.getByRole('button', { name: /Modul/ }).first().click();
  const sheet = page.getByRole('dialog');
  await sheet.getByRole('button', { name: 'Duplizieren' }).click();
  await expect(sheet).toBeVisible();
  expect(await sheet.evaluate((el) => el.scrollTop)).toBe(0);
});
