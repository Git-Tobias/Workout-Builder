import { expect, putRows, test } from './test';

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

test('Workout-Bibliothek: Klassiker, Sammlung, Suche über Übungen (E-141)', async ({ page }) => {
  await page.goto('./#/bibliothek/workouts');
  await expect(page.getByRole('list', { name: 'Heroes' })).toContainText('Murph');
  await page.getByRole('button', { name: 'Filter', exact: true }).click();
  const sheet = page.getByRole('dialog', { name: 'Filter' });
  await sheet.getByRole('group', { name: 'Sammlung' }).getByRole('button', { name: 'Heroes' }).click();
  await sheet.getByRole('button', { name: '4 Workouts zeigen' }).click();
  await expect(page.getByText(/^4 von \d+ Workouts$/)).toBeVisible();
  await page.getByRole('button', { name: 'Heroes entfernen' }).click();

  await page.getByRole('searchbox', { name: 'Workout suchen' }).fill('thruster pullup');
  const hits = page.getByRole('list', { name: 'Workout suchen' });
  await expect(hits).toContainText('Fran');
  await expect(hits).not.toContainText('Cindy');
  await page.getByText('Fran', { exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Fran', level: 1 })).toBeVisible();
  await expect(page.getByText(/gemacht/)).toHaveCount(0);
});

test('Blatt „Filter“: No Equipment, Kategorie, Sackgassen gesperrt, einzeln entfernen und zurücksetzen (E-244)', async ({ page }) => {
  await page.goto('./#/bibliothek/uebungen');
  const open = page.getByRole('button', { name: /^Filter( · \d+)?$/ });
  const sheet = page.getByRole('dialog', { name: 'Filter' });
  await open.click();
  await sheet.getByRole('button', { name: 'No Equipment' }).click();
  await sheet.getByRole('button', { name: /^\d+ Übungen zeigen$/ }).click();
  const list = page.getByRole('list', { name: 'Übungen' });
  await expect(list).toContainText('Air Squat');
  await expect(list).toContainText('Shuttle Run');
  await expect(list).not.toContainText('Pull-up');
  await expect(list).not.toContainText('Bar Facing Burpee');

  await page.goto('./#/bibliothek/workouts');
  await open.click();
  await sheet.getByRole('group', { name: 'Kategorie' }).getByRole('button', { name: 'Hybrid' }).click();
  await sheet.getByRole('button', { name: 'bis 20 min' }).click();
  await expect(sheet.getByText('Hybrid: ', { exact: false })).toBeVisible();
  // Was mit der Wahl nichts mehr findet, ist gesperrt; Gewähltes bleibt abwählbar.
  await expect(sheet.getByRole('button', { name: 'No Equipment' })).toBeDisabled();
  await sheet.getByRole('button', { name: /^\d+ Workouts? zeigen$/ }).click();
  const hits = page.getByRole('list', { name: 'Workout suchen' });
  await expect(hits).toContainText('Helen');
  await expect(hits).not.toContainText('Cindy');
  await expect(hits).not.toContainText('Murph');
  await page.getByRole('button', { name: 'bis 20 min entfernen' }).click();
  await expect(hits).toContainText('Murph');
  await page.getByRole('button', { name: 'Filter zurücksetzen' }).click();
  await expect(open).toHaveText('Filter');
  await expect(page.getByRole('list', { name: 'The Girls' })).toContainText('Cindy');
});

test('Sortieren: lange nicht gemacht und beste zuerst, mit Filtern verbindbar, einzeln entfernen (FA-97, E-258)', async ({ page }) => {
  await page.goto('./#/start');
  const open = page.getByRole('button', { name: /^Filter( · \d+)?$/ });
  const sheet = page.getByRole('dialog', { name: 'Filter' });
  const sort = sheet.getByRole('group', { name: 'Sortieren' });
  // Ohne Verlauf gibt es nichts zu sortieren.
  await open.click();
  await expect(sort.getByRole('button', { name: 'Beste zuerst' })).toBeDisabled();
  await page.keyboard.press('Escape');

  const workout = (id: string, name: string) => ({ id, name, modules: [], v: 1 });
  const done = (name: string, date: string, stars?: number) => ({
    id: `e-${name}`,
    workoutId: `std-${name.toLowerCase()}`,
    date,
    endedAt: Date.parse(date),
    grossMs: 600_000,
    results: [],
    workout: workout(`std-${name.toLowerCase()}`, name),
    ...(stars ? { review: { stars, rpe: {}, extraReps: {} } } : {}),
    v: 1,
  });
  await putRows(page, 'history', [done('Fran', '2026-06-01', 3), done('Cindy', '2026-07-01', 5), done('Helen', '2026-05-01')]);
  await page.reload();
  const names = page.getByRole('list', { name: 'Workout suchen' }).locator('.name');
  await open.click();
  await sort.getByRole('button', { name: 'Lange nicht gemacht' }).click();
  await sheet.getByRole('button', { name: /^\d+ Workouts zeigen$/ }).click();
  expect((await names.allTextContents()).slice(0, 3)).toEqual(['Helen', 'Fran', 'Cindy']);
  await open.click();
  await sort.getByRole('button', { name: 'Beste zuerst' }).click();
  await sheet.getByRole('button', { name: 'bis 15 min' }).click();
  await sheet.getByRole('button', { name: /^\d+ Workouts zeigen$/ }).click();
  expect((await names.allTextContents()).slice(0, 2)).toEqual(['Fran', 'Helen']);
  await page.getByRole('button', { name: 'Beste zuerst entfernen' }).click();
  await page.getByRole('button', { name: 'bis 15 min entfernen' }).click();
  await expect(page.getByRole('list', { name: 'The Girls' })).toBeVisible();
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
