import { loadTestData } from './places';
import { expect, type Page, test } from './test';

// Gespeicherte Module (E-285), Sätze aus docs/spezifikation/bibliothek.md „Module speichern“.
const dialog = (page: Page, name: string) => page.getByRole('dialog', { name, exact: true });
const plus = (page: Page) => page.getByRole('main').getByRole('button', { name: 'Modul', exact: true });
/** Köpfe der Module von oben nach unten. */
const heads = (page: Page) => page.locator('.mhead small');
const bar = (page: Page, text: string) => page.getByRole('status').filter({ hasText: text });

async function newWorkout(page: Page) {
  await page.goto('./#/bibliothek/workouts');
  await page.getByRole('button', { name: 'Neues Workout' }).click();
  await expect(heads(page)).toHaveText(['Hauptteil']);
}

/** Neues Workout, dessen Modul als Warm-up Air Squats hat, und das Blatt „Modul speichern“. */
async function openSave(page: Page) {
  await newWorkout(page);
  const module = dialog(page, 'Modul');
  await page.locator('.mhead').click();
  // Leer gibt es nichts zu speichern.
  await expect(module.getByRole('button', { name: 'Modul speichern' })).toHaveCount(0);
  await module.getByRole('button', { name: 'Warm-up' }).click();
  await module.getByRole('button', { name: 'Fertig' }).click();
  await page.getByRole('button', { name: 'Übung', exact: true }).click();
  const pick = dialog(page, 'Übung hinzufügen');
  await pick.getByRole('searchbox').fill('air squat');
  await pick.getByRole('button', { name: /^Air Squat/ }).click();
  await pick.getByRole('button', { name: 'Fertig' }).click();
  await page.locator('.mhead').click();
  await module.getByRole('button', { name: 'Modul speichern' }).click();
  return dialog(page, 'Modul speichern');
}

async function saveWarmUp(page: Page, name: string) {
  const sheet = await openSave(page);
  await sheet.getByRole('textbox').fill(name);
  await sheet.getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
}

