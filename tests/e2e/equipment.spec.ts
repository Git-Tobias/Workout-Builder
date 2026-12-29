import { expect, type Page, test } from './test';

/** Neuer Ort über Profil › Orte und Equipment; danach steht man auf der Seite des Ortes. */
async function createPlace(page: Page, name: string) {
  await page.goto('./#/profil/orte');
  await page.getByRole('button', { name: 'Ort anlegen' }).click();
  await page.getByRole('dialog', { name: 'Ort anlegen' }).getByRole('textbox').fill(name);
  await page.getByRole('dialog', { name: 'Ort anlegen' }).getByRole('button', { name: 'Übernehmen' }).click();
  await expect(page.getByRole('heading', { name, level: 1 })).toBeVisible();
}

/** Standard-Equipment am Ort an- oder abhaken und zurück zum Ort. */
async function selectGear(page: Page, names: string[]) {
  await page.getByRole('button', { name: 'Equipment auswählen' }).click();
  for (const name of names) await page.getByRole('checkbox', { name, exact: true }).click();
  await page.getByRole('button', { name: 'Fertig' }).click();
}

test('Orte und Equipment: Ort, Gewichte, Scheiben-Satz, Bedingung (E-154)', async ({ page }) => {
  await page.goto('./#/profil');
  await page.getByRole('button', { name: /Körpergewicht/ }).click();
  const bw = page.getByRole('dialog', { name: 'Körpergewicht' });
  await bw.getByRole('textbox').fill('80,5');
  await bw.getByRole('button', { name: 'Übernehmen' }).click();
  await expect(page.getByRole('button', { name: /Körpergewicht/ })).toContainText('80,5 kg');
  // Keine eigene Equipment-Seite mehr: alles hängt am Ort.
  await expect(page.getByRole('button', { name: /^Equipment/ })).toHaveCount(0);
  await page.getByRole('button', { name: /^Orte und Equipment/ }).click();
  await expect(page.getByText('Noch kein Ort.')).toBeVisible();

  await createPlace(page, 'Home Gym');
  await expect(page.getByText('Noch kein Equipment.')).toBeVisible();
  // Auswahl in Gruppen, Zusatz zuletzt (E-166).
  await page.getByRole('button', { name: 'Equipment auswählen' }).click();
  await expect(page.getByRole('heading', { level: 2 })).toHaveText([
    'Freie Gewichte',
    'Bank, Box, Rack',
    'Körpergewicht',
    'Ausdauer',
    'Zusatz',
  ]);
  await page.goBack();
  await selectGear(page, ['Kettlebell', 'Rower', 'Airbike', 'Barbell']);
  await expect(page.getByRole('heading', { name: 'Mit Gewichten · 2' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Ohne Gewichte · 2' })).toBeVisible();

  await page.getByRole('button', { name: /^Kettlebell/ }).click();
  await expect(page.getByRole('heading', { name: 'Kettlebell', level: 1 })).toBeVisible();
  await page.getByRole('button', { name: 'Gewicht', exact: true }).click();
  const add = page.getByRole('dialog', { name: 'Gewichte hinzufügen' });
  // Einzeln: eintippen, hinzufügen, nächstes (E-155).
  for (const w of ['12', '16', '20', '24']) {
    await add.getByRole('textbox', { name: 'Gewicht in kg' }).fill(w);
    await add.getByRole('button', { name: 'Hinzufügen' }).click();
    await expect(add.getByText(`Hinzugefügt: ${w} kg`)).toBeVisible();
  }
  await add.getByRole('button', { name: 'Fertig' }).click();
  await page.getByRole('button', { name: '20 kg entfernen' }).click();
  await expect(page.getByRole('group', { name: '20 kg' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: '16 kg weniger' })).toBeDisabled();
  await page.getByRole('button', { name: '16 kg mehr' }).click();
  await expect(page.getByRole('textbox', { name: 'Anzahl 16 kg' })).toHaveValue('2');
  // Einstellungen gelten nur hier; Standard-Equipment hat keinen eigenen Namen oder Symbol.
  await expect(page.getByRole('heading', { name: 'Einstellungen · nur Home Gym' })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Symbol/ })).toHaveCount(0);
  // Eine Wahl „Gewichte“ statt Schalter und Gewichtsart; Mögliche Last mit Rundung in einer Karte (E-166).
  await expect(page.getByRole('button', { name: /^Gewichte/ })).toContainText('Einzeln');
  await expect(page.getByRole('switch')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Mögliche Last' })).toBeVisible();
  await page.getByRole('button', { name: /^Gewichte/ }).click();
  await expect(page.getByRole('dialog', { name: 'Gewichte' }).getByRole('radio')).toHaveText([
    /^\s*Keine$/,
    /^\s*Einzeln/,
    /^\s*Scheiben je Seite/,
    /^\s*Scheiben an einer Stelle/,
    /^\s*Bänder/,
  ]);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Fertig' }).click();
  await expect(page.getByRole('button', { name: /^Kettlebell/ })).toContainText('12–24 kg · 4 Stück');

  // Scheiben-Satz „50 mm“: die Barbell nimmt ihn automatisch.
  await expect(page.getByRole('button', { name: /^Barbell/ })).toContainText('20 kg + keine Scheiben');
  await page.getByRole('button', { name: 'Scheiben-Satz anlegen' }).click();
  const set = page.getByRole('dialog', { name: 'Scheiben-Satz anlegen' });
  await expect(set.getByRole('button', { name: '50 mm' })).toHaveAttribute('aria-pressed', 'true');
  await set.getByRole('button', { name: 'Anlegen' }).click();
  await expect(page.getByRole('heading', { name: '50 mm', level: 1 })).toBeVisible();
  await page.getByRole('button', { name: 'Gewicht', exact: true }).click();
  // Von–bis mit Schritt statt „/“, das die Zifferntastatur nicht hat.
  const plates = page.getByRole('dialog', { name: 'Gewichte hinzufügen' });
  await plates.getByRole('radio', { name: 'Von–bis' }).click();
  await plates.getByRole('textbox', { name: 'Von kg' }).fill('5');
  await plates.getByRole('textbox', { name: 'Bis kg' }).fill('10');
  await plates.getByRole('textbox', { name: 'Schritt kg' }).fill('5');
  await expect(plates).toContainText('5 · 10 kg (2 Gewichte)');
  await plates.getByRole('button', { name: 'Hinzufügen' }).click();
  await page.getByRole('button', { name: 'Fertig' }).click();
  await expect(page.getByRole('button', { name: /^Barbell/ })).toContainText('20 kg + 50 mm');
  await page.getByRole('button', { name: /^Barbell/ }).click();
  await expect(page.getByRole('radio', { name: '50 mm' })).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByText('Leichteste Last')).toBeVisible();
  await page.getByRole('button', { name: 'Fertig' }).click();

  // Bedingung „nur eins gleichzeitig“.
  await page.getByRole('button', { name: 'Bedingung anlegen' }).click();
  const rule = page.getByRole('dialog', { name: 'Bedingung anlegen' });
  await rule.getByRole('checkbox', { name: 'Airbike' }).click();
  await rule.getByRole('button', { name: 'Anlegen' }).click();
  await expect(rule.getByText('Mindestens 2 wählen.')).toBeVisible();
  await rule.getByRole('checkbox', { name: 'Rower' }).click();
  await rule.getByRole('button', { name: 'Anlegen' }).click();
  await expect(page.getByRole('button', { name: /Nur eins gleichzeitig/ })).toContainText('Airbike · Rower');

  // Steckbrief „Equipment am Ort“: nur Anzeige, die Automatik entscheidet (E-168).
  await page.goto('./#/bibliothek/uebung/kb-swing');
  const card = page.locator('section', { has: page.getByRole('heading', { name: 'Equipment am Ort' }) });
  await expect(card.getByRole('listitem')).toHaveText([/Home Gym\s*Kettlebell · 12–24 kg · 4 Stück/]);
  await expect(card.getByRole('img', { name: 'vorhanden' })).toBeVisible();
  await expect(card.getByRole('img', { name: 'vorhanden' })).toBeVisible();
  await expect(card.getByRole('button')).toHaveCount(0);
  // 16 kg gibt es zweimal: Double geht.
  await page.goto('./#/bibliothek/uebung/double-kb-swing');
  await expect(card.getByRole('listitem')).toHaveText([/Home Gym\s*Kettlebell/]);
  await page.goto('./#/bibliothek/uebung/box-jump');
  await expect(card.getByRole('listitem')).toHaveText([/Home Gym\s*fehlt: Plyo Box/]);
  await expect(card.getByRole('img', { name: 'fehlt', exact: true })).toBeVisible();
  await expect(card.getByRole('img', { name: 'fehlt' })).toBeVisible();
});

test('Equipment am Ort nennt auch weiteres Equipment mit „+“ (E-307)', async ({ page }) => {
  await createPlace(page, 'Home Gym');
  await selectGear(page, ['Barbell', 'Bench']);
  await page.goto('./#/bibliothek/uebung/bench-press');
  const card = page.locator('section', { has: page.getByRole('heading', { name: 'Equipment am Ort' }) });
  await expect(card.getByRole('listitem')).toHaveText([/Home Gym\s*Barbell \+ Bench · /]);
});

test('Ort je Workout: Editor speichert den Ort, Briefing wechselt nur für diesen Start (E-154)', async ({ page }) => {
  await createPlace(page, 'Home Gym');
  await selectGear(page, ['Kettlebell']);
  // Fran braucht Barbell und Pull-up Bar; der Hinweis sperrt nichts.
  await page.goto('./#/start/std-fran');
  const chip = page.getByRole('button', { name: 'kein Ort' });
  await chip.click();
  const sheet = page.getByRole('dialog', { name: 'Ort für diesen Start' });
  await expect(sheet.getByRole('radio', { name: /Kein Ort/ })).toHaveAttribute('aria-checked', 'true');
  await sheet.getByRole('radio', { name: /Home Gym/ }).click();
  await expect(page.getByText('Am Ort fehlt: Barbell · Pull-up Bar')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'kein Ort' })).toBeVisible();

  // Im Editor: Ort wählen, gespeichert im Workout; das Briefing nimmt ihn als Standard.
  await page.goto('./#/bibliothek/workouts');
  await page.getByRole('button', { name: 'Neues Workout' }).click();
  await page.getByRole('textbox', { name: 'Name des Workouts' }).fill('Hotel-Workout');
  await page.getByRole('button', { name: 'kein Ort' }).click();
  await page
    .getByRole('dialog', { name: 'Ort für dieses Workout' })
    .getByRole('radio', { name: /Home Gym/ })
    .click();
  await expect(page.getByRole('button', { name: 'Home Gym', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Speichern' }).click();
  await page.getByText('Hotel-Workout', { exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Hotel-Workout', level: 1 })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Home Gym', exact: true })).toBeVisible();
});

test('Ort löschen führt zurück zur Liste (P-13)', async ({ page }) => {
  await createPlace(page, 'Hotel');
  await page.getByRole('button', { name: 'Ort löschen' }).click();
  await page.getByRole('dialog', { name: 'Ort löschen' }).getByRole('button', { name: 'Ort löschen' }).click();
  await expect(page.getByRole('heading', { name: 'Orte und Equipment', level: 1 })).toBeVisible();
  await expect(page.getByText('Noch kein Ort.')).toBeVisible();
});

test('Ort im Blatt „Filter“: Machbares oben, Rest ausgegraut mit Grund (E-151, E-154, E-166, E-244)', async ({ page }) => {
  await createPlace(page, 'Home Gym');
  await selectGear(page, ['Kettlebell']);

  await page.goto('./#/bibliothek/workouts');
  await page.getByRole('searchbox').fill('fran');
  await expect(page.getByText('Fran', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Filter', exact: true }).click();
  const place = page.getByRole('dialog', { name: 'Filter' }).getByRole('group', { name: 'Ort' }).getByRole('button', { name: 'Home Gym' });
  await place.click();
  await expect(place).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: '0 Workouts zeigen' }).click();
  // Nicht machbar: ausgegraut darunter, mit Grund (E-166).
  const blocked = page.getByRole('list', { name: 'Hier nicht machbar · 1' });
  await expect(blocked.getByText('Fran', { exact: true })).toBeVisible();
  await expect(blocked.getByText('Am Ort fehlt: Barbell · Pull-up Bar')).toBeVisible();

  // Bei den Übungen dieselbe Wahl; Neuladen behält sie.
  await page.goto('./#/bibliothek/uebungen');
  await page.reload();
  await expect(page.getByRole('button', { name: 'Home Gym entfernen' })).toBeVisible();
  await page.getByRole('searchbox').fill('box jump');
  await expect(page.getByText('Keine Übung passt', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Filter zurücksetzen' }).click();
  await expect(page.getByRole('button', { name: 'Filter', exact: true })).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByRole('button', { name: 'Home Gym entfernen' })).toHaveCount(0);
});

test('Blatt „Filter“: gleichnamige Orte und ein Ort namens „Hybrid“ bleiben getrennt (E-244)', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  for (const name of ['Hybrid', 'Hybrid']) await createPlace(page, name);
  await page.goto('./#/bibliothek/workouts');
  await page.getByRole('button', { name: 'Filter', exact: true }).click();
  const sheet = page.getByRole('dialog', { name: 'Filter' });
  const places = sheet.getByRole('group', { name: 'Ort' }).getByRole('button', { name: 'Hybrid' });
  await expect(places).toHaveCount(2);
  await sheet.getByRole('group', { name: 'Kategorie' }).getByRole('button', { name: 'Hybrid' }).click();
  await places.last().click();
  await expect(places.last()).toHaveAttribute('aria-pressed', 'true');
  await expect(places.first()).toHaveAttribute('aria-pressed', 'false');
  await sheet.getByRole('button', { name: /zeigen$/ }).click();
  await expect(page.getByRole('button', { name: 'Hybrid entfernen' })).toHaveCount(2);
  await page.getByRole('button', { name: 'Hybrid entfernen' }).first().click();
  await expect(page.getByRole('button', { name: 'Filter · 1' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Hybrid entfernen' })).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('Eigenes Equipment am Ort: mehrere Arten, Fehler im Blatt, entfernen (E-152, B-044, P-13)', async ({ page }) => {
  await createPlace(page, 'Home Gym');
  await page.getByRole('button', { name: 'Equipment auswählen' }).click();
  await page.getByRole('button', { name: 'Eigenes Equipment anlegen' }).click();
  const sheet = page.getByRole('dialog', { name: 'Eigenes Equipment anlegen' });
  await sheet.getByRole('textbox', { name: 'Name' }).fill('Rig');
  await sheet.getByRole('button', { name: 'Pull-up Bar' }).click();
  await sheet.getByRole('button', { name: 'Rings' }).click();
  await expect(sheet.getByRole('button', { name: 'Rings' })).toHaveAttribute('aria-pressed', 'true');
  // Als Zusatz (E-161) gleich beim Anlegen.
  await sheet.getByRole('group', { name: 'Als Zusatz' }).getByRole('button', { name: 'Resistance Band' }).click();
  await sheet.getByRole('button', { name: 'Anlegen' }).click();
  await expect(page.getByRole('heading', { name: 'Rig', level: 1 })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Nutzbar als/ })).toContainText('Pull-up Bar · Rings');
  await expect(page.getByRole('button', { name: /^Als Zusatz/ })).toContainText('Resistance Band');

  // Scheitert das Speichern im Blatt, steht der Fehler im Blatt.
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

test('Standard-Equipment: eigene Art bleibt, Zusatz-Equipment ohne „Nutzbar als“, entfernen führt zum Ort (E-152, E-154)', async ({
  page,
}) => {
  await createPlace(page, 'Home Gym');
  await selectGear(page, ['Medicine Ball', 'Weight Vest']);
  await page.getByRole('button', { name: /^Medicine Ball/ }).click();
  await page.getByRole('button', { name: /^Nutzbar als/ }).click();
  const fits = page.getByRole('dialog', { name: 'Nutzbar als' });
  await expect(fits.getByRole('button', { name: 'Medicine Ball' })).toBeDisabled();
  await fits.getByRole('button', { name: 'Wall Ball' }).click();
  await fits.getByRole('button', { name: 'Fertig' }).click();
  await expect(page.getByRole('button', { name: /^Nutzbar als/ })).toContainText('Medicine Ball · Wall Ball');
  // Als Zusatz: eigenes Blatt, je Art eine Zeile mit Beispiel (E-164).
  await expect(page.getByRole('button', { name: /^Als Zusatz/ })).toContainText('nein');
  await page.getByRole('button', { name: /^Als Zusatz/ }).click();
  const extra = page.getByRole('dialog', { name: 'Als Zusatz' });
  await expect(extra.getByRole('button', { name: /^Carry/ })).toContainText('In der Hand oder auf der Schulter');
  // Die Marke bleibt klein und rund, sie ist kein Textfeld (B-222).
  const mark = extra.getByRole('button', { name: /^Carry/ }).locator('span[aria-hidden="true"]');
  expect(await mark.evaluate((el: HTMLElement) => [el.offsetWidth, el.offsetHeight])).toEqual([24, 24]);
  await extra.getByRole('button', { name: /^Backpack/ }).click();
  await expect(extra.getByRole('button', { name: /^Backpack/ })).toHaveAttribute('aria-pressed', 'true');
  await extra.getByRole('button', { name: 'Fertig' }).click();
  await expect(page.getByRole('button', { name: /^Als Zusatz/ })).toContainText('Backpack');
  await page.getByRole('button', { name: 'Fertig' }).click();
  await page.getByRole('button', { name: /^Weight Vest/ }).click();
  await expect(page.getByRole('button', { name: /^Nutzbar als/ })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^Als Zusatz/ })).toHaveCount(0);
  await page.getByRole('button', { name: 'Vom Ort entfernen' }).click();
  await page.getByRole('dialog', { name: 'Vom Ort entfernen' }).getByRole('button', { name: 'Vom Ort entfernen' }).click();
  await expect(page.getByRole('heading', { name: 'Home Gym', level: 1 })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Weight Vest/ })).toHaveCount(0);
});

