import { loadTestData, openSheet, PAGES, SHEETS } from './places';
import { expect, type Page, test } from './test';

// Die Tastatur am Handy verdeckt nichts (docs/spezifikation/README.md „Tastatur am Handy“, E-272, P-43).
// Playwright hat keine Tastatur. Mit `interactive-widget=resizes-content` macht Chrome das Bild um ihre Höhe kürzer; genau das tut `type`.
const PHONE = { width: 360, height: 700 };
const KEYBOARD = 320;
const FIELDS = 'input, textarea';

/** Blätter mit Feldern, die nicht schon in `SHEETS` stehen. Ein neues Blatt mit Feld kommt hier oder dort dazu. */
const MORE_SHEETS: typeof SHEETS = [
  ['#/profil/orte', 'Ort anlegen'],
  ['#/profil/ort/test-ort-box', 'Umbenennen'],
  ['#/profil/ort/test-ort-box', 'Scheiben-Satz anlegen'],
  ['#/profil/ort/test-ort-box', 'Kopieren'],
  ['#/profil/ort/test-ort-box/equipment/eq-kettlebell', 'Gewicht'],
  ['#/profil/ort/test-ort-box/equipment/eq-barbell', /^Leergewicht/],
  ['#/profil/ort/test-ort-box/scheiben/test-satz-box', 'Gewicht'],
  ['#/profil/ort/test-ort-box/scheiben/test-satz-box', 'Umbenennen'],
  ['#/bibliothek/uebung/kb-swing', /^1RM/],
  ['#/bibliothek/uebung/pull-up', /^Heavy/],
  ['#/bibliothek/uebung/pull-up', /^Max-Wdh/],
  ['#/bibliothek/workout/test-w-karussell', 'Übung'],
  ['#/bibliothek/workout/test-w-fuenfer', /^Zwischen den Modulen/],
  ['#/profil/ort/test-ort-box/auswahl', 'Eigenes Equipment anlegen'],
];

/** Alles, was dem Feld mit Fokus im Weg steht. */
const covered = (page: Page) =>
  page.evaluate(async () => {
    // Zwei Bilder: Das erste nach der neuen Größe rechnet noch.
    for (let i = 0; i < 2; i++) await new Promise(requestAnimationFrame);
    const el = document.activeElement;
    if (!el?.matches('input, textarea')) return ['kein Feld im Fokus'];
    const { left, top, bottom, width } = el.getBoundingClientRect();
    const found: string[] = [];
    // Ein Feld, das höher ist als der Platz, darf unten hinausragen.
    const tall = bottom - top > innerHeight / 2;
    const ends = tall ? [top + 6] : [top + 6, bottom - 6];
    for (const y of ends) {
      const at = document.elementFromPoint(left + width / 2, y);
      if (at !== el && !el.closest('label')?.contains(at))
        found.push(`bei y=${Math.round(y)} von ${innerHeight}: ${at?.className ?? 'außerhalb'}`);
    }
    const sheet = el.closest('[role="dialog"]')?.getBoundingClientRect();
    if (sheet && (sheet.top < 0 || sheet.bottom > innerHeight + 1)) found.push(`Blatt von ${sheet.top} bis ${sheet.bottom}`);
    return found;
  });

/** Tastatur auf oder zu, und warten, bis die Seite die neue Höhe kennt. */
async function keyboard(page: Page, open: boolean) {
  const height = PHONE.height - (open ? KEYBOARD : 0);
  await page.setViewportSize({ width: PHONE.width, height });
  await expect.poll(() => page.evaluate(() => document.documentElement.hasAttribute('data-keyboard'))).toBe(open);
}

/** Tippt nacheinander in jedes Feld, öffnet die Tastatur und sieht nach, ob es frei liegt. */
async function typeEverywhere(page: Page, where: string): Promise<number> {
  const root = (await page.getByRole('dialog').count()) ? page.getByRole('dialog').last() : page.getByRole('main');
  const fields = root.locator(FIELDS).filter({ visible: true });
  const count = await fields.count();
  for (let i = 0; i < count; i++) {
    const field = fields.nth(i);
    const name = `${where} › Feld ${i + 1}`;
    // Wie mit dem Finger: erst hinscrollen, möglichst weit unten antippen, dann kommt die Tastatur.
    await field.evaluate((el) => el.scrollIntoView({ block: 'end' }));
    await field.focus();
    await keyboard(page, true);
    expect.soft(await covered(page), name).toEqual([]);
    await keyboard(page, false);
  }
  return count;
}

test.beforeEach(async ({ page }, info) => {
  test.skip(info.project.name === 'pc', 'Am PC gibt es keine Tastatur im Bild');
  page.setDefaultTimeout(5000);
  test.slow();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize(PHONE);
  await loadTestData(page);
});

test('Der Browser macht für die Tastatur Platz, statt sie über die Seite zu legen (E-272)', async ({ page }) => {
  await expect(page.locator('meta[name="viewport"]')).toHaveAttribute('content', /interactive-widget=resizes-content/);
});

