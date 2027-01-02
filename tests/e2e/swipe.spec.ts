import { drag, flick, tapOnce } from './finger';
import { expect, type Page, test } from './test';

/** Wischt waagerecht um `by`, von einer Stelle weit genug vom Rand. */
const swipe = (page: Page, by: number, how?: Parameters<typeof drag>[3]) =>
  drag(page, { x: by < 0 ? 320 : 90, y: 420 }, { x: (by < 0 ? 320 : 90) + by, y: 424 }, how);
/** Seite wieder an ihrem Platz. */
const settled = (page: Page) => expect.poll(async () => (await page.getByRole('main').boundingBox())?.x).toBe(0);
/** Zeitraum im Kopf; im Fortschritt nennt ihn auch die Zeile unter dem Diagramm. */
const period = (page: Page, name: string) => page.locator('h1, .page-sub').getByText(name).first();
const title = (page: Page, name: string) => page.getByRole('heading', { name, level: 1 });

test.describe('Wischen im Kalender (E-226)', () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(new Date(2026, 11, 17, 12));
  });

  test('Woche: nach links weiter, nach rechts zurück, derselbe Wochentag, kein Schritt', async ({ page }, info) => {
    test.skip(info.project.name === 'pc', 'Nur mit dem Finger');
    await page.goto('./#/heute');
    await page.getByRole('navigation').getByRole('button', { name: 'Kalender' }).click();
    await expect(title(page, 'Woche 51')).toBeVisible();
    await swipe(page, -150);
    await expect(title(page, 'Woche 52')).toBeVisible();
    await expect(page).toHaveURL(/2026-12-24$/);
    await settled(page);
    await swipe(page, 150);
    await expect(title(page, 'Woche 51')).toBeVisible();
    await settled(page);
    // Auch auf der leeren Fläche unter einer kurzen Seite.
    await drag(page, { x: 90, y: 730 }, { x: 240, y: 730 });
    await expect(title(page, 'Woche 50')).toBeVisible();
    await settled(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.goBack();
    await expect(title(page, 'Heute')).toBeVisible();
  });

  test('Nach einem schnellen Wisch wirkt schon der erste Tipp, und senkrecht scrollt es weiter (B-247)', async ({ page }, info) => {
    test.skip(info.project.name === 'pc', 'Nur mit dem Finger');
    await page.goto('./#/kalender/2026-12-17/monat');
    await expect(title(page, 'Dezember')).toBeVisible();
    await flick(page, { x: 90, y: 420 }, { x: 240, y: 10 });
    await expect(title(page, 'November')).toBeVisible();
    await settled(page);
    await tapOnce(page, page.getByRole('navigation').getByRole('button', { name: 'Profil' }));
    await expect(title(page, 'Profil')).toBeVisible();

    await page.setViewportSize({ width: 390, height: 500 });
    await page.goto('./#/kalender/2026-12-17/monat');
    await expect(title(page, 'Dezember')).toBeVisible();
    await flick(page, { x: 200, y: 400 }, { x: 10, y: -240 });
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(50);
    await expect(title(page, 'Dezember')).toBeVisible();
  });

  test('Monat und Fortschritt wechseln wie mit den Pfeilen', async ({ page }, info) => {
    test.skip(info.project.name === 'pc', 'Nur mit dem Finger');
    await page.goto('./#/kalender/2026-12-17/monat');
    await swipe(page, 150);
    await expect(title(page, 'November')).toBeVisible();
    await page.goto('./#/kalender/2026-12-17/fortschritt');
    const span = page.getByRole('button', { name: /^Zeitraum/ });
    await expect(span).toHaveAccessibleName('Zeitraum: Woche 48 bis 51 · 4 Wochen');
    await swipe(page, -150);
    await expect(span).toHaveAccessibleName('Zeitraum: Woche 52 bis 2 · 4 Wochen');
  });

  test('Nur die aktuelle Woche heißt „diese Woche“, als Text; sonst führt „Zu heute“ zurück (B-183, E-240)', async ({ page }, info) => {
    test.skip(info.project.name === 'pc', 'Nur mit dem Finger');
    await page.setViewportSize({ width: 360, height: 740 });
    const back = page.getByRole('button', { name: 'Zu heute' });
    for (const [path, now, before] of [
      ['', 'Woche 51', 'Woche 50'],
      ['/fortschritt', 'Woche 48 bis 51', 'Woche 44 bis 47'],
    ] as const) {
      await page.goto(`./#/kalender/2026-12-17${path}`);
      await expect(period(page, now)).toBeVisible();
      await expect(back).toHaveCount(0);
      // Ein Hinweis, keine Taste; im Fortschritt sagt es nur die fehlende Taste „Zu heute“ (E-348).
      await expect(page.getByText('14.–20. Dez · diese Woche', { exact: true })).toHaveCount(path ? 0 : 1);
      await expect(page.getByRole('button', { name: /diese Woche/i })).toHaveCount(0);
      const tabs = page.getByRole('radio', { name: 'Monat' });
      const y = (await tabs.boundingBox())?.y;
      await swipe(page, 150);
      await expect(period(page, before)).toBeVisible();
      await settled(page);
      await expect(page.getByText(/diese Woche/i)).toHaveCount(0);
      // Die Taste kommt dazu, ohne dass darunter etwas springt oder rechts übersteht.
      expect((await tabs.boundingBox())?.y).toBe(y);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await back.click();
      await expect(period(page, now)).toBeVisible();
      await expect(back).toHaveCount(0);
    }
  });

  test('Kurz ziehen springt zurück, ein kurzer schneller Wisch wechselt', async ({ page }, info) => {
    test.skip(info.project.name === 'pc', 'Nur mit dem Finger');
    await page.goto('./#/kalender/2026-12-17');
    await swipe(page, -50, { release: false });
    await expect.poll(async () => (await page.getByRole('main').boundingBox())?.x).toBeCloseTo(-50, 0);
    await page.reload();
    await swipe(page, 50, { release: false });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.reload();
    await swipe(page, -45);
    await settled(page);
    await expect(title(page, 'Woche 51')).toBeVisible();
    await swipe(page, -45, { slow: false });
    await expect(title(page, 'Woche 52')).toBeVisible();
  });

  test('Ein Wisch auf einer Taste tippt sie nicht an, senkrecht scrollt', async ({ page }, info) => {
    test.skip(info.project.name === 'pc', 'Nur mit dem Finger');
    await page.setViewportSize({ width: 412, height: 500 });
    await page.goto('./#/kalender/2026-12-17');
    const plan = await page.getByRole('button', { name: 'Planen', exact: true }).boundingBox();
    if (!plan) throw new Error('Taste fehlt');
    const from = { x: plan.x + plan.width / 2, y: plan.y + plan.height / 2 };
    await drag(page, from, { x: from.x - 200, y: from.y });
    await expect(title(page, 'Woche 52')).toBeVisible();
    await settled(page);
    await drag(page, { x: 200, y: 400 }, { x: 220, y: 200 });
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(20);
    await expect(page).toHaveURL(/2026-12-24$/);
  });

  test('Die Maus wischt nicht', async ({ page }, info) => {
    test.skip(info.project.name !== 'pc', 'Nur mit der Maus');
    await page.goto('./#/kalender/2026-12-17');
    await drag(page, { x: 800, y: 420 }, { x: 600, y: 420 });
    await expect(page).toHaveURL(/2026-12-17$/);
    await expect(title(page, 'Woche 51')).toBeVisible();
  });
});