test('Beispiel-Workout im Briefing: Lasten runden auf den Ort (B-047)', async ({ page }) => {
  await createPlace(page, 'Home Gym');
  await selectGear(page, ['Kettlebell']);
  await page.getByRole('button', { name: /^Kettlebell/ }).click();
  await page.getByRole('button', { name: 'Gewicht', exact: true }).click();
  await page.getByRole('dialog', { name: 'Gewichte hinzufügen' }).getByRole('textbox', { name: 'Gewicht in kg' }).fill('16');
  await page.getByRole('dialog', { name: 'Gewichte hinzufügen' }).getByRole('button', { name: 'Hinzufügen' }).click();
  await page.getByRole('dialog', { name: 'Gewichte hinzufügen' }).getByRole('button', { name: 'Fertig' }).click();
  await page.goto('./#/start/sample-kb-hinge-push');
  await expect(page.getByText('KB Swing · 20 kg')).toBeVisible();
  await page.getByRole('button', { name: 'kein Ort' }).click();
  await page
    .getByRole('dialog', { name: 'Ort für diesen Start' })
    .getByRole('radio', { name: /Home Gym/ })
    .click();
  await expect(page.getByText('KB Swing · 16 kg')).toBeVisible();
  // Das Ziel bleibt und die Rundung ist gekennzeichnet (E-162).
  await expect(page.getByText(/KB Swing · 16 kg\s↓20, abgerundet von 20 kg/)).toBeVisible();
});

