import { expect, test } from '@playwright/test';

test('Arbeitsgewichte im Steckbrief: 1RM, Startwerte, einzeln ändern (M2.3a)', async ({ page }) => {
  await page.goto('./#/bibliothek/uebung/front-squat');
  await expect(page.getByRole('heading', { name: 'Arbeitsgewichte' })).toBeVisible();

  await page.getByRole('button', { name: /^1RM/ }).click();
  const dialog = page.getByRole('dialog', { name: '1RM' });
  await dialog.getByRole('textbox').fill('abc');
  await dialog.getByRole('button', { name: 'Übernehmen' }).click();
  await expect(dialog.getByText('Bitte eine Zahl größer als 0 eingeben.')).toBeVisible();
  await dialog.getByRole('textbox').fill('100');
  await dialog.getByRole('button', { name: 'Übernehmen' }).click();

  // Einmaliger Vorschlag (E-073), danach nicht mehr.
  await expect(page.getByText('85 · 75 · 65 · 52,5 kg')).toBeVisible();
  await page.getByRole('button', { name: 'Übernehmen' }).click();
  await expect(page.getByRole('button', { name: 'Heavy 85 kg' })).toBeVisible();
  await expect(page.getByText('Startwerte aus dem 1RM')).toHaveCount(0);

  await page.getByRole('button', { name: 'Moderate 75 kg' }).click();
  const m = page.getByRole('dialog', { name: /Moderate/ });
  await m.getByRole('textbox').fill('77,5');
  await m.getByRole('button', { name: 'Tempo mehr' }).click();
  await m.getByRole('button', { name: 'Übernehmen' }).click();
  await expect(page.getByRole('button', { name: 'Moderate 77,5 kg' })).toContainText('3/10 s');

  // Ein neues 1RM ändert die Arbeitsgewichte nicht (E-077), und nichts zählt als „geändert“.
  await page.getByRole('button', { name: /^1RM/ }).click();
  await page.getByRole('dialog', { name: '1RM' }).getByRole('textbox').fill('110');
  await page.getByRole('dialog', { name: '1RM' }).getByRole('button', { name: 'Übernehmen' }).click();
  await expect(page.getByRole('button', { name: 'Heavy 85 kg' })).toBeVisible();
  await expect(page.getByText(/geändert/)).toHaveCount(0);
});

test('Übungen ohne Arbeitsgewichte zeigen keine Gewichtskarte (E-125)', async ({ page }) => {
  await page.goto('./#/bibliothek/uebung/push-up');
  await expect(page.getByRole('heading', { name: 'Push-up', level: 1 })).toBeVisible();
  // Statt Gewichtskarte: Zusatz und BW-Arbeitsgewichte (E-157), ohne 1RM.
  await expect(page.getByRole('heading', { name: 'Zusatz' })).toBeVisible();
  await expect(page.getByRole('button', { name: /^1RM/ })).toHaveCount(0);
});
