import { expect, test } from './test';

test('navigiert über die Leiste und filtert die Übungen (M2.1)', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'Heute', level: 1 })).toBeVisible();
  const nav = page.getByRole('navigation', { name: 'Hauptnavigation' });
  await nav.getByRole('button', { name: 'Bibliothek' }).click();
  await expect(page).toHaveURL(/#\/bibliothek\/uebungen$/);

  const list = page.getByRole('list', { name: 'Übungen' });
  // Die Liste zeigt gleich die ganze Bibliothek (E-171).
  await expect(list).toContainText('KB Swing');
  await expect(list).toContainText('Thruster');

  await page.getByRole('searchbox', { name: 'Übung suchen' }).fill('pullup');
  // Ohne Bindestrich gefunden, Treffer am Namensanfang zuerst.
  await expect(list.getByRole('listitem')).toHaveCount(2);
  await expect(list.getByRole('listitem').first()).toContainText('Pull-up');
  await expect(list).toContainText('Chest to Bar Pull-up');
  await page.getByRole('searchbox', { name: 'Übung suchen' }).fill('');

  await page.getByRole('group', { name: 'Bewegungsmuster' }).getByRole('button', { name: 'Carry' }).click();
  await expect(list).toContainText('Farmer Carry');
  await expect(list).not.toContainText('Pull-up');

  // Zurück-Taste führt zur vorigen Seite (eine Adresse je Seite).
  await page.getByRole('radio', { name: /Workouts · / }).click();
  await expect(page.getByText('KB Hinge & Push', { exact: true })).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/#\/bibliothek\/uebungen$/);
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Heute', level: 1 })).toBeVisible();
});

test('behält eigene Daten nach dem Neuladen (Datenbank)', async ({ page }) => {
  await page.goto('./#/bibliothek/uebungen');
  await expect(page.getByRole('list', { name: 'Übungen' })).toContainText('KB Swing');
  await page.reload();
  await expect(page.getByRole('radio', { name: /Übungen · \d+/ })).toBeVisible();
  await expect(page.getByRole('list', { name: 'Übungen' })).toContainText('KB Swing');
});

test('Workout-Bibliothek: Klassiker, Herkunft, Suche über Übungen (E-141)', async ({ page }) => {
  await page.goto('./#/bibliothek/workouts');
  await expect(page.getByRole('list', { name: 'Heroes' })).toContainText('Murph');
  const sources = page.getByRole('group', { name: 'Herkunft' });
  await sources.getByRole('button', { name: 'Heroes' }).click();
  await expect(page.getByText(/^4 von \d+ Workouts$/)).toBeVisible();
  await sources.getByRole('button', { name: 'Heroes' }).click();

  await page.getByRole('searchbox', { name: 'Workout suchen' }).fill('thruster pullup');
  const hits = page.getByRole('list', { name: 'Workout suchen' });
  await expect(hits).toContainText('Fran');
  await expect(hits).not.toContainText('Cindy');
  await page.getByText('Fran', { exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Fran', level: 1 })).toBeVisible();
  await expect(page.getByText(/gemacht/)).toHaveCount(0);
});

test('Start: „+“ legt ein Workout an und öffnet den Editor, der Entwurf steht danach auf Start (E-193)', async ({ page }) => {
  await page.goto('./#/start');
  await page.getByRole('button', { name: 'Neues Workout' }).click();
  await expect(page).toHaveURL(/#\/bibliothek\/workout\//);
  await page.getByRole('textbox', { name: 'Name des Workouts' }).fill('Von Start');
  await page.getByRole('button', { name: 'Zurück' }).click();
  await expect(page).toHaveURL(/#\/start$/);
  const own = page.getByRole('list', { name: 'Eigene' });
  await expect(own.getByText('Entwurf', { exact: true })).toBeVisible();
  await own.getByText('Von Start', { exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'Name des Workouts' })).toHaveValue('Von Start');
});