test('Ort ohne Scheiben-Satz: eigene Scheiben gleich eintragbar (B-048)', async ({ page }) => {
  await createPlace(page, 'Hotel');
  await selectGear(page, ['Barbell']);
  await page.getByRole('button', { name: /^Barbell/ }).click();
  await page.getByRole('button', { name: 'Gewicht', exact: true }).click();
  await page.getByRole('dialog', { name: 'Gewichte hinzufügen' }).getByRole('textbox', { name: 'Gewicht in kg' }).fill('10');
  await page.getByRole('dialog', { name: 'Gewichte hinzufügen' }).getByRole('button', { name: 'Hinzufügen' }).click();
  await page.getByRole('dialog', { name: 'Gewichte hinzufügen' }).getByRole('button', { name: 'Fertig' }).click();
  await page.getByRole('button', { name: 'Fertig' }).click();
  await expect(page.getByRole('button', { name: /^Barbell/ })).toContainText('20 kg + eigene Scheiben');
});

test('Gewichte hinzufügen: scheitert das Speichern, steht der Fehler im Blatt, nicht „Hinzugefügt“ (B-053)', async ({ page }) => {
  await createPlace(page, 'Home Gym');
  await selectGear(page, ['Kettlebell']);
  await page.getByRole('button', { name: /^Kettlebell/ }).click();
  await page.getByRole('button', { name: 'Gewicht', exact: true }).click();
  const add = page.getByRole('dialog', { name: 'Gewichte hinzufügen' });
  await page.evaluate(() => {
    IDBObjectStore.prototype.put = () => {
      throw new Error('kaputt');
    };
  });
  await add.getByRole('textbox', { name: 'Gewicht in kg' }).fill('12');
  await add.getByRole('button', { name: 'Hinzufügen' }).click();
  await expect(add.getByRole('alert')).toContainText('kaputt');
  await expect(add.getByText('Hinzugefügt: 12 kg')).toHaveCount(0);
  await expect(add.getByRole('textbox', { name: 'Gewicht in kg' })).toHaveValue('12');
});

