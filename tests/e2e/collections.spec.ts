import { hold } from './finger';
import { expect, type Page, test } from './test';

// Eigene Sammlungen (E-273) und Standardinhalte (E-274), Sätze aus docs/spezifikation/start.md und profil.md.
const row = (page: Page, name: string) => page.getByRole('main').getByRole('button', { name: new RegExp(`^${name}`) });
const dialog = (page: Page, name: string) => page.getByRole('dialog', { name, exact: true });

/** Legt über das Blatt eines Workouts eine Sammlung an; das Workout ist danach darin. */
async function create(page: Page, name: string) {
  await dialog(page, 'Sammlungen').getByRole('button', { name: 'Neue Sammlung' }).click();
  await dialog(page, 'Neue Sammlung').getByRole('textbox').fill(name);
  await dialog(page, 'Neue Sammlung').getByRole('button', { name: 'Übernehmen' }).click();
}

test('Sammlung anlegen, zuordnen und danach filtern; Fran bleibt bei The Girls (E-273)', async ({ page }) => {
  await page.goto('./#/bibliothek/workouts');
  await hold(page, row(page, 'Fran'));
  await dialog(page, 'Fran').getByRole('button', { name: 'Sammlungen' }).click();
  const sheet = dialog(page, 'Sammlungen');
  await expect(sheet.getByRole('button', { name: /^The Girls/ })).toBeDisabled();
  await create(page, 'the girls');
  await expect(page.getByText('Diesen Namen gibt es schon.')).toBeVisible();
  await dialog(page, 'Neue Sammlung').getByRole('textbox').fill('Tests');
  await dialog(page, 'Neue Sammlung').getByRole('button', { name: 'Übernehmen' }).click();
  await expect(sheet.getByRole('button', { name: 'Tests' })).toHaveAttribute('aria-pressed', 'true');
  // Das Blatt steht an der Stelle des Menüs: „Fertig“ führt gleich in die Liste.
  await sheet.getByRole('button', { name: 'Fertig' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);

  // Über das Briefing kommt ein zweites dazu, und eines kann in mehreren sein.
  await row(page, 'Murph').click();
  await page.getByRole('button', { name: /^Sammlungen/ }).click();
  await sheet.getByRole('button', { name: 'Tests' }).click();
  await create(page, 'Urlaub');
  await sheet.getByRole('button', { name: 'Fertig' }).click();
  await expect(page.getByRole('button', { name: /^Sammlungen/ })).toContainText('Heroes · Tests · Urlaub');

  await page.goto('./#/bibliothek/workouts');
  await page.reload();
  await page.getByRole('button', { name: 'Filter', exact: true }).click();
  await dialog(page, 'Filter').getByRole('group', { name: 'Sammlung' }).getByRole('button', { name: 'Tests' }).click();
  await dialog(page, 'Filter').getByRole('button', { name: '2 Workouts zeigen' }).click();
  await expect(row(page, 'Fran')).toBeVisible();
  await expect(row(page, 'Murph')).toBeVisible();
  await expect(row(page, 'Cindy')).toHaveCount(0);
  // Ohne Filter steht jedes Workout einmal da, unter seiner festen Sammlung.
  await page.getByRole('button', { name: /Tests.*entfernen/ }).click();
  await expect(row(page, 'Fran')).toHaveCount(1);
  await expect(page.getByRole('heading', { name: 'Tests' })).toHaveCount(0);
});

test('Sammlungen über den Filter umbenennen und löschen, die Workouts bleiben (E-273)', async ({ page }) => {
  await page.goto('./#/start/std-fran');
  await page.getByRole('button', { name: /^Sammlungen/ }).click();
  await create(page, 'Tests');
  await dialog(page, 'Sammlungen').getByRole('button', { name: 'Fertig' }).click();
  await page.goto('./#/start');
  await page.getByRole('button', { name: 'Filter', exact: true }).click();
  const chips = dialog(page, 'Filter').getByRole('group', { name: 'Sammlung' });
  await chips.getByRole('button', { name: 'Tests' }).click();
  await dialog(page, 'Filter').getByRole('button', { name: 'Eigene Sammlungen bearbeiten' }).click();
  const own = dialog(page, 'Eigene Sammlungen');
  await own.getByRole('button', { name: /^Tests/ }).click();
  await expect(own.getByRole('button', { name: /^Tests/ })).toContainText('1 Workout');
  await dialog(page, 'Sammlung ändern').getByRole('textbox').fill('Benchmarks');
  await dialog(page, 'Sammlung ändern').getByRole('button', { name: 'Übernehmen' }).click();
  await expect(chips.getByRole('button', { name: 'Benchmarks' })).toHaveAttribute('aria-pressed', 'true');

  await own.getByRole('button', { name: /^Benchmarks/ }).click();
  await dialog(page, 'Sammlung ändern').getByRole('button', { name: 'Sammlung löschen' }).click();
  await dialog(page, 'Sammlung löschen').getByRole('button', { name: 'Löschen', exact: true }).click();
  await expect(own.getByText('Noch keine eigene Sammlung')).toBeVisible();
  // Eine neue ist hier noch leer und im Filter gesperrt.
  await own.getByRole('button', { name: 'Neue Sammlung' }).click();
  await dialog(page, 'Neue Sammlung').getByRole('textbox').fill('Leer');
  await dialog(page, 'Neue Sammlung').getByRole('button', { name: 'Übernehmen' }).click();
  await own.getByRole('button', { name: 'Fertig' }).click();
  await expect(chips.getByRole('button', { name: 'Leer' })).toBeDisabled();
  // Der Filter der gelöschten Sammlung ist weg: Alles steht wieder in Abschnitten da.
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: 'The Girls' })).toBeVisible();
  await expect(row(page, 'Fran')).toHaveCount(1);
});

