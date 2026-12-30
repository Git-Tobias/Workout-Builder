import type { Locator } from '@playwright/test';
import { loadTestData } from './places';
import { expect, type Page, test } from './test';

// Anordnung am PC ab 1100 px (docs/spezifikation/README.md „Am PC“, E-303).
test.beforeEach(({ page: _ }, info) => test.skip(info.project.name !== 'pc', 'nur am PC'));

async function box(l: Locator) {
  const b = await l.boundingBox();
  if (!b) throw new Error('nicht zu sehen');
  return { ...b, right: b.x + b.width, bottom: b.y + b.height };
}

const open = async (page: Page, url: string) => {
  await page.goto(`./${url}`);
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
};

test('Leiste links mit Start ganz oben; unter 1100 px steht sie unten', async ({ page }) => {
  await open(page, '#/heute');
  const nav = page.getByRole('navigation');
  const item = (name: string) => box(nav.getByRole('button', { name }));
  for (const width of [1100, 1440]) {
    await page.setViewportSize({ width, height: 700 });
    const [bar, main, start, today, profile] = [
      await box(nav),
      await box(page.getByRole('main')),
      await item('Start'),
      await item('Heute'),
      await item('Profil'),
    ];
    expect(bar).toMatchObject({ x: 0, y: 0, height: 700 });
    expect(main.x, `${width}`).toBeGreaterThanOrEqual(bar.right);
    expect(start.bottom).toBeLessThan(today.y);
    expect(today.bottom).toBeLessThan(profile.y);
  }
  await page.setViewportSize({ width: 1099, height: 700 });
  expect(await box(nav)).toMatchObject({ x: 0, bottom: 700 });
  expect((await item('Start')).x).toBeGreaterThan((await item('Heute')).right);
});

test('Karten stehen in zwei Spalten, schon bei 1100 px und nie zu breit; darunter in einer', async ({ page }) => {
  await loadTestData(page);
  for (const [url, left, right] of [
    ['#/kalender/2026-12-25', 'Außerdem in dieser Woche', 'Bewegungsmuster'],
    ['#/kalender/2026-12-25/fortschritt', 'Umfang und Belastung', 'Bewegungsmuster'],
    ['#/profil', 'Training', 'App'],
    ['#/start/test-w-motor', 'Ablauf', 'Bereitlegen'],
    ['#/kalender/ergebnis/test-mal-42', 'Bewertung', 'Verlauf'],
    ['#/bibliothek/uebung/kb-swing', 'Last und Tempo', 'Details'],
  ] as const) {
    await open(page, url);
    const [a, b] = [left, right].map((name) => page.getByRole('heading', { name, exact: true })) as [Locator, Locator];
    for (const width of [1100, 1920]) {
      await page.setViewportSize({ width, height: 800 });
      expect((await box(b)).x, `${url} ${width}`).toBeGreaterThan((await box(a)).x + 300);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    }
    await page.setViewportSize({ width: 1000, height: 800 });
    expect(Math.abs((await box(b)).x - (await box(a)).x), url).toBeLessThan(2);
  }
});

test('Listen zeigen zwei Zeilen nebeneinander, von links nach rechts', async ({ page }) => {
  await loadTestData(page);
  for (const [url, rows] of [
    ['#/bibliothek/workouts', '.list li'],
    ['#/bibliothek/uebungen', '.list li'],
    ['#/kalender/2026-12-25/verlauf', '.list button'],
  ] as const) {
    await open(page, url);
    const [first, second, third] = [0, 1, 2].map((i) => page.locator(rows).nth(i)) as [Locator, Locator, Locator];
    const [a, b, c] = [await box(first), await box(second), await box(third)];
    expect(b.x, url).toBeGreaterThan(a.right);
    expect(b.y).toBe(a.y);
    expect(c.x).toBe(a.x);
    expect(c.y).toBeGreaterThanOrEqual(a.bottom);
  }
});

test('Formulare bleiben schmal; die Aktionsleiste deckt die ganze Breite', async ({ page }) => {
  await loadTestData(page);
  for (const url of ['#/bibliothek/uebung/kb-swing/bearbeiten', '#/kalender/2026-12-25/nachtragen', '#/profil/orte']) {
    await open(page, url);
    expect((await box(page.getByRole('main'))).width, url).toBeLessThanOrEqual(560);
  }
  await open(page, '#/start/test-w-motor');
  expect((await box(page.locator('.actionbar'))).width).toBeGreaterThan(1400);
  expect((await box(page.getByRole('button', { name: 'Starten', exact: true }))).width).toBeLessThan(400);
});

test('Wochenziele: acht Wochen nebeneinander über die ganze Breite, die Eingabe darunter fest (E-325)', async ({ page }) => {
  await loadTestData(page);
  await open(page, '#/kalender/2026-12-25/ziele');
  await expect(page.getByRole('heading', { name: 'Woche 52 bis 6', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Einheiten, Woche / })).toHaveCount(8);
  expect((await box(page.getByRole('main'))).width).toBeGreaterThan(1000);
  expect((await box(page.getByRole('region', { name: 'Eingabe' }))).bottom).toBe(page.viewportSize()?.height);
  // Wird das Fenster schmal, gibt es für eine Woche, die nicht mehr dasteht, auch keine Eingabe (B-333).
  const size = page.viewportSize() ?? { width: 1440, height: 900 };
  await page.getByRole('button', { name: /^KW 5 / }).click();
  await expect(page.getByRole('textbox', { name: 'ATP-Woche' })).toBeVisible();
  await page.setViewportSize({ width: 800, height: 900 });
  await expect(page.getByRole('button', { name: /^Einheiten, Woche / })).toHaveCount(4);
  await expect(page.getByRole('region', { name: 'Eingabe' })).toHaveCount(0);
  await page.setViewportSize(size);
  await expect(page.getByRole('region', { name: 'Eingabe' })).toContainText('Woche 5');
  await page.getByRole('button', { name: '8 Wochen später' }).click();
  await expect(page.getByRole('heading', { name: 'Woche 7 bis 14', exact: true })).toBeVisible();
});