test('Gewichte hinzufügen: während des Speicherns gesperrt, neue Eingabe bleibt stehen (B-054)', async ({ page }) => {
  await createPlace(page, 'Home Gym');
  await selectGear(page, ['Kettlebell']);
  await page.getByRole('button', { name: /^Kettlebell/ }).click();
  await page.getByRole('button', { name: 'Gewicht', exact: true }).click();
  const add = page.getByRole('dialog', { name: 'Gewichte hinzufügen' });
  // Speichern hängt: die Anfrage meldet sich nie zurück.
  await page.evaluate(() => {
    IDBObjectStore.prototype.put = () => ({}) as IDBRequest;
  });
  await add.getByRole('textbox', { name: 'Gewicht in kg' }).fill('12');
  await add.getByRole('button', { name: 'Hinzufügen' }).click();
  await expect(add.getByRole('button', { name: 'Hinzufügen' })).toBeDisabled();
  await add.getByRole('textbox', { name: 'Gewicht in kg' }).fill('16');
  await expect(add.getByRole('textbox', { name: 'Gewicht in kg' })).toHaveValue('16');
});

test('Zusatz bei Körpergewichtsübungen: Dip Belt und Band im Editor, am Ort gerundet und benannt (E-156)', async ({ page }, info) => {
  test.skip(info.project.name === 'pc', 'Handy-Ablauf mit Blatt Eintrag');
  await createPlace(page, 'Home Gym');
  await selectGear(page, ['Pull-up Bar', 'Dip Belt', 'Resistance Band']);
  // Scheiben 5 und 10 kg je zweimal; ein Band, das 25 kg zählt (Farbe Gelb vorgewählt).
  await page.getByRole('button', { name: 'Scheiben-Satz anlegen' }).click();
  await page.getByRole('dialog', { name: 'Scheiben-Satz anlegen' }).getByRole('button', { name: 'Anlegen' }).click();
  await page.getByRole('button', { name: 'Gewicht', exact: true }).click();
  const plates = page.getByRole('dialog', { name: 'Gewichte hinzufügen' });
  await plates.getByRole('radio', { name: 'Von–bis' }).click();
  await plates.getByRole('textbox', { name: 'Von kg' }).fill('5');
  await plates.getByRole('textbox', { name: 'Bis kg' }).fill('10');
  await plates.getByRole('textbox', { name: 'Schritt kg' }).fill('5');
  await plates.getByRole('button', { name: 'Hinzufügen' }).click();
  await page.getByRole('button', { name: 'Fertig' }).click();
  await page.getByRole('button', { name: /^Resistance Band/ }).click();
  await page.getByRole('button', { name: 'Band', exact: true }).click();
  const band = page.getByRole('dialog', { name: 'Band hinzufügen' });
  await band.getByRole('textbox', { name: /Zählt als/ }).fill('25');
  await band.getByRole('button', { name: 'Übernehmen' }).click();
  await expect(page.getByRole('group', { name: 'Gelb' })).toContainText('zählt als 25 kg');
  // „Körpergewicht einrechnen“ und „Tragbar“ gibt es nicht mehr.
  await expect(page.getByText('Körpergewicht einrechnen')).toHaveCount(0);
  await page.getByRole('button', { name: 'Fertig' }).click();

  await page.goto('./#/bibliothek/workouts');
  await page.getByRole('button', { name: 'Neues Workout' }).click();
  await page.getByRole('textbox', { name: 'Name des Workouts' }).fill('Zusatz-Test');
  await page.getByRole('button', { name: 'kein Ort' }).click();
  await page
    .getByRole('dialog', { name: 'Ort für dieses Workout' })
    .getByRole('radio', { name: /Home Gym/ })
    .click();
  await page.getByRole('button', { name: 'Übung', exact: true }).click();
  await page
    .getByRole('dialog', { name: 'Übung hinzufügen' })
    .getByRole('button', { name: /^Pull-up/ })
    .first()
    .click();
  await page.getByRole('dialog', { name: 'Übung hinzufügen' }).getByRole('button', { name: 'Fertig' }).click();
  await page
    .getByRole('button', { name: /Pull-up/ })
    .first()
    .click();
  const entry = page.getByRole('dialog', { name: 'Pull-up' });
  await entry.getByRole('button', { name: 'Dip Belt' }).click();
  // Dip Belt: 1 kg Eigengewicht, dann je eine Scheibe dazu.
  await expect(entry.getByRole('group', { name: 'Zusatzgewicht' })).toContainText('BW + 1 kg');
  await entry.getByRole('button', { name: 'Zusatzgewicht mehr' }).click();
  await expect(entry.getByRole('group', { name: 'Zusatzgewicht' })).toContainText('BW + 6 kg');
  await entry.getByRole('button', { name: 'Resistance Band' }).click();
  await expect(entry.getByRole('group', { name: 'Hilfe' })).toContainText('BW − 25 kg');
  await entry.getByRole('button', { name: 'Fertig' }).click();
  await page.getByRole('button', { name: 'Speichern' }).click();
  await page.getByText('Zusatz-Test', { exact: true }).click();
  // Bereitlegen: Stange und Band sind zwei Punkte (B-091).
  await expect(page.getByRole('checkbox', { name: /^Pull-up Bar/ })).toBeVisible();
  await expect(page.getByRole('checkbox', { name: /^Gelb 25 kg/ })).toBeVisible();
});

