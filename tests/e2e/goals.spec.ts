import { expect, type Page, test } from './test';

// Wochenziele als Tabelle (E-325), Sätze aus docs/spezifikation/kalender.md „Wochenziele“. Heute ist Mi 23. Dezember 2026, Woche 52.
test.beforeEach(async ({ page }) => {
  // Vier Wochen wie am Handy; am PC sind es acht, siehe pc.spec.ts.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.clock.install({ time: new Date('2026-12-23T12:00:00+01:00') });
});

const open = async (page: Page, day = '2026-12-23') => {
  await page.goto(`./#/kalender/${day}/ziele`);
  await expect(row(page, 'Einheiten')).toBeVisible();
};
const row = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const head = (page: Page, kw: number) => page.getByRole('button', { name: new RegExp(`^KW ${kw} `) });
const cell = (page: Page, name: string, week: number) => page.getByRole('button', { name: new RegExp(`^${name}, Woche ${week}: `) });
const entry = (page: Page) => page.getByRole('region', { name: 'Eingabe' });
const tap = (page: Page, name: string) => entry(page).getByRole('button', { name, exact: true }).click();
/** Was in einer Zeile steht, über Wochen: „5“, „–“ oder „2 · 200 Wdh“. */
const line = async (page: Page, name: string, weeks = [52, 53, 1, 2]) =>
  Promise.all(weeks.map(async (w) => (await cell(page, name, w).innerText()).replace('\n', ' · ')));

test('Vier Wochen ohne ATP-Name: eine Zeile gilt für alle, eine Zahl für ihre Woche; gespeichert wird zusammen', async ({ page }) => {
  await page.goto('./#/kalender/2026-12-23');
  await page.getByRole('button', { name: 'Ziele eintragen' }).click();
  await expect(page.getByRole('heading', { name: 'Woche 52 bis 2', exact: true })).toBeVisible();
  await expect(page.getByText('21. Dez – 17. Jan')).toBeVisible();
  // „Einheiten“ ist gewählt, ohne Namen steht das Datum des Montags da, und kein Band.
  await expect(row(page, 'Einheiten')).toHaveAttribute('aria-pressed', 'true');
  await expect(entry(page)).toContainText('Woche 52 bis 2');
  await expect(head(page, 53)).toHaveText(/KW 53\s*28\. Dez/);
  await expect(head(page, 52)).toHaveAttribute('aria-current', 'date');
  await tap(page, '5');
  await expect(entry(page).getByRole('button', { name: '5', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await cell(page, 'Einheiten', 2).click();
  await tap(page, '3');
  expect(await line(page, 'Einheiten')).toEqual(['5', '5', '5', '3']);
  // Verschiedenes: − und + ändern jedes um einen Schritt, eine Zahl setzt alle gleich.
  await row(page, 'Einheiten').click();
  await expect(entry(page).getByPlaceholder('3–5')).toBeVisible();
  await tap(page, 'Einheiten mehr');
  expect(await line(page, 'Einheiten')).toEqual(['6', '6', '6', '4']);
  await row(page, 'Minuten').click();
  await tap(page, '120');
  await tap(page, 'Minuten weniger');
  expect(await line(page, 'Minuten')).toEqual(['115', '115', '115', '115']);

  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByText('4 Wochen gespeichert')).toBeVisible();
  await expect(page.locator('dl > div').first()).toHaveText(/^0\/6\s*Einheiten\s*$/);
  await open(page);
  expect(await line(page, 'Einheiten')).toEqual(['6', '6', '6', '4']);
  await page.getByRole('button', { name: 'Rückgängig' }).click();
  await expect(cell(page, 'Einheiten', 52)).toHaveText('–');
  expect(await line(page, 'Einheiten')).toEqual(['–', '–', '–', '–']);
});

test('Ein zweiter Tipp nimmt die Wahl zurück, die Eingabe verschwindet', async ({ page }) => {
  await open(page);
  await row(page, 'Einheiten').click();
  await expect(entry(page)).toHaveCount(0);
  await cell(page, 'Squat', 53).click();
  await expect(entry(page)).toContainText('Woche 53');
  await cell(page, 'Squat', 53).click();
  await expect(entry(page)).toHaveCount(0);
  await head(page, 53).click();
  await expect(entry(page).getByRole('heading', { name: 'Woche 53' })).toBeVisible();
  await head(page, 53).click();
  await expect(entry(page)).toHaveCount(0);
});

test('Muster: alle auf einmal, Wdh-Ziel, eins für alle; 0 nimmt das Ziel weg', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Bewegungsmuster alle wählen' }).click();
  await expect(entry(page).getByRole('heading', { name: /^Alle Muster/ })).toBeVisible();
  await expect(entry(page).getByText('Wdh-Ziel')).toHaveCount(0);
  await tap(page, '1');
  expect(await line(page, 'Jump')).toEqual(['1', '1', '1', '1']);
  await tap(page, '0');
  expect(await line(page, 'Squat')).toEqual(['–', '–', '–', '–']);

  // Ein Wdh-Ziel ohne Einheiten macht daraus eine (B-331).
  await cell(page, 'Squat', 53).click();
  const reps = entry(page).getByRole('textbox', { name: 'Wdh-Ziel' });
  await reps.fill('200');
  await reps.press('Enter');
  expect(await line(page, 'Squat')).toEqual(['–', '1 · 200 Wdh', '–', '–']);
  // Unlesbares gilt nicht, das Feld zeigt wieder den Wert: Nichts sperrt Speichern (B-330).
  await reps.fill('abc');
  await reps.press('Enter');
  await expect(reps).toHaveValue('200');
  await tap(page, '2');
  await tap(page, 'Für alle Muster');
  expect(await line(page, 'Carry')).toEqual(['–', '2 · 200 Wdh', '–', '–']);
  await row(page, 'Carry').click();
  await expect(reps).toHaveAttribute('placeholder', 'gemischt');
  await cell(page, 'Carry', 53).click();
  // Leer heißt keins.
  await reps.fill('');
  await reps.press('Enter');
  expect(await line(page, 'Carry')).toEqual(['–', '2', '–', '–']);
  await cell(page, 'Squat', 53).click();
  await tap(page, '0');
  expect(await line(page, 'Squat')).toEqual(['–', '–', '–', '–']);
});

test('Eine getippte Zahl gilt für das, was gewählt war, auch wenn man gleich weitertippt oder speichert (P-42)', async ({ page }) => {
  await open(page);
  await cell(page, 'Squat', 53).click();
  await entry(page).getByRole('textbox', { name: 'Wdh-Ziel' }).fill('200');
  await cell(page, 'Hinge', 1).click();
  expect(await line(page, 'Squat')).toEqual(['–', '1 · 200 Wdh', '–', '–']);
  expect(await line(page, 'Hinge')).toEqual(['–', '–', '–', '–']);
  await entry(page).getByRole('textbox', { name: 'Hinge' }).fill('7');
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByText('2 Wochen gespeichert')).toBeVisible();
  await open(page);
  expect(await line(page, 'Hinge')).toEqual(['–', '–', '7', '–']);
});