test('Jedes Feld auf jeder Seite liegt über der Tastatur (E-272)', async ({ page }) => {
  let fields = 0;
  for (const url of PAGES) {
    await page.goto(`./${url}`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    fields += await typeEverywhere(page, url);
  }
  expect(fields).toBeGreaterThan(20);
});

test('Jedes Feld in jedem Blatt liegt über der Tastatur (E-272)', async ({ page }) => {
  let fields = 0;
  for (const [url, name] of [...SHEETS, ...MORE_SHEETS]) {
    await openSheet(page, [url, name]);
    fields += await typeEverywhere(page, `${url} › ${name}`);
    await page.keyboard.press('Escape');
  }
  expect(fields).toBeGreaterThan(20);
});

test('Auch ein Blatt über einem Blatt steht auf der Tastatur: neue Sammlung (E-272, E-273)', async ({ page }) => {
  await openSheet(page, ['#/start/std-fran', /^Sammlungen/]);
  await page.getByRole('button', { name: 'Neue Sammlung' }).click();
  expect(await typeEverywhere(page, 'Neue Sammlung')).toBe(1);
});

test('Auch beim Speichern und Umbenennen eines Moduls (E-272, E-285)', async ({ page }) => {
  await openSheet(page, ['#/bibliothek/workout/test-w-karussell', /^Hauptteil/]);
  await page.getByRole('button', { name: 'Modul speichern' }).click();
  expect(await typeEverywhere(page, 'Modul speichern')).toBe(1);
  for (let i = 0; i < 2; i++) await page.keyboard.press('Escape');
  await openSheet(page, ['#/bibliothek/workout/test-w-rudern', 'Modul']);
  await page.getByRole('button', { name: 'Bearbeiten' }).click();
  await page
    .getByRole('button', { name: /^Swing-Leiter/ })
    .last()
    .click();
  expect(await typeEverywhere(page, 'Modul ändern')).toBe(1);
});

test('Auch der ATP-Name und das Wdh-Ziel in den Wochenzielen (E-272, E-325)', async ({ page }) => {
  await page.goto('./#/kalender/2026-12-25/ziele');
  await page.getByRole('button', { name: /^KW 53 / }).click();
  expect(await typeEverywhere(page, 'Ganze Woche')).toBe(1);
  await page.getByRole('button', { name: 'Jump', exact: true }).click();
  expect(await typeEverywhere(page, 'Jump')).toBe(2);
});

test('Ein Blatt mit einem Feld zeigt über der Tastatur auch seine Tasten und die Fehlermeldung (E-272)', async ({ page }) => {
  await openSheet(page, ['#/profil/orte', 'Ort anlegen']);
  await keyboard(page, true);
  const sheet = page.getByRole('dialog');
  await sheet.getByRole('textbox').press('Enter');
  for (const it of [sheet.getByRole('alert'), sheet.getByRole('button', { name: 'Abbrechen' }), sheet.getByRole('textbox')])
    await expect(it).toBeInViewport({ ratio: 1 });
});

test('Beim Tippen macht die Leiste unten Platz und kommt mit dem Schließen der Tastatur zurück (E-272)', async ({ page }) => {
  for (const [url, bar] of [
    ['#/bibliothek/uebungen', '.nav'],
    ['#/bibliothek/workout/test-w-karussell', '.actionbar'],
  ] as const) {
    await page.goto(`./${url}`);
    await expect(page.locator(bar)).toBeVisible();
    await page.getByRole('main').locator(FIELDS).first().focus();
    await keyboard(page, true);
    await expect(page.locator(bar)).toBeHidden();
    // Die Zurück-Taste schließt nur die Tastatur, der Fokus bleibt im Feld.
    await keyboard(page, false);
    await expect(page.locator(bar)).toBeVisible();
  }
});

test('Beim Drehen gilt die offene Tastatur weiter, bis sie schließt (E-272)', async ({ page }) => {
  await page.goto('./#/bibliothek/uebungen');
  const nav = page.locator('.nav');
  const search = page.getByRole('main').getByRole('searchbox');
  await search.focus();
  await keyboard(page, true);
  // Quer mit Tastatur, quer ohne, wieder hochkant mit.
  for (const [width, height, open] of [
    [PHONE.height, 180, true],
    [PHONE.height, PHONE.width, false],
    [PHONE.height, 180, true],
    [PHONE.width, PHONE.height - KEYBOARD, true],
    [PHONE.width, PHONE.height, false],
    [PHONE.height, PHONE.width - 60, false],
  ] as const) {
    await page.setViewportSize({ width, height });
    await expect(nav, `${width} × ${height}`).toBeVisible({ visible: !open });
  }
});

test('Auch in „Danach“ liegt jedes Feld frei (E-272)', async ({ page }) => {
  await page.goto('./#/start/test-w-karussell');
  await page.getByRole('button', { name: 'Starten', exact: true }).click();
  await page.clock.runFor(12_000);
  await page.getByRole('button', { name: 'Mehr', exact: true }).click();
  await page.getByRole('button', { name: 'Workout beenden' }).click();
  await expect(page.getByRole('heading', { name: 'Geschafft' })).toBeVisible();
  expect(await typeEverywhere(page, 'Danach')).toBeGreaterThan(0);
});