test('Zusatz und BW-Arbeitsgewichte im Steckbrief, Editor nur mit passendem Zusatz(E-157)', async ({ page }, info) => {
  test.skip(info.project.name === 'pc', 'Handy-Ablauf mit Blatt Eintrag');
  await page.goto('./#/profil');
  await page.getByRole('button', { name: /Körpergewicht/ }).click();
  await page.getByRole('dialog', { name: 'Körpergewicht' }).getByRole('textbox').fill('80');
  await page.getByRole('dialog', { name: 'Körpergewicht' }).getByRole('button', { name: 'Übernehmen' }).click();
  await createPlace(page, 'Home Gym');
  await selectGear(page, ['Pull-up Bar', 'Dip Belt', 'Weight Vest', 'Outdoor Run']);

  // Steckbrief Pull-up: Vorschläge gewählt, Heavy = BW + 20 kg, grau die Gesamtlast.
  await page.goto('./#/bibliothek/uebung/pull-up');
  const extras = page.getByRole('group', { name: 'Zusatz' });
  await expect(extras.getByRole('button', { name: 'Dip Belt' })).toHaveAttribute('aria-pressed', 'true');
  await expect(extras.getByRole('button', { name: 'Backpack' })).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('button', { name: /^Heavy/ }).click();
  const sheet = page.getByRole('dialog', { name: /^Heavy/ });
  await sheet.getByRole('radio', { name: '+ Gewicht' }).click();
  await sheet.getByRole('button', { name: 'Zusatz mehr' }).click();
  await expect(sheet.getByRole('textbox', { name: 'Zusatz' })).toHaveValue('12,5');
  await sheet.getByRole('button', { name: 'Übernehmen' }).click();
  await expect(page.getByRole('button', { name: /^Heavy/ })).toContainText('BW + 12,5 kg');
  await expect(page.getByRole('button', { name: /^Heavy/ })).toContainText('92,5 kg');
  // E-158: Gespeichert ist die Gesamtlast; 5 kg weniger Körpergewicht = 5 kg mehr Zusatz.
  await page.goto('./#/profil');
  await page.getByRole('button', { name: /Körpergewicht/ }).click();
  await page.getByRole('dialog', { name: 'Körpergewicht' }).getByRole('textbox').fill('75');
  await page.getByRole('dialog', { name: 'Körpergewicht' }).getByRole('button', { name: 'Übernehmen' }).click();
  await page.goto('./#/bibliothek/uebung/pull-up');
  await expect(page.getByRole('button', { name: /^Heavy/ })).toContainText('92,5 kg');
  await expect(page.getByRole('button', { name: /^Heavy/ })).toContainText('BW + 17,5 kg');

  // Run: kein Dip Belt als Zusatz im Editor, nur die Weste.
  await page.goto('./#/bibliothek/workouts');
  await page.getByRole('button', { name: 'Neues Workout' }).click();
  await page.getByRole('textbox', { name: 'Name des Workouts' }).fill('BW-Test');
  await page.getByRole('button', { name: 'kein Ort' }).click();
  await page
    .getByRole('dialog', { name: 'Ort für dieses Workout' })
    .getByRole('radio', { name: /Home Gym/ })
    .click();
  for (const name of [/^Run/, /^Pull-up/]) {
    await page.getByRole('button', { name: 'Übung', exact: true }).click();
    await page.getByRole('dialog', { name: 'Übung hinzufügen' }).getByRole('button', { name }).first().click();
    await page.getByRole('dialog', { name: 'Übung hinzufügen' }).getByRole('button', { name: 'Fertig' }).click();
  }
  await page
    .getByRole('button', { name: /^\d+ Run/ })
    .first()
    .click();
  const run = page.getByRole('dialog', { name: 'Run' });
  await expect(run.getByRole('group', { name: 'Zusatz' }).getByRole('button')).toHaveText(['Ohne', 'Weight Vest']);
  await run.getByRole('button', { name: 'Fertig' }).click();
  // Pull-up mit 5 Wdh: Heavy, BW-Arbeitsgewicht über den Dip Belt gerundet und beschriftet.
  await page
    .getByRole('button', { name: /^\d+ Pull-up/ })
    .first()
    .click();
  const pull = page.getByRole('dialog', { name: 'Pull-up' });
  await pull.getByRole('button', { name: 'Heavy' }).click();
  await expect(pull.getByRole('group', { name: 'Zusatzgewicht' })).toContainText('BW + 1 kg');
  await pull.getByRole('button', { name: 'Ohne', exact: true }).click();
  await expect(pull.getByRole('button', { name: 'Heavy' })).toHaveAttribute('aria-pressed', 'true');
  await pull.getByRole('button', { name: 'Fertig' }).click();
  await expect(page.getByRole('button', { name: /^\d+ Pull-up/ }).first()).toContainText('BW');
});

