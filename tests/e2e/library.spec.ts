import { expect, test } from '@playwright/test';

test('navigiert über die Leiste und filtert die Übungen (M2.1)', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'Heute', level: 1 })).toBeVisible();
  const nav = page.getByRole('navigation', { name: 'Hauptnavigation' });
  await nav.getByRole('button', { name: 'Bibliothek' }).click();
  await expect(page).toHaveURL(/#\/bibliothek\/uebungen$/);

  const list = page.getByRole('list', { name: 'Übungen' });
  // Start mit „Meine Übungen“ (E-058).
  await expect(list).toContainText('KB Swing');
  await expect(list).not.toContainText('Thruster');
  await page.getByRole('button', { name: 'Meine Übungen' }).click();
  await expect(list).toContainText('Thruster');

  await page.getByRole('searchbox', { name: 'Übung suchen' }).fill('pullup');
  // Ohne Bindestrich gefunden, Treffer am Namensanfang zuerst.
  await expect(list.getByRole('listitem')).toHaveCount(2);
  await expect(list.getByRole('listitem').first()).toContainText('Pull-up');
  await expect(list).toContainText('Chest to Bar Pull-up');
  await page.getByRole('searchbox', { name: 'Übung suchen' }).fill('');

  await page.getByRole('group', { name: 'Muster' }).getByRole('button', { name: 'Carry' }).click();
  await expect(list).toContainText('Farmer Carry');
  await expect(list).not.toContainText('Pull-up');

  // Zurück-Taste führt zur vorigen Seite (eine Adresse je Seite).
  await page.getByRole('button', { name: /Workouts · / }).click();
  await expect(page.getByRole('button', { name: 'KB Hinge & Push starten' })).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/#\/bibliothek\/uebungen$/);
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Heute', level: 1 })).toBeVisible();
});

test('behält eigene Daten nach dem Neuladen (Datenbank)', async ({ page }) => {
  await page.goto('./#/bibliothek/uebungen');
  await expect(page.getByRole('list', { name: 'Übungen' })).toContainText('KB Swing');
  await page.reload();
  await expect(page.getByRole('button', { name: /Übungen · \d+/ })).toBeVisible();
  await expect(page.getByRole('list', { name: 'Übungen' })).toContainText('KB Swing');
});
