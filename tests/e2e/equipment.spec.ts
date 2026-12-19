import { expect, test } from '@playwright/test';

test('Profil: Körpergewicht, Ort mit Kettlebells, Bedingung, Runden im Steckbrief (M2.3b, E-151)', async ({ page }) => {
  await page.goto('./#/profil');
  await page.getByRole('button', { name: /Körpergewicht/ }).click();
  const bw = page.getByRole('dialog', { name: 'Körpergewicht' });
  await bw.getByRole('textbox').fill('80,5');
  await bw.getByRole('button', { name: 'Übernehmen' }).click();
  await expect(page.getByRole('button', { name: /Körpergewicht/ })).toContainText('80,5 kg');

  await page.getByRole('button', { name: /^Orte/ }).click();
  await expect(page.getByText('Noch kein Ort.')).toBeVisible();
  await page.getByRole('button', { name: 'Ort anlegen' }).click();
  await page.getByRole('dialog', { name: 'Ort anlegen' }).getByRole('textbox').fill('Home Gym');
  await page.getByRole('dialog', { name: 'Ort anlegen' }).getByRole('button', { name: 'Übernehmen' }).click();
  // Der erste Ort wird gleich aktiv.
  await expect(page.getByRole('heading', { name: 'Home Gym', level: 1 })).toBeVisible();
  await expect(page.getByText('aktiver Ort · 0 Equipment')).toBeVisible();

  // Equipment aus dem Katalog auswählen (E-151).
  await page.getByRole('button', { name: 'Equipment auswählen' }).click();
  const pick = page.getByRole('dialog', { name: 'Equipment auswählen' });
  for (const name of ['Kettlebell', 'Rudergerät', 'Airbike']) await pick.getByRole('checkbox', { name }).click();
  await pick.getByRole('button', { name: 'Übernehmen' }).click();
  await expect(page.getByText('aktiver Ort · 3 Equipment')).toBeVisible();

  await page.getByRole('button', { name: /^Kettlebell/ }).click();
  await expect(page.getByRole('heading', { name: 'Kettlebell', level: 1 })).toBeVisible();
  await page.getByRole('button', { name: 'Gewicht', exact: true }).click();
  const add = page.getByRole('dialog', { name: 'Gewichte hinzufügen' });
  await add.getByRole('textbox').fill('12 16 24');
  await add.getByRole('button', { name: 'Übernehmen' }).click();
  await page.getByRole('button', { name: '16 kg mehr' }).click();
  await expect(page.getByRole('group', { name: '16 kg' })).toContainText('2');
  await expect(page.getByText('Leichteste Last')).toBeVisible();
  await page.getByRole('button', { name: 'Fertig' }).click();
  await expect(page.getByRole('button', { name: /^Kettlebell/ })).toContainText('12–24 kg · 4 Stück');

  // Bedingung „nur eins gleichzeitig“.
  await page.getByRole('button', { name: 'Bedingung anlegen' }).click();
  const rule = page.getByRole('dialog', { name: 'Bedingung anlegen' });
  await rule.getByRole('checkbox', { name: 'Airbike' }).click();
  await rule.getByRole('button', { name: 'Anlegen' }).click();
  await expect(rule.getByText('Mindestens 2 wählen.')).toBeVisible();
  await rule.getByRole('checkbox', { name: 'Rudergerät' }).click();
  await rule.getByRole('button', { name: 'Anlegen' }).click();
  await expect(page.getByRole('button', { name: /Nur eins gleichzeitig/ })).toContainText('Airbike · Rudergerät');

  // Im Katalog steht unten je Ort, was es dort gibt, mit Sprung zum Ort.
  await page.goto('./#/profil/equipment');
  await page.getByRole('button', { name: /^Kettlebell/ }).click();
  await expect(page.getByText('eingebaut · passt zu: Kettlebell')).toBeVisible();
  await page.getByRole('button', { name: /^Home Gym/ }).click();
  await expect(page.getByText('Home Gym · Fest')).toBeVisible();

  // Steckbrief: Equipment am Ort und Rundung des Arbeitsgewichts (abrunden: 22 → 16).
  await page.goto('./#/bibliothek/uebung/kb-swing');
  await expect(page.getByRole('heading', { name: /Am Ort/ })).toContainText('Home Gym');
  await page.getByRole('button', { name: /^Heavy/ }).click();
  await page.getByRole('dialog', { name: /Heavy/ }).getByRole('textbox').fill('22');
  await page.getByRole('dialog', { name: /Heavy/ }).getByRole('button', { name: 'Übernehmen' }).click();
  await expect(page.getByRole('button', { name: 'Heavy 22 kg' })).toContainText('am Ort 16 kg');

  // Fehlt das Equipment am Ort, sagt der Steckbrief es (Bernstein-Hinweis).
  await page.goto('./#/bibliothek/uebung/front-squat');
  await expect(page.getByText('Am aktiven Ort „Home Gym“ fehlt dieses Equipment.')).toBeVisible();

  // Neue Gewichtsart verwirft eingetragene Gewichte erst nach Rückfrage.
  await page.goto('./#/profil/equipment/eq-kettlebell');
  await page.getByRole('radio', { name: 'Bänder' }).click();
  await expect(page.getByRole('dialog', { name: 'Gewichtsart ändern' })).toContainText('Home Gym');
  await page.getByRole('dialog', { name: 'Gewichtsart ändern' }).getByRole('button', { name: 'Gewichtsart ändern' }).click();
  await page.getByRole('button', { name: /^Home Gym/ }).click();
  await expect(page.getByText('Home Gym · Bänder')).toBeVisible();
});