test('Editor: Runden vom Ziel aus, gekennzeichnet mit Begründung, ± wählt ein neues Ziel (E-162)', async ({ page }) => {
  await createPlace(page, 'Home Gym');
  await selectGear(page, ['Kettlebell']);
  await page.getByRole('button', { name: /^Kettlebell/ }).click();
  for (const w of ['16', '24']) {
    await page.getByRole('button', { name: 'Gewicht', exact: true }).click();
    await page.getByRole('dialog', { name: 'Gewichte hinzufügen' }).getByRole('textbox', { name: 'Gewicht in kg' }).fill(w);
    await page.getByRole('dialog', { name: 'Gewichte hinzufügen' }).getByRole('button', { name: 'Hinzufügen' }).click();
    await page.getByRole('dialog', { name: 'Gewichte hinzufügen' }).getByRole('button', { name: 'Fertig' }).click();
  }
  await page.evaluate(
    () =>
      new Promise<void>((res, rej) => {
        const r = indexedDB.open('workout-builder');
        r.onerror = () => rej(r.error);
        r.onsuccess = () => {
          const tx = r.result.transaction(['workouts'], 'readwrite');
          const entry = { id: 'c', exerciseId: 'kb-swing', name: 'KB Swing', measure: 'reps', dose: { mode: 'fixed', value: 10 } };
          tx.objectStore('workouts').put({
            id: 'e2e-runden',
            name: 'Runden',
            status: 'saved',
            updatedAt: 1,
            v: 1,
            modules: [
              {
                id: 'm',
                role: 'Hauptteil',
                title: 'AMRAP',
                format: { kind: 'amrap', durationSec: 60 },
                entries: [{ ...entry, load: { range: 'Moderate', kg: 20 } }],
                transition: { kind: 'direct' },
              },
            ],
          });
          tx.oncomplete = () => res();
          tx.onerror = () => rej(tx.error);
        };
      }),
  );
  await page.goto('./#/bibliothek/workout/e2e-runden');
  await page.reload();
  await page.getByRole('button', { name: 'kein Ort' }).click();
  await page
    .getByRole('dialog', { name: 'Ort für dieses Workout' })
    .getByRole('radio', { name: /Home Gym/ })
    .click();
  const row = page.locator('[data-entry="c"]');
  await expect(row).toContainText(/16 kg\s↓20/);
  await row.click();
  const sheet = page.getByRole('dialog', { name: 'KB Swing' });
  await expect(sheet.getByText('Ziel 20 kg · Home Gym: Kettlebell 16 oder 24 kg, abgerundet')).toBeVisible();
  await sheet.getByRole('button', { name: 'Gewicht mehr' }).click();
  await expect(sheet.getByText(/^Ziel 20 kg/)).toHaveCount(0);
  // Schwerer geht es hier nicht, leichter schon.
  await expect(sheet.getByRole('button', { name: 'Gewicht mehr' })).toBeDisabled();
  await expect(sheet.getByRole('button', { name: 'Gewicht weniger' })).toBeEnabled();
  await sheet.getByRole('button', { name: 'Fertig' }).click();
  await expect(row).toContainText('24 kg');
  await expect(row).not.toContainText('↓');
  // Kein Ort: wieder das Ziel (hier das neu gewählte).
  await page.getByRole('button', { name: 'Home Gym' }).click();
  await page
    .getByRole('dialog', { name: 'Ort für dieses Workout' })
    .getByRole('radio', { name: /Kein Ort/ })
    .click();
  await expect(row).toContainText('24 kg');
});