test('Ganze Woche: wie davor, minus 40 %, nach rechts übertragen, leeren; Namen bleiben; Schritt zurück', async ({ page }) => {
  await open(page);
  const undo = page.getByRole('button', { name: 'Schritt zurück' });
  await expect(undo).toHaveCount(0);
  await head(page, 52).click();
  // Die Woche davor hat nichts, diese auch nicht: kein Übertragen, kein Leeren.
  await expect(entry(page).getByRole('button')).toHaveText(['Mesozyklus anlegen']);
  await page.getByRole('textbox', { name: 'ATP-Woche' }).fill('Base 3 · W1 · Build');
  await expect(head(page, 52)).toHaveText(/KW 52\s*Build/);
  await cell(page, 'Einheiten', 52).click();
  await tap(page, '5');
  await cell(page, 'Minuten', 52).click();
  await tap(page, '120');
  await cell(page, 'Hinge', 52).click();
  await tap(page, '3');
  await head(page, 52).click();
  await tap(page, 'Auf Woche 53 bis 2 übertragen');
  expect(await line(page, 'Einheiten')).toEqual(['5', '5', '5', '5']);
  expect(await line(page, 'Hinge')).toEqual(['3', '3', '3', '3']);
  await expect(head(page, 53)).toHaveText(/KW 53\s*28\. Dez/);
  await head(page, 2).click();
  await tap(page, 'Woche 1 minus 40 %');
  expect(await line(page, 'Einheiten')).toEqual(['5', '5', '5', '3']);
  expect(await line(page, 'Minuten')).toEqual(['120', '120', '120', '70']);
  await tap(page, 'Leeren');
  expect(await line(page, 'Minuten')).toEqual(['120', '120', '120', '–']);
  await tap(page, 'Wie Woche 1');
  expect(await line(page, 'Minuten')).toEqual(['120', '120', '120', '120']);

  // Jede Änderung einzeln zurück, ein getippter Name ist eine; danach ist nichts mehr zu speichern.
  for (const minutes of ['–', '70', '120', '–']) {
    await undo.click();
    expect((await line(page, 'Minuten'))[3]).toBe(minutes);
  }
  for (let i = 0; i < 4; i++) await undo.click();
  await expect(undo).toHaveCount(0);
  await expect(head(page, 52)).toHaveText(/KW 52\s*21\. Dez/);
  await page.getByRole('button', { name: 'Abbrechen' }).click();
  await expect(page.getByRole('heading', { name: 'Woche 52', level: 1 })).toBeVisible();
});

