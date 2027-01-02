import type { Locator } from '@playwright/test';
import { atRest, press } from './finger';
import { expect, test } from './test';

// − und + gedrückt halten (E-340): docs/spezifikation/bibliothek.md „Zahlen eingeben“.
const numberIn = async (field: Locator) => Number((await field.inputValue()).replace(',', '.'));

test('Halten zählt weiter bis zum Loslassen und bis zur Grenze, kurz tippen ist ein Schritt (E-340)', async ({ page }) => {
  await page.goto('./#/profil');
  const row = page.getByRole('group', { name: 'Vorlauf' });
  const field = row.getByRole('textbox');
  const more = row.getByRole('button', { name: 'Vorlauf mehr' });
  const less = row.getByRole('button', { name: 'Vorlauf weniger' });
  await expect(field).toHaveValue('10');
  await press(page, more, 250);
  await expect(field).toHaveValue('15');

  await press(page, more, 850);
  const held = await numberIn(field);
  expect(held).toBeGreaterThanOrEqual(25);
  expect(held).toBeLessThan(60);
  // Losgelassen ist Schluss.
  await page.waitForTimeout(300);
  await expect(field).toHaveValue(String(held));

  await press(page, less, 2200);
  await expect(field).toHaveValue('0');
  await expect(less).toBeDisabled();
  // Nach der Grenze wirkt gleich der nächste Tipp.
  await press(page, more, 50);
  await expect(field).toHaveValue('5');
});

test('Rutscht der Finger von der Taste, hört es auf (E-340)', async ({ page }) => {
  await page.goto('./#/profil');
  const row = page.getByRole('group', { name: 'Vorlauf' });
  await press(page, row.getByRole('button', { name: 'Vorlauf mehr' }), 700, { slide: 60 });
  // 700 ms halten und 700 ms daneben: Ohne Ende wären es mindestens zehn Schritte, also 60.
  expect(await numberIn(row.getByRole('textbox'))).toBeLessThanOrEqual(35);
});

test('Editor: Halten rechnet mit der eben getippten Zahl und ist ein Schritt für Rückgängig (E-340)', async ({ page }) => {
  await page.goto('./#/bibliothek/workouts');
  await page.getByRole('button', { name: 'Neues Workout' }).click();
  const module = page.getByRole('button', { name: /^Hauptteil AMRAP/ });
  await module.click();
  const sheet = page.getByRole('dialog', { name: 'Modul' });
  const minutes = sheet.getByRole('textbox', { name: 'Dauer in Minuten' });
  const more = sheet.getByRole('button', { name: 'Dauer in Minuten mehr' });
  await expect(minutes).toHaveValue('12');
  await atRest(sheet);
  await press(page, more, 900);
  expect(await numberIn(minutes)).toBeGreaterThanOrEqual(13);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Rückgängig' }).click();
  await expect(module).toContainText('12:00');

  await module.click();
  await atRest(sheet);
  await minutes.fill('30');
  await press(page, more, 700);
  expect(await numberIn(minutes)).toBeGreaterThanOrEqual(31);
  expect(await numberIn(minutes)).toBeLessThan(40);
});

test('Wochenziele: Halten ist ein Schritt zurück (E-340)', async ({ page }) => {
  await page.goto('./#/kalender/2026-12-23/ziele');
  const entry = page.getByRole('region', { name: 'Eingabe' });
  const field = entry.getByRole('textbox', { name: 'Einheiten' });
  await press(page, entry.getByRole('button', { name: 'Einheiten mehr' }), 1000);
  expect(await numberIn(field)).toBeGreaterThan(2);
  await page.getByRole('button', { name: 'Schritt zurück' }).click();
  await expect(field).toHaveValue('0');
  await expect(page.getByRole('button', { name: 'Schritt zurück' })).toHaveCount(0);
});