test('Zusatz je Art: zweite Zeile bei mehreren Dip Belts, ohne Zusatz am Ort nur BW mit Ziel (E-163)', async ({ page }) => {
  await page.goto('./#/start');
  await expect(page.getByRole('heading', { name: 'Start', level: 1 })).toBeVisible();
  await page.evaluate(
    () =>
      new Promise<void>((res, rej) => {
        const r = indexedDB.open('workout-builder');
        r.onerror = () => rej(r.error);
        r.onsuccess = () => {
          const tx = r.result.transaction(['locations', 'workouts'], 'readwrite');
          const stack = (base: number) => ({ kind: 'stack', base, own: [{ kg: 5, count: 4 }] });
          const gear = (id: string, type: string, extra: object) => ({ id, type, icon: 'generic', count: 1, rounding: 'down', ...extra });
          tx.objectStore('locations').put({
            id: 'gym',
            name: 'Home Gym',
            sets: [],
            rules: [],
            v: 3,
            gear: [
              gear('bar', 'pullupBar', { builtin: 'pullupBar', icon: 'pullupBar', load: { kind: 'none' } }),
              gear('belt', 'dipBelt', { builtin: 'dipBelt', icon: 'dipBelt', load: stack(1) }),
              gear('belt2', 'custom', { name: 'Heavy Belt', asExtra: ['dipBelt'], load: stack(2) }),
            ],
          });
          tx.objectStore('locations').put({ id: 'leer', name: 'Park', sets: [], rules: [], v: 3, gear: [] });
          const entry = { id: 'c', exerciseId: 'pull-up', name: 'Pull-up', measure: 'reps', dose: { mode: 'fixed', value: 5 } };
          tx.objectStore('workouts').put({
            id: 'e2e-zusatz',
            name: 'Zusatz',
            status: 'saved',
            updatedAt: 1,
            v: 1,
            place: 'gym',
            modules: [
              {
                id: 'm',
                role: 'Hauptteil',
                title: 'AMRAP',
                format: { kind: 'amrap', durationSec: 60 },
                entries: [{ ...entry, load: { kind: 'added', kg: 11, via: 'dipBelt' } }],
                transition: { kind: 'direct' },
              },
            ],
          });
          tx.oncomplete = () => res();
          tx.onerror = () => rej(tx.error);
        };
      }),
  );
  await page.goto('./#/bibliothek/workout/e2e-zusatz');
  await page.reload();
  const row = page.locator('[data-entry="c"]');
  await row.click();
  const sheet = page.getByRole('dialog', { name: 'Pull-up' });
  const which = sheet.getByRole('group', { name: 'Equipment', exact: true });
  await expect(which.getByRole('button', { name: 'Dip Belt' })).toHaveAttribute('aria-pressed', 'true');
  await which.getByRole('button', { name: 'Heavy Belt' }).click();
  await expect(which.getByRole('button', { name: 'Heavy Belt' })).toHaveAttribute('aria-pressed', 'true');
  // Heavy Belt: 2 kg plus 5er-Scheiben → 11 wird auf 7 abgerundet, das Ziel bleibt.
  await expect(sheet.getByText('Ziel 11 kg · Home Gym: Heavy Belt 7 oder 12 kg, abgerundet')).toBeVisible();
  await sheet.getByRole('button', { name: 'Fertig' }).click();
  await expect(row).toContainText('Heavy Belt');

  // Ort ohne Zusatz: nur BW, Ziel bleibt mit Begründung.
  await page.getByRole('button', { name: 'Home Gym' }).click();
  await page.getByRole('dialog', { name: 'Ort für dieses Workout' }).getByRole('radio', { name: /Park/ }).click();
  await expect(row).toContainText(/BW\s↓\+11/);
  await row.click();
  await expect(sheet.getByText('Ziel BW + 11 kg · Park hat keinen passenden Zusatz: nur BW')).toBeVisible();
});