test('Eigenes Equipment anlegen und löschen (E-151, P-20)', async ({ page }) => {
  await page.goto('./#/profil/equipment');
  await page.getByRole('button', { name: 'Equipment anlegen' }).click();
  const sheet = page.getByRole('dialog', { name: 'Equipment anlegen' });
  await sheet.getByRole('radio', { name: 'Sandbag' }).click();
  await sheet.getByRole('textbox', { name: 'Name' }).fill('Schlitten');
  await sheet.getByRole('button', { name: 'Anlegen' }).click();
  await expect(page.getByRole('heading', { name: 'Schlitten', level: 1 })).toBeVisible();
  await expect(page.getByText('eigenes · passt zu: keiner')).toBeVisible();
  // Über einen Ort öffnen und dort löschen: danach die Liste, nicht die gelöschte Seite am Ort (P-13, B-040).
  await page.goto('./#/profil/orte');
  await page.getByRole('button', { name: 'Ort anlegen' }).click();
  await page.getByRole('dialog').getByRole('textbox').fill('Hotel');
  await page.getByRole('dialog').getByRole('button', { name: 'Übernehmen' }).click();
  await page.getByRole('button', { name: 'Equipment auswählen' }).click();
  await page.getByRole('dialog').getByRole('checkbox', { name: 'Schlitten' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Übernehmen' }).click();
  await page.getByRole('button', { name: /^Schlitten/ }).click();
  await page.getByRole('button', { name: /Einstellungen für alle Orte/ }).click();
  await page.getByRole('button', { name: 'Equipment löschen' }).click();
  await page.getByRole('dialog', { name: 'Equipment löschen' }).getByRole('button', { name: 'Equipment löschen' }).click();
  await expect(page.getByRole('heading', { name: 'Equipment', level: 1 })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Schlitten/ })).toHaveCount(0);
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

test('Ort-Chip zeigt nur, was am Ort machbar ist (E-151)', async ({ page }) => {
  await page.goto('./#/profil/orte');
  await page.getByRole('button', { name: 'Ort anlegen' }).click();
  await page.getByRole('dialog').getByRole('textbox').fill('Home Gym');
  await page.getByRole('dialog').getByRole('button', { name: 'Übernehmen' }).click();
  await page.getByRole('button', { name: 'Equipment auswählen' }).click();
  await page.getByRole('dialog').getByRole('checkbox', { name: 'Kettlebell' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Übernehmen' }).click();

  // Ohne eigene Wahl gilt der aktive Ort; Fran braucht Langhantel und Klimmzugstange.
  await page.goto('./#/bibliothek/workouts');
  const chip = page.getByRole('button', { name: /^Home Gym/ });
  await expect(chip).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('searchbox').fill('fran');
  await expect(page.getByText('Fran', { exact: true })).toHaveCount(0);
  await chip.click();
  await page
    .getByRole('dialog', { name: 'Machbar an welchem Ort?' })
    .getByRole('radio', { name: /Alle Orte/ })
    .click();
  await expect(page.getByText('Fran', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Ort/ })).toHaveAttribute('aria-pressed', 'false');

  // Bei den Übungen dieselbe Wahl; Neuladen behält sie.
  await page.getByRole('button', { name: /^Ort/ }).click();
  await page
    .getByRole('dialog')
    .getByRole('radio', { name: /Home Gym/ })
    .click();
  // Das Blatt schließt erst, wenn die Wahl gespeichert ist.
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.goto('./#/bibliothek/uebungen');
  await page.reload();
  await expect(page.getByRole('button', { name: /^Home Gym/ })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('searchbox').fill('box jump');
  await expect(page.getByText('Keine Übung passt', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Filter zurücksetzen' }).click();
  await expect(page.getByRole('button', { name: /^Ort/ })).toHaveAttribute('aria-pressed', 'false');
});

test('Equipment-Seite: Scheitert das Speichern im Blatt, steht der Fehler im Blatt (P-19, B-044)', async ({ page }) => {
  await page.goto('./#/profil/equipment');
  await page.getByRole('button', { name: /^Kettlebell/ }).click();
  await expect(page.getByRole('heading', { name: 'Kettlebell', level: 1 })).toBeVisible();
  // Jedes weitere Schreiben in die Datenbank scheitert.
  await page.evaluate(() => {
    IDBObjectStore.prototype.put = () => {
      throw new Error('kaputt');
    };
  });
  await page.getByRole('button', { name: /^Symbol/ }).click();
  const icon = page.getByRole('dialog', { name: 'Symbol' });
  await icon.getByRole('radio').nth(2).click();
  await expect(icon.getByRole('alert')).toContainText('kaputt');
});

test('Equipment erfüllt mehrere Arten: anlegen und eingebautes erweitern (E-152)', async ({ page }) => {
  await page.goto('./#/profil/equipment');
  await page.getByRole('button', { name: 'Equipment anlegen' }).click();
  const sheet = page.getByRole('dialog', { name: 'Equipment anlegen' });
  await sheet.getByRole('textbox', { name: 'Name' }).fill('Rig');
  await sheet.getByRole('button', { name: 'Klimmzugstange' }).click();
  await sheet.getByRole('button', { name: 'Ringe' }).click();
  await expect(sheet.getByRole('button', { name: 'Ringe' })).toHaveAttribute('aria-pressed', 'true');
  await sheet.getByRole('button', { name: 'Anlegen' }).click();
  await expect(page.getByText('eigenes · passt zu: Klimmzugstange · Ringe')).toBeVisible();

  // Eingebautes: eigene Art bleibt gewählt, weitere kommen dazu.
  await page.goto('./#/profil/equipment');
  await page.getByRole('button', { name: /^Medizinball/ }).click();
  await page.getByRole('button', { name: /^Passt zu Übungen mit/ }).click();
  const fits = page.getByRole('dialog', { name: 'Passt zu Übungen mit' });
  await expect(fits.getByRole('button', { name: 'Medizinball' })).toBeDisabled();
  await fits.getByRole('button', { name: 'Wall Ball' }).click();
  await expect(fits.getByRole('button', { name: 'Wall Ball' })).toHaveAttribute('aria-pressed', 'true');
  await fits.getByRole('button', { name: 'Fertig' }).click();
  await expect(page.getByText('eingebaut · passt zu: Medizinball · Wall Ball')).toBeVisible();
});