test('Speichern und in ein anderes Workout einsetzen, auch nach dem Neuladen (E-285)', async ({ page }) => {
  // Ohne gespeicherte Module legt „+ Modul“ gleich ein leeres an.
  await newWorkout(page);
  await plus(page).click();
  await dialog(page, 'Modul').getByRole('button', { name: 'Fertig' }).click();
  await expect(heads(page)).toHaveText(['Hauptteil', 'Hauptteil']);

  const sheet = await openSave(page);
  await expect(sheet.getByText('Steht dann bei „+ Modul“ unter Warm-up. Eingesetzt wird immer eine Kopie.')).toBeVisible();
  await sheet.getByRole('button', { name: 'Speichern' }).click();
  await expect(sheet.getByRole('alert')).toHaveText('Bitte einen Namen eingeben (höchstens 60 Zeichen).');
  await sheet.getByRole('textbox').fill('Ganzer Körper');
  await sheet.getByRole('textbox').press('Enter');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(bar(page, '„Ganzer Körper“ gespeichert')).toBeVisible();
  await expect(heads(page)).toHaveText(['Warm-up · Ganzer Körper']);

  await page.reload();
  await newWorkout(page);
  await plus(page).click();
  const add = dialog(page, 'Modul hinzufügen');
  await expect(add.getByRole('heading', { level: 3 })).toHaveText(['Warm-up']);
  const row = add.getByRole('button', { name: /^Ganzer Körper/ });
  await expect(row).toContainText('AMRAP 12:00 · 10 Air Squat');
  await expect(row).toContainText('12 min');
  await row.click();
  // Vor den Hauptteil, und nur dieses Modul geht wieder heraus.
  await expect(heads(page)).toHaveText(['Warm-up · Ganzer Körper', 'Hauptteil']);
  await expect(page.locator('[data-module]').first()).toBeInViewport();
  await page.getByRole('textbox', { name: 'Name des Workouts' }).fill('Neu');
  await bar(page, '„Ganzer Körper“ eingesetzt').getByRole('button', { name: 'Rückgängig' }).click();
  await expect(heads(page)).toHaveText(['Hauptteil']);
  await expect(page.getByRole('textbox', { name: 'Name des Workouts' })).toHaveValue('Neu');

  // Noch einmal, dann der Editor zu: Die Leiste gehört zu ihm.
  await plus(page).click();
  await row.click();
  await expect(bar(page, 'eingesetzt')).toBeVisible();
  await page.getByRole('button', { name: 'Speichern', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Bibliothek' })).toBeVisible();
  await expect(bar(page, 'eingesetzt')).toHaveCount(0);
});

test('Eingesetzt ist eine Kopie; gleicher Name ersetzt, Rückgängig holt das alte zurück (E-285)', async ({ page }) => {
  await saveWarmUp(page, 'Ganzer Körper');
  await newWorkout(page);
  await plus(page).click();
  const add = dialog(page, 'Modul hinzufügen');
  await add.getByRole('button', { name: /^Ganzer Körper/ }).click();
  await page.locator('.entry').click();
  await dialog(page, 'Air Squat').getByRole('button', { name: 'Je Runde mehr' }).click();
  await dialog(page, 'Air Squat').getByRole('button', { name: 'Fertig' }).click();
  await plus(page).click();
  await expect(add).toContainText('10 Air Squat');
  await page.keyboard.press('Escape');

  await page.locator('.mhead').first().click();
  await dialog(page, 'Modul').getByRole('button', { name: 'Modul speichern' }).click();
  const sheet = dialog(page, 'Modul speichern');
  // Der eigene Titel steht schon da, und den gibt es.
  await expect(sheet.getByRole('textbox')).toHaveValue('Ganzer Körper');
  await sheet.getByRole('textbox').fill('GANZER körper');
  await expect(sheet.getByText('„Ganzer Körper“ gibt es schon.')).toBeVisible();
  await sheet.getByRole('button', { name: 'Ersetzen' }).click();
  await plus(page).click();
  await expect(add.getByRole('button', { name: /körper/i })).toHaveCount(1);
  await expect(add).toContainText('11 Air Squat');
  await page.keyboard.press('Escape');
  await bar(page, 'gespeichert').getByRole('button', { name: 'Rückgängig' }).click();
  await plus(page).click();
  await expect(add).toContainText('10 Air Squat');
  await expect(add.getByRole('button', { name: /^Ganzer Körper/ })).toBeVisible();
  // „Leeres Modul“ tut, was die Taste ohne gespeicherte Module tut.
  await add.getByRole('button', { name: 'Leeres Modul' }).click();
  await dialog(page, 'Modul').getByRole('button', { name: 'Fertig' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(heads(page)).toHaveCount(3);
});

test('Umbenennen und löschen über „Bearbeiten“, Workouts bleiben (E-285)', async ({ page }) => {
  await saveWarmUp(page, 'Kurz');
  await saveWarmUp(page, 'Lang');
  await plus(page).click();
  const add = dialog(page, 'Modul hinzufügen');
  await add.getByRole('button', { name: 'Bearbeiten' }).click();
  const list = dialog(page, 'Gespeicherte Module');
  const change = dialog(page, 'Modul ändern');
  await list.getByRole('button', { name: /^Lang/ }).click();
  await change.getByRole('textbox').fill('kurz');
  await change.getByRole('button', { name: 'Übernehmen' }).click();
  await expect(change.getByRole('alert')).toHaveText('Diesen Namen gibt es schon.');
  await change.getByRole('textbox').fill('Mobility');
  await change.getByRole('button', { name: 'Übernehmen' }).click();
  await expect(change).toHaveCount(0);
  await expect(list.getByRole('button', { name: /^Mobility/ })).toBeVisible();
  for (const name of ['Mobility', 'Kurz']) {
    await list.getByRole('button', { name: new RegExp(`^${name}`) }).click();
    await change.getByRole('button', { name: 'Modul löschen' }).click();
    await dialog(page, 'Modul löschen').getByRole('button', { name: 'Löschen' }).click();
    await expect(list.getByRole('button', { name: new RegExp(`^${name}`) })).toHaveCount(0);
  }
  await expect(list.getByText(/^Kein gespeichertes Modul mehr/)).toBeVisible();
  await list.getByRole('button', { name: 'Fertig' }).click();
  await expect(add.getByRole('button', { name: 'Leeres Modul' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(heads(page)).toHaveText(['Warm-up · Lang']);
  await plus(page).click();
  await expect(dialog(page, 'Modul')).toBeVisible();
});

test('Nach Rolle geordnet, am Ort nicht Machbares unten mit Grund und trotzdem einsetzbar (E-285)', async ({ page }) => {
  await loadTestData(page);
  // „Rudern am Stück“ gehört in die Garage, die keinen Rower hat.
  await page.goto('./#/bibliothek/workout/test-w-rudern');
  await plus(page).click();
  const add = dialog(page, 'Modul hinzufügen');
  await expect(add.getByRole('heading', { level: 3 })).toHaveText(['Warm-up', 'Hauptteil', 'Finisher', 'Cool-down']);
  const warmUps = add.locator('section').first().getByRole('button');
  await expect(warmUps).toHaveCount(2);
  await expect(warmUps.first()).toHaveAccessibleName(/^Ganzer Körper/);
  await expect(warmUps.last()).toHaveAccessibleName(/^Rudern und Mobilisieren.*Am Ort fehlt: Rower/);
  await add.getByRole('button', { name: /^Locker ausklingen/ }).click();
  await plus(page).click();
  await add.getByRole('button', { name: /^Swing-Leiter/ }).click();
  await plus(page).click();
  await warmUps.last().click();
  await expect(heads(page)).toHaveText([
    'Warm-up · Rudern und Mobilisieren',
    'Hauptteil',
    'Hauptteil · Swing-Leiter',
    'Cool-down · Locker ausklingen',
  ]);
});
