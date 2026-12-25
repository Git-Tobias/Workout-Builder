import { atRest, drag } from './finger';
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

/** Merkt sich, was sich beim Schließen bewegt: Blatt oder Hintergrund und wohin. */
const recordLeaving = (page: Page) =>
  page.addInitScript(() => {
    const left: string[] = [];
    Object.assign(window, { left });
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (frames, options) {
      if (this.matches('.sheet, .scrim')) left.push(`${this.classList[0]} ${JSON.stringify(frames)}`);
      return animate.call(this, frames, options);
    };
  });
const left = (page: Page) => page.evaluate(() => (window as unknown as { left: string[] }).left.splice(0).sort());
const GONE = ['scrim {"opacity":0}', 'sheet {"transform":"translateY(100%)"}'];

test('Ein Blatt schließt auf jedem Weg gleich: es gleitet hinaus, der Hintergrund wird mit hell (E-235, B-181)', async ({ page }) => {
  await recordLeaving(page);
  const sheet = page.getByRole('dialog');
  const ways: Record<string, () => Promise<unknown>> = {
    Zurück: () => page.goBack(),
    Escape: () => page.keyboard.press('Escape'),
    'Tipp daneben': () => page.mouse.click(5, 5),
    Auswahl: () =>
      sheet
        .getByRole('button', { name: /^bis 30 min/i })
        .or(sheet.getByRole('radio', { name: /30 min/i }))
        .first()
        .click(),
    Wischen: async () => {
      await atRest(sheet);
      const box = await sheet.getByRole('heading').first().boundingBox();
      if (!box) throw new Error('Kopf fehlt');
      const x = box.x + box.width / 2;
      await drag(page, { x, y: box.y }, { x, y: box.y + 150 });
    },
  };
  await openDuration(page);
  for (const [name, close] of Object.entries(ways)) {
    if (!(await sheet.count())) await page.getByRole('button', { name: /^Dauer/ }).click();
    await expect(sheet).toBeVisible();
    await close();
    await expect(sheet, name).toHaveCount(0);
    expect(await left(page), name).toEqual(GONE);
    // Danach ist nichts davon übrig, und die Seite scrollt wieder.
    await expect(page.locator('.sheet, .scrim'), name).toHaveCount(0);
  }
});

test('Beim Ziehen wird der Hintergrund mit dem Finger heller und beim Zurückspringen wieder dunkel (E-235)', async ({ page }) => {
  await openDuration(page);
  const sheet = page.getByRole('dialog');
  await atRest(sheet);
  await atRest(page.locator('.scrim'));
  const opacity = () => page.locator('.scrim').evaluate((el) => Number(getComputedStyle(el).opacity));
  expect(await opacity()).toBe(1);
  const box = await sheet.boundingBox();
  if (!box) throw new Error('Blatt fehlt');
  const from = { x: box.x + box.width / 2, y: box.y + 20 };
  await drag(page, from, { x: from.x, y: from.y + 50 });
  await expect.poll(opacity).toBe(1);
  await expect(sheet).toBeVisible();
  await drag(page, from, { x: from.x, y: from.y + box.height / 2 }, { release: false });
  await expect.poll(opacity).toBeCloseTo(0.5, 1);
});

test('Wechselt die Seite aus einem Blatt heraus, gleitet das Blatt über der neuen Seite hinaus (E-235)', async ({ page }) => {
  await recordLeaving(page);
  await page.goto('./#/start');
  await page.getByRole('main').getByRole('button', { name: /^Fran/ }).click({ button: 'right' });
  await left(page);
  await page.getByRole('dialog', { name: 'Fran' }).getByRole('button', { name: 'Anpassen' }).click();
  await expect(page.getByRole('textbox', { name: 'Name des Workouts' })).toBeVisible();
  expect(await left(page)).toEqual(GONE);
  await expect(page.locator('.sheet, .scrim')).toHaveCount(0);
});

test('„Bewegung reduzieren“: Ein Blatt ist sofort ganz weg (E-235)', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await recordLeaving(page);
  await openDuration(page);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(await page.locator('.sheet, .scrim').count()).toBe(0);
  expect(await left(page)).toEqual([]);
});
