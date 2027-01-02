import { expect, type Page, test } from './test';

// Querformat am PC (E-261, docs/spezifikation/timer.md): Uhr und Tasten links, die Runde rechts.
async function start(page: Page, name: string) {
  await page.clock.install();
  await page.goto('./#/start');
  await page.getByText(name, { exact: true }).click();
  await page.getByRole('button', { name: 'Starten', exact: true }).click();
  await page.clock.runFor(11_000);
}

const uhr = (page: Page) => page.getByRole('region', { name: 'Uhr' });
const runde = (page: Page) => page.getByRole('list', { name: 'Übungen dieser Runde' });
async function box(l: ReturnType<Page['locator']>) {
  const b = await l.boundingBox();
  if (!b) throw new Error('nicht zu sehen');
  return { ...b, right: b.x + b.width, bottom: b.y + b.height };
}

test('Uhr und Tasten stehen links, die Übungen rechts, das ganze Fenster hat die Farbe des Timers', async ({ page }, info) => {
  test.skip(info.project.name !== 'pc', 'nur am PC');
  await start(page, '21-15-9 & Swing-Finisher');
  for (const [width, height] of [
    [1000, 560],
    [1366, 650],
    [1440, 810],
    [1920, 1080],
  ] as const) {
    await page.setViewportSize({ width, height });
    const [clock, big, status, list, main, schema] = await Promise.all([
      box(uhr(page)),
      box(uhr(page).locator('.big')),
      box(uhr(page).locator('.status')),
      box(runde(page)),
      box(page.getByRole('button', { name: 'Runde fertig → 15' })),
      box(page.getByRole('list', { name: 'Schema' })),
    ]);
    expect(clock.right, `${width}`).toBeLessThan(list.x);
    expect(main.right).toBeLessThan(list.x);
    expect(schema.bottom).toBeLessThanOrEqual(big.y);
    expect(status.bottom).toBeLessThanOrEqual(main.y);
    expect(Math.max(main.bottom, list.bottom)).toBeLessThanOrEqual(height);
    const whole = await page.locator('main.timer').evaluate((t) => [t.clientWidth, t.scrollHeight - t.clientHeight]);
    expect(whole).toEqual([width, 0]);
  }
});

test('Eine lange Liste scrollt in ihrer Karte, die Uhr bleibt stehen', async ({ page }, info) => {
  test.skip(info.project.name !== 'pc', 'nur am PC');
  await start(page, '21-15-9 & Swing-Finisher');
  await page.setViewportSize({ width: 1280, height: 600 });
  const before = await box(uhr(page));
  await runde(page).evaluate((ol) => {
    for (let i = 0; i < 9; i++) ol.append((ol.lastElementChild as Element).cloneNode(true));
  });
  expect(await runde(page).evaluate((ol) => ol.scrollHeight > ol.clientHeight)).toBe(true);
  expect((await box(runde(page))).bottom).toBeLessThanOrEqual(600);
  expect(await box(uhr(page))).toEqual(before);
});

test('„Leertaste“ steht an der Hauptaktion, solange sie sie auslöst', async ({ page }, info) => {
  await start(page, 'Cindy');
  const key = page.getByText('Leertaste');
  if (info.project.name !== 'pc') return expect(key).toBeHidden();
  await expect(key).toBeVisible();
  // Mit der Maus geklickt: Die Leertaste gehört weiter der Hauptaktion (B-210).
  await page.getByRole('button', { name: 'Pause' }).click();
  await expect(key).toBeVisible();
  await page.clock.runFor(1_000);
  await page.getByRole('button', { name: 'Fortsetzen' }).first().click();
  // Mit Tab bei „Pause“: Dort löst die Leertaste „Pause“ aus.
  await page.getByRole('button', { name: 'Runde +1' }).focus();
  await page.keyboard.press('Shift+Tab');
  await expect(page.getByRole('button', { name: 'Pause' })).toBeFocused();
  await expect(key).toBeHidden();
  await page.keyboard.press('Tab');
  await expect(key).toBeVisible();
  // In einem kleinen Fenster gilt der Aufbau vom Handy.
  await page.setViewportSize({ width: 900, height: 700 });
  await expect(key).toBeHidden();
});