test('Zweimal schnell hintereinander übernommen legt nur eine an (B-257)', async ({ page }) => {
  await page.goto('./#/start/std-fran');
  await page.getByRole('button', { name: /^Sammlungen/ }).click();
  await dialog(page, 'Sammlungen').getByRole('button', { name: 'Neue Sammlung' }).click();
  const field = dialog(page, 'Neue Sammlung').getByRole('textbox');
  await field.fill('Tests');
  await field.evaluate((el) => {
    for (let i = 0; i < 2; i++) el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  });
  await expect(dialog(page, 'Neue Sammlung')).toHaveCount(0);
  await page.reload();
  await page.getByRole('button', { name: /^Sammlungen/ }).click();
  await expect(dialog(page, 'Sammlungen').getByRole('button', { name: 'Tests' })).toHaveCount(1);
});

test('Mitgelieferte Sammlung ausblenden: überall weg, außer was in einer eigenen steht (E-274)', async ({ page }) => {
  await page.goto('./#/start/std-murph');
  await page.getByRole('button', { name: /^Sammlungen/ }).click();
  await create(page, 'Tests');
  await dialog(page, 'Sammlungen').getByRole('button', { name: 'Fertig' }).click();
  await page.goto('./#/profil');
  await page.getByRole('button', { name: /^Standardinhalte/ }).click();
  const sheet = dialog(page, 'Standardinhalte');
  await expect(sheet.getByRole('button', { name: 'Auf Standard zurücksetzen' })).toBeDisabled();
  await sheet.getByRole('switch', { name: /^Heroes/ }).click();
  await sheet.getByRole('switch', { name: /^The Girls/ }).click();
  await expect(sheet.getByText('Workouts daraus bleiben sichtbar')).toBeVisible();
  await sheet.getByRole('button', { name: 'Fertig' }).click();
  await expect(page.getByRole('button', { name: /^Standardinhalte/ })).toContainText('2 ausgeblendet');

  await page.goto('./#/bibliothek/workouts');
  await page.reload();
  await expect(row(page, 'Murph')).toBeVisible();
  for (const gone of ['Fran', 'Cindy', 'DT']) await expect(row(page, gone)).toHaveCount(0);
  await page.getByRole('button', { name: 'Filter', exact: true }).click();
  await expect(dialog(page, 'Filter').getByRole('button', { name: 'The Girls' })).toHaveCount(0);
  await page.keyboard.press('Escape');
  // Steckbrief und eine alte Adresse: nicht mehr in der Liste, das Briefing geht weiter.
  await page.goto('./#/bibliothek/uebung/thruster');
  await expect(page.getByRole('heading', { name: 'Thruster', level: 1 })).toBeVisible();
  await expect(row(page, 'Fran')).toHaveCount(0);
  await page.goto('./#/start/std-fran');
  await expect(page.getByRole('heading', { name: 'Fran', level: 1 })).toBeVisible();
});

test('Auf Standard zurücksetzen: Übungen und Sammlungen wie am Anfang, Eigenes und Tempo bleiben (E-274)', async ({ page }) => {
  await page.goto('./#/bibliothek/uebung/kb-swing/bearbeiten');
  await page.getByRole('textbox', { name: 'Name', exact: true }).fill('Schwung');
  await page.getByRole('button', { name: 'Speichern' }).first().click();
  await expect(page.getByRole('heading', { name: 'Schwung', level: 1 })).toBeVisible();
  await page.goto('./#/profil');
  await page.getByRole('button', { name: /^Standardinhalte/ }).click();
  const sheet = dialog(page, 'Standardinhalte');
  await expect(sheet.getByText('1 Übung geändert')).toBeVisible();
  await sheet.getByRole('switch', { name: /^Beispiele/ }).click();
  await sheet.getByRole('button', { name: 'Auf Standard zurücksetzen' }).click();
  await dialog(page, 'Auf Standard zurücksetzen').getByRole('button', { name: 'Zurücksetzen' }).click();
  await expect(sheet.getByText('Alles auf Standard.')).toBeVisible();
  await expect(sheet.getByRole('switch', { name: /^Beispiele/ })).toBeChecked();
  await sheet.getByRole('button', { name: 'Fertig' }).click();
  await page.goto('./#/bibliothek/uebung/kb-swing');
  await expect(page.getByRole('heading', { name: 'KB Swing', level: 1 })).toBeVisible();
});

test('Ein langes Wort als Name bricht um und läuft über nichts hinaus (B-252)', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('./#/start/std-fran');
  await page.getByRole('button', { name: /^Sammlungen/ }).click();
  await create(page, 'Donaudampfschifffahrtsgesellschaftskapit');
  const sheet = dialog(page, 'Sammlungen');
  await expect(sheet.getByText(/^Donau/)).toBeVisible();
  expect(await sheet.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
  await sheet.getByRole('button', { name: 'Fertig' }).click();
  await page.goto('./#/bibliothek/workouts');
  await page.getByRole('button', { name: 'Filter', exact: true }).click();
  await page.getByRole('button', { name: 'Eigene Sammlungen bearbeiten' }).click();
  const row = dialog(page, 'Eigene Sammlungen').getByRole('button', { name: /^Donau/ });
  const title = await row.locator('.title').evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(title).toBe(0);
});
