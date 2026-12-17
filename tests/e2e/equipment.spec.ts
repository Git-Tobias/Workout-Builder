import { expect, test } from '@playwright/test';

test('Profil: Körpergewicht, Ort mit Kettlebells, Runden im Steckbrief (M2.3b)', async ({ page }) => {
  await page.goto('./#/profil');
  await page.getByRole('button', { name: /Körpergewicht/ }).click();
  const bw = page.getByRole('dialog', { name: 'Körpergewicht' });
  await bw.getByRole('textbox').fill('80,5');
  await bw.getByRole('button', { name: 'Übernehmen' }).click();
  await expect(page.getByRole('button', { name: /Körpergewicht/ })).toContainText('80,5 kg');

  await page.getByRole('button', { name: /Orte und Ausstattung/ }).click();
  await expect(page.getByText('Noch kein Ort.')).toBeVisible();
  await page.getByRole('button', { name: 'Ort anlegen' }).click();
  await page.getByRole('dialog', { name: 'Ort anlegen' }).getByRole('textbox').fill('Home Gym');
  await page.getByRole('dialog', { name: 'Ort anlegen' }).getByRole('button', { name: 'Übernehmen' }).click();
  // Der erste Ort wird gleich aktiv.
  await expect(page.getByRole('heading', { name: 'Home Gym', level: 1 })).toBeVisible();
  await expect(page.getByText('aktiver Ort · 0 Geräte')).toBeVisible();

  await page.getByRole('button', { name: 'Gerät', exact: true }).click();
  await page.getByRole('dialog', { name: 'Gerät hinzufügen' }).getByRole('button', { name: 'Kettlebell' }).click();
  await expect(page.getByRole('heading', { name: 'Kettlebell', level: 1 })).toBeVisible();
  await page.getByRole('button', { name: 'Gewicht', exact: true }).click();
  const add = page.getByRole('dialog', { name: 'Gewichte hinzufügen' });
  await add.getByRole('textbox').fill('12 16 24');
  await add.getByRole('button', { name: 'Übernehmen' }).click();
  await page.getByRole('button', { name: '16 kg mehr' }).click();
  await expect(page.getByRole('group', { name: '16 kg' })).toContainText('2');
  await expect(page.getByText('Leichteste Last')).toBeVisible();

  // Zurück zum Ort: Zusammenfassung wie im Entwurf O-Ort.
  await page.getByRole('button', { name: 'Fertig' }).click();
  await expect(page.getByRole('button', { name: /Kettlebell/ })).toContainText('Fest · 12 · 16 ×2 · 24 kg');

  // Steckbrief: Gerät am Ort und Rundung des Arbeitsgewichts (abrunden: 22 → 16).
  await page.goto('./#/bibliothek/uebung/kb-swing');
  await expect(page.getByRole('heading', { name: /Am Ort/ })).toContainText('Home Gym');
  await page.getByRole('button', { name: /^Heavy/ }).click();
  await page.getByRole('dialog', { name: /Heavy/ }).getByRole('textbox').fill('22');
  await page.getByRole('dialog', { name: /Heavy/ }).getByRole('button', { name: 'Übernehmen' }).click();
  await expect(page.getByRole('button', { name: 'Heavy 22 kg' })).toContainText('am Ort 16 kg');

  // Fehlt das Gerät am Ort, sagt der Steckbrief es (Bernstein-Hinweis).
  await page.goto('./#/bibliothek/uebung/front-squat');
  await expect(page.getByText('Am aktiven Ort „Home Gym“ fehlt dieses Gerät.')).toBeVisible();
});

test('Ort löschen führt zurück zur Liste (P-13)', async ({ page }) => {
  await page.goto('./#/profil/orte');
  await page.getByRole('button', { name: 'Ort anlegen' }).click();
  await page.getByRole('dialog').getByRole('textbox').fill('Hotel');
  await page.getByRole('dialog').getByRole('button', { name: 'Übernehmen' }).click();
  await page.getByRole('button', { name: 'Ort löschen' }).click();
  await page.getByRole('dialog', { name: 'Ort löschen' }).getByRole('button', { name: 'Ort löschen' }).click();
  await expect(page.getByRole('heading', { name: 'Orte', level: 1 })).toBeVisible();
  await expect(page.getByText('Noch kein Ort.')).toBeVisible();
});
