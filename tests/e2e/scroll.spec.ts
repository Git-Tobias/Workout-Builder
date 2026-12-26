import { expect, type Page, putRows, test } from './test';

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

test('Lange Liste: der erste Bildschirm steht sofort, der Rest folgt, Zurück findet die Stelle (E-256, E-187)', async ({ page }) => {
  await page.goto('./#/heute');
  await expect(page.getByRole('heading', { name: 'Heute', level: 1 })).toBeVisible();
  const entries = [{ id: 'e', exerciseId: 'air-squat', name: 'Air Squat', measure: 'reps', dose: { mode: 'fixed', value: 20 } }];
  const modules = [
    { id: 'm', role: 'Hauptteil', title: '', format: { kind: 'amrap', durationSec: 600 }, entries, transition: { kind: 'direct' } },
  ];
  const rows = Array.from({ length: 300 }, (_, i) => ({ id: `w${i}`, name: `Nummer ${i}`, status: 'saved', updatedAt: i, v: 1, modules }));
  await putRows(page, 'workouts', rows);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Heute', level: 1 })).toBeVisible();

  const start = page.getByRole('navigation').getByRole('button', { name: 'Start', exact: true });
  const atOnce = await start.evaluate((button) => {
    (button as HTMLElement).click();
    return new Promise<number>((done) => requestAnimationFrame(() => done(document.querySelectorAll('main li').length)));
  });
  expect(atOnce).toBeGreaterThan(10);
  expect(atOnce).toBeLessThan(200);
  await expect(page.getByRole('list', { name: 'Eigene' }).getByRole('listitem')).toHaveCount(300);

  const oldest = page.getByRole('button', { name: /^Nummer 0\b/ });
  await oldest.scrollIntoViewIfNeeded();
  const before = await scrollY(page);
  await oldest.click();
  await expect(page.getByRole('heading', { name: 'Nummer 0', level: 1 })).toBeVisible();
  await page.goBack();
  await expect(oldest).toBeInViewport();
  await expect.poll(() => scrollY(page)).toBe(before);
});

for (const { url, title, query, row } of [
  { url: 'bibliothek/uebungen', title: 'Bibliothek', query: 'press', row: /Press/ },
  { url: 'bibliothek/workouts', title: 'Bibliothek', query: 'cindy', row: /Cindy/ },
  { url: 'start', title: 'Start', query: 'cindy', row: /Cindy/ },
])
  test(`${url}: Suche und Filter bleiben bei Zurück, neu geöffnet ist die Liste ganz (B-176, E-171)`, async ({ page }) => {
    await page.goto(`./#/${url}`);
    const heading = page.getByRole('heading', { name: title, level: 1 });
    const search = page.getByRole('searchbox');
    const push = page.getByRole('group', { name: 'Bewegungsmuster' }).getByRole('button', { name: 'Push', exact: true });
    await search.fill(query);
    await push.click();
    await page.getByRole('listitem').getByRole('button', { name: row }).first().click();
    await expect(heading).toHaveCount(0);
    await page.goBack();
    await expect(heading).toBeVisible();
    await expect(search).toHaveValue(query);
    await expect(push).toHaveAttribute('aria-pressed', 'true');

    const nav = page.getByRole('navigation');
    await nav.getByRole('button', { name: 'Profil', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Profil', level: 1 })).toBeVisible();
    await nav.getByRole('button', { name: title, exact: true }).click();
    if (url === 'bibliothek/workouts') await page.getByRole('radio', { name: /^Workouts/ }).click();
    await expect(search).toHaveValue('');
    await expect(push).toHaveAttribute('aria-pressed', 'false');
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
  await page.setViewportSize({ width: 390, height: 400 });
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
