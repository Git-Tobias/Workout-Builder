import { expect, type Page, test } from './test';

// Blatt „Mesozyklus anlegen“ (E-310), Sätze aus docs/spezifikation/kalender.md. Heute ist Mi 23. Dezember 2026, Woche 52.
test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-23T12:00:00+01:00') });
});

const title = 'Mesozyklus anlegen';
const sheet = (page: Page) => page.getByRole('dialog', { name: title });
const kw = (page: Page, week: number) => page.getByRole('button', { name: new RegExp(`^KW ${week} `) });
const units = (page: Page, week: number) => page.getByRole('button', { name: new RegExp(`^Einheiten, Woche ${week}: `) });
/** Wochenziele ab diesem Tag, seine Woche ist gewählt. */
const goalsOf = async (page: Page, day: string, week: number) => {
  await page.goto(`./#/kalender/${day}/ziele`);
  await kw(page, week).click();
  await expect(page.getByRole('textbox', { name: 'ATP-Woche' })).toBeVisible();
};
const oneUnit = async (page: Page, week: number) => {
  await units(page, week).click();
  await page.getByRole('button', { name: 'Einheiten mehr' }).click();
  await kw(page, week).click();
};

test('Im Monat: vier Wochen auf einmal benennen, Ziele bleiben, Rückgängig nimmt nur die Namen zurück', async ({ page }) => {
  await goalsOf(page, '2026-12-14', 51);
  await page.getByRole('textbox', { name: 'ATP-Woche' }).fill('Base 2 · W4 · Deload');
  await page.getByRole('button', { name: 'Speichern' }).click();
  await goalsOf(page, '2026-12-28', 53);
  await oneUnit(page, 53);
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByRole('heading', { name: 'Wochenziele' })).toHaveCount(0);

  await page.goto('./#/kalender/2026-12-23/monat');
  await page.getByRole('button', { name: title }).click();
  // Base geht weiter, ab dieser Woche.
  await expect(sheet(page).getByRole('button', { name: 'Base', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(sheet(page).getByText('Ab Woche 52')).toBeVisible();
  await expect(sheet(page).getByRole('listitem')).toHaveText([
    /KW 52\s*Base 3 · W1\s*Build/,
    /KW 53\s*Base 3 · W2/,
    /KW 1\s*Base 3 · W3/,
    /KW 2\s*Base 3 · W4\s*Deload/,
  ]);
  await sheet(page).getByRole('button', { name: 'KW 53: Build' }).click();
  await page.getByRole('radio', { name: /^Overload/ }).click();
  await sheet(page).getByRole('button', { name: '4 Wochen benennen' }).click();

  await expect(page.getByRole('button', { name: /^KW 52 Base 3 · W1 · Build/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'KW 53 Base 3 · W2 · Overload Ziel 1 Einheit' })).toBeVisible();
  await page.getByRole('button', { name: 'Rückgängig' }).click();
  await expect(page.getByRole('button', { name: 'KW 52', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'KW 53 Ziel 1 Einheit' })).toBeVisible();
});

test('In den Wochenzielen: ab dieser Woche; Ungespeichertes bleibt, der neue Name steht im Feld', async ({ page }) => {
  await goalsOf(page, '2026-12-30', 53);
  await oneUnit(page, 53);
  await page.getByRole('button', { name: title }).click();
  await expect(sheet(page).getByText('Ab Woche 53')).toBeVisible();
  await sheet(page).getByRole('button', { name: 'Eigener Name' }).click();
  // Ohne Namen lässt sich nichts speichern.
  await expect(sheet(page).getByRole('button', { name: '4 Wochen benennen' })).toBeDisabled();
  await sheet(page).getByRole('textbox', { name: 'Eigener Name' }).fill('Hyrox');
  await sheet(page).getByRole('button', { name: '4 Wochen benennen' }).click();
  await expect(page.getByRole('textbox', { name: 'ATP-Woche' })).toHaveValue('Hyrox · W1 · Build');
  await page.getByRole('button', { name: 'Speichern' }).click();

  // „Wie Woche 53“ übernimmt die Ziele, der eigene Name bleibt.
  await goalsOf(page, '2027-01-06', 1);
  await page.getByRole('button', { name: 'Wie Woche 53' }).click();
  await expect(page.getByRole('textbox', { name: 'ATP-Woche' })).toHaveValue('Hyrox · W2 · Build');
  await expect(units(page, 1)).toHaveText('1');
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByRole('heading', { name: 'Wochenziele' })).toHaveCount(0);

  // Eine Woche nur mit Namen hat noch keine Ziele.
  await page.goto('./#/kalender/2027-01-13');
  await page.reload();
  await expect(page.getByText('Hyrox · W3 · Build')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Ziele eintragen' })).toBeVisible();
});

test('Ein vorhandener Name steht als „bisher“ da; nächstes Mal beginnt es dahinter', async ({ page }) => {
  await goalsOf(page, '2026-12-23', 52);
  await page.getByRole('textbox', { name: 'ATP-Woche' }).fill('Base 1 · W1 · Intro');
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByRole('heading', { name: 'Wochenziele' })).toHaveCount(0);
  await page.goto('./#/kalender/2026-12-23/monat');
  await page.getByRole('button', { name: title }).click();
  await expect(sheet(page).getByText('Ab Woche 53')).toBeVisible();
  await expect(sheet(page).getByText(/^bisher/)).toHaveCount(0);
  await sheet(page).getByRole('button', { name: 'Eine Woche früher' }).click();
  await expect(sheet(page).getByText('bisher Base 1 · W1 · Intro')).toBeVisible();
  // Peak endet mit Taper, eine Woche weniger ändert den Vorschlag mit.
  await sheet(page).getByRole('button', { name: 'Peak', exact: true }).click();
  await sheet(page).getByRole('button', { name: 'Wochen weniger' }).click();
  await expect(sheet(page).getByRole('listitem')).toHaveText([/Peak 1 · W1/, /Peak 1 · W2\s*Peak/, /Peak 1 · W3\s*Taper/]);
});

test('Rückgängig wirkt auch in Wochenzielen, die man erst danach geöffnet hat (B-306)', async ({ page }) => {
  await page.goto('./#/kalender/2026-12-23/monat');
  await page.getByRole('button', { name: title }).click();
  await sheet(page).getByRole('button', { name: '4 Wochen benennen' }).click();
  await page.getByRole('button', { name: /^KW 52 Base 1 · W1/ }).click();
  await page.getByRole('button', { name: 'Ziele eintragen' }).click();
  const field = page.getByRole('textbox', { name: 'ATP-Woche' });
  await kw(page, 52).click();
  await expect(field).toHaveValue('Base 1 · W1 · Build');
  await oneUnit(page, 52);
  await page.getByRole('button', { name: 'Rückgängig' }).click();
  await expect(field).toHaveValue('');
  // Anderes Ungespeichertes bleibt.
  await expect(units(page, 52)).toHaveText('1');
});

test('Eine selbst eingestellte Nummer bleibt bei einem anderen Namen (B-307)', async ({ page }) => {
  await page.goto('./#/kalender/2026-12-23/monat');
  await page.getByRole('button', { name: title }).click();
  await sheet(page).getByRole('button', { name: 'Nummer mehr' }).click();
  await sheet(page).getByRole('button', { name: 'Peak', exact: true }).click();
  await expect(sheet(page).getByRole('listitem').first()).toHaveText(/Peak 2 · W1/);
});

test('Der vergebene Name steht im Feld, auch wenn die Woche schon so heißt und das Feld geändert war (B-309)', async ({ page }) => {
  await goalsOf(page, '2026-12-23', 52);
  const field = page.getByRole('textbox', { name: 'ATP-Woche' });
  await field.fill('Base 1 · W1 · Build');
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByRole('heading', { name: 'Wochenziele' })).toHaveCount(0);
  await goalsOf(page, '2026-12-23', 52);
  await expect(field).toHaveValue('Base 1 · W1 · Build');
  await field.fill('Urlaub');
  await page.getByRole('button', { name: title }).click();
  await sheet(page).getByRole('button', { name: '4 Wochen benennen' }).click();
  await expect(field).toHaveValue('Base 1 · W1 · Build');
});