test('Mesozyklus: sein Band begrenzt die Zeile auf seine Wochen; ein freier Name steht im Kopf', async ({ page }) => {
  await open(page);
  await head(page, 53).click();
  await page.getByRole('textbox', { name: 'ATP-Woche' }).fill('Urlaub');
  await expect(head(page, 53)).toHaveText(/KW 53\s*Urlaub/);
  await head(page, 1).click();
  await page.getByRole('textbox', { name: 'ATP-Woche' }).fill('Base 3 · W1 · Build');
  await head(page, 2).click();
  await page.getByRole('textbox', { name: 'ATP-Woche' }).fill('Base 3 · W2 · Deload');
  const band = page.getByRole('button', { name: 'Base 3', exact: true });
  await band.click();
  await expect(entry(page)).toContainText('EinheitenWoche 1 bis 2');
  await tap(page, '4');
  expect(await line(page, 'Einheiten')).toEqual(['–', '–', '4', '4']);
  await band.click();
  await tap(page, '2');
  expect(await line(page, 'Einheiten')).toEqual(['2', '2', '2', '2']);
});

test('Geht ein Ziel nicht auf, steht es unter der Tabelle; speichern geht trotzdem', async ({ page }) => {
  await open(page);
  await tap(page, '4');
  const hint = page.getByText('Woche 53 hat nur 4 Einheiten, aber 5× Lunge.');
  await cell(page, 'Lunge', 53).click();
  await tap(page, '4');
  await expect(hint).toHaveCount(0);
  await tap(page, '5');
  await expect(hint).toBeVisible();
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByText('4 Wochen gespeichert')).toBeVisible();
});

test('Blättern: um so viele Wochen, wie dastehen; Geändertes davor bleibt und wird mitgespeichert', async ({ page }) => {
  await open(page);
  await tap(page, '5');
  await page.getByRole('button', { name: '4 Wochen später' }).click();
  await expect(page.getByRole('heading', { name: 'Woche 3 bis 6', exact: true })).toBeVisible();
  await tap(page, '3');
  await head(page, 3).click();
  await expect(entry(page).getByRole('button', { name: 'Wie Woche 2' })).toBeVisible();
  // Eine einzelne Woche bleibt beim Blättern nicht gewählt, denn sie steht nicht mehr da.
  await page.getByRole('button', { name: '4 Wochen früher' }).click();
  await expect(entry(page)).toHaveCount(0);
  expect(await line(page, 'Einheiten')).toEqual(['5', '5', '5', '5']);
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByText('8 Wochen gespeichert')).toBeVisible();
  await page.goto('./#/kalender/2027-02-10');
  await expect(page.locator('dl > div').first()).toHaveText(/^0\/3\s*Einheiten\s*$/);
});

for (const [width, height] of [
  [360, 640],
  [390, 844],
] as const)
  test(`Die Eingabe verdeckt die gewählte Zeile nie, der Kopf der Wochen bleibt zu sehen (${width} px, P-12)`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width, height });
    await open(page);
    for (const name of ['Minuten', 'Squat', 'Core', 'Jump', 'Lunge']) {
      await row(page, name).click();
      await expect(async () => {
        const [cells, dock, week] = await Promise.all([
          cell(page, name, 52).boundingBox(),
          entry(page).boundingBox(),
          head(page, 52).boundingBox(),
        ]);
        if (!cells || !dock || !week) throw new Error(`${name} fehlt`);
        expect(cells.y + cells.height).toBeLessThanOrEqual(dock.y);
        expect(cells.y).toBeGreaterThanOrEqual(week.y + week.height - 1);
        expect(week.y).toBeGreaterThanOrEqual(0);
        expect(dock.y + dock.height).toBeLessThanOrEqual(height + 1);
      }).toPass({ timeout: 2000 });
    }
    // Alles steht genau unter seiner Woche (B-128), nichts ragt hinaus.
    const spots = await page
      .locator('main button[aria-label*=", Woche 1: "]')
      .evaluateAll((all) => all.map((e) => e.getBoundingClientRect().x));
    expect(spots).toHaveLength(11);
    expect(new Set(spots).size).toBe(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