test('Eigenes Equipment als Gerät einer Übung, weiteres Equipment, Umbenennen zieht mit (E-165)', async ({ page }) => {
  await createPlace(page, 'Home Gym');
  await page.getByRole('button', { name: 'Equipment auswählen' }).click();
  await page.getByRole('button', { name: 'Eigenes Equipment anlegen' }).click();
  const sheet = page.getByRole('dialog', { name: 'Eigenes Equipment anlegen' });
  await sheet.getByRole('textbox', { name: 'Name' }).fill('Schlitten');
  // Unter seinem eigenen Namen immer nutzbar: gesperrter Chip.
  await expect(sheet.getByRole('group', { name: 'Nutzbar als' }).getByRole('button', { name: 'Schlitten' })).toBeDisabled();
  await sheet.getByRole('button', { name: 'Anlegen' }).click();
  await expect(page.getByRole('button', { name: /^Nutzbar als/ })).toContainText('Schlitten');

  await page.goto('./#/bibliothek/uebungen');
  await page.getByRole('button', { name: 'Neue Übung' }).click();
  await page.getByLabel(/^Name/).fill('Schlitten Push');
  await page.getByRole('button', { name: /^Equipment:/ }).click();
  await page.getByRole('dialog', { name: 'Equipment' }).getByRole('radio', { name: 'Schlitten' }).click();
  await page.getByRole('button', { name: 'Weiteres Equipment: Keins' }).click();
  const second = page.getByRole('dialog', { name: 'Weiteres Equipment' });
  // Das Equipment selbst steht nicht zur Wahl.
  await expect(second.getByRole('radio', { name: 'Schlitten' })).toHaveCount(0);
  await second.getByRole('radio', { name: 'Plyo Box' }).click();
  await page.getByRole('button', { name: 'Übung anlegen' }).click();
  await expect(page.getByRole('listitem').filter({ hasText: 'Equipment Schlitten + Plyo Box' })).toBeVisible();

  // Umbenennen nimmt die Übung mit.
  await page.goto('./#/profil/orte');
  await page.getByRole('button', { name: /^Home Gym/ }).click();
  await page.getByRole('button', { name: /^Schlitten/ }).click();
  await page.getByRole('button', { name: /^Name/ }).click();
  await page.getByRole('dialog', { name: 'Name' }).getByRole('textbox').fill('Prowler');
  await page.getByRole('dialog', { name: 'Name' }).getByRole('textbox').press('Enter');
  await expect(page.getByRole('heading', { name: 'Prowler', level: 1 })).toBeVisible();
  await page.goto('./#/bibliothek/uebungen');
  await expect(page.getByRole('list', { name: 'Übungen' })).toContainText('Prowler + Plyo Box');
});
