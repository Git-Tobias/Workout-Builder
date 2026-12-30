import { expect, test } from './test';

test('Woche planen, aus dem Plan starten, gemacht in Heute und Kalender (E-142)', async ({ page }) => {
  await page.clock.install();
  await page.goto('./#/heute');
  await expect(page.getByRole('heading', { name: 'Was passt heute?' })).toBeVisible();
  await page.getByRole('button', { name: 'Woche planen' }).click();
  await expect(page.getByRole('heading', { name: /^Woche \d+ planen$/ })).toBeVisible();

  // Heute ist markiert; + öffnet die Auswahl, ein Tipp legt eine Kopie auf den Tag.
  await page.getByRole('button', { name: /^Workout hinzufügen · .* · heute$/ }).click();
  const sheet = page.getByRole('dialog');
  // „Passt in die Woche“ zuerst; alle Workouts mit Suche daneben.
  await expect(sheet.getByText(/^offen: Squat, Lunge, Hinge/)).toBeVisible();
  await sheet.getByRole('radio', { name: 'Alle Workouts' }).click();
  await sheet.getByRole('searchbox', { name: 'Workout suchen' }).fill('fran');
  await sheet.getByText('Fran', { exact: true }).click();
  await expect(sheet).toBeHidden();
  await expect(page.getByRole('button', { name: 'Fran', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Fertig' }).click();

  // Zurück auf Heute: der Plan steht dort, Start über das Briefing.
  await expect(page.getByRole('heading', { name: 'Fran', level: 2 })).toBeVisible();
  await expect(page.getByText(/^1 geplant$/)).toBeVisible();
  // Antippbar ist die ganze Karte (E-239), auch links oben neben „Geplant“.
  const card = page.locator('section', { has: page.getByRole('heading', { name: 'Fran', level: 2 }) });
  await card.click({ position: { x: 20, y: 20 } });
  await expect(page.getByRole('button', { name: 'Umplanen' })).toBeVisible();
  await page.goBack();
  await page.getByRole('button', { name: 'Briefing und Start' }).click();
  await expect(page.getByRole('button', { name: 'Umplanen' })).toBeVisible();
  await page.getByRole('button', { name: 'Starten', exact: true }).click();
  await page.clock.fastForward(12_000);
  await page.getByRole('button', { name: 'Mehr' }).click();
  await page.getByRole('button', { name: 'Workout beenden' }).click();
  await page.getByRole('radiogroup', { name: 'Sterne' }).getByRole('radio', { name: '3 von 5' }).click();
  await page.getByRole('button', { name: 'Speichern' }).click();

  // Zurück dorthin, wo das Briefing geöffnet wurde (E-148): Heute zeigt es als gemacht,
  // der Kalender im Tag und in der Übersicht der Muster.
  await expect(page).toHaveURL(/#\/heute$/);
  await expect(page.getByText('gemacht', { exact: true })).toBeVisible();
  await expect(page.getByText(/^1 gemacht$/)).toBeVisible();
  await page.getByRole('button', { name: /^Woche \d+/ }).click();
  await expect(page).toHaveURL(/#\/kalender$/);
  await expect(page.getByRole('button', { name: /^Fran/ })).toContainText('Brutto');
  // Ein Feld der Übersicht führt in den Fortschritt, das Muster ist aufgeklappt; das Workout führt zum Ergebnis.
  await page.getByRole('button', { name: 'Pull', exact: true }).click();
  await expect(page).toHaveURL(/\/fortschritt$/);
  await expect(page.getByRole('button', { name: /^Pull .*1 Einheit/ })).toHaveAttribute('aria-expanded', 'true');
  await page.getByRole('button', { name: /^Fran/ }).click();
  await expect(page).toHaveURL(/\/ergebnis\//);
  await page.goBack();
  await expect(page.getByRole('button', { name: /^Pull .*1 Einheit/ })).toHaveAttribute('aria-expanded', 'true');
  await page.goBack();

  // Andere Woche: Tag in der Adresse, Zurück zur aktuellen Woche.
  await page.getByRole('button', { name: 'Nächste Woche' }).click();
  await expect(page.getByText('Nichts geplant.')).toBeVisible();
  await page.getByRole('button', { name: 'Zu heute' }).click();
  await expect(page.getByRole('button', { name: /^Fran/ })).toBeVisible();
});

test('Vorschlag einplanen, verschieben, entfernen; Monat führt in die Woche (E-143)', async ({ page }) => {
  // Feste Uhr: Die aktuelle Woche öffnet auf heute, jede andere auf Montag (B-083).
  await page.clock.setFixedTime(new Date(2026, 11, 17, 12));
  await page.goto('./#/kalender/2026-12-17/planen');
  await page.getByRole('button', { name: /^Workout hinzufügen · Sa 19/ }).click();
  const sheet = page.getByRole('dialog');
  // Leere Woche: alles ist offen, Vorschläge decken die meisten Muster ab.
  const first = sheet.locator('.rowbtn').first();
  const name = (await first.locator('.name').textContent()) ?? '';
  await first.click();
  const chip = page.getByRole('button', { name, exact: true });
  await expect(chip).toBeVisible();

  await chip.click();
  // Oben nur der Name (E-232).
  await expect(page.getByRole('dialog', { name, exact: true })).toBeVisible();
  await page.getByRole('button', { name: /^Fr 18 .*Hierhin$/ }).click();
  await expect(sheet).toHaveCount(0);
  await expect(page.locator('li', { hasText: 'Fr' }).filter({ has: page.getByRole('button', { name, exact: true }) })).toHaveCount(1);
  await page.getByRole('button', { name, exact: true }).click();
  await page.getByRole('button', { name: 'Aus dem Plan nehmen' }).click();
  await expect(page.getByRole('button', { name, exact: true })).toHaveCount(0);

  await page.goto('./#/kalender/2026-12-17/monat');
  await expect(page.getByRole('heading', { name: 'Dezember', level: 1 })).toBeVisible();
  await page.getByRole('button', { name: /^KW 52/ }).click();
  await expect(page).toHaveURL(/#\/kalender\/2026-12-21$/);
  await expect(page.getByRole('heading', { name: 'Woche 52', level: 1 })).toBeVisible();
  await page.getByRole('radio', { name: 'Monat' }).click();
  await expect(page).toHaveURL(/#\/kalender\/2026-12-21\/monat$/);
});

test('Wochenziele eintragen, was fehlt in der Übersicht, offene Muster beim Planen (E-144, E-325)', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 17, 12));
  await page.goto('./#/kalender/2026-12-17');
  await page.getByRole('button', { name: 'Ziele eintragen' }).click();
  await page.getByRole('button', { name: /^KW 51 / }).click();
  await page.getByRole('textbox', { name: 'ATP-Woche' }).fill('Base 2 · W3 · Build');
  for (const cell of ['Einheiten', 'Pull']) {
    await page.getByRole('button', { name: `${cell}, Woche 51: kein Ziel` }).click();
    await page.getByRole('button', { name: '2', exact: true }).click();
  }
  await page.getByRole('button', { name: 'Speichern' }).click();

  await expect(page.getByText('Base 2 · W3 · Build', { exact: true })).toBeVisible();
  await expect(page.locator('dl > div').first()).toHaveText(/^0\/2\s*Einheiten\s*$/);
  await expect(page.getByRole('button', { name: 'Pull fehlt 2' })).toBeVisible();

  // Mit Soll ist nur offen, was das Soll nicht deckt; Planen zeigt dieselbe Übersicht.
  await page.getByRole('button', { name: 'Planen' }).click();
  await expect(page.getByText('fehlt 2')).toBeVisible();
  await page.getByRole('button', { name: /^Workout hinzufügen · Fr 18/ }).click();
  await expect(page.getByRole('dialog').getByText('offen: Pull', { exact: true })).toBeVisible();
});

test('Planen: Zeitraum, ATP-Name, Weg zu den Zielen, und mit Pfeilen in die nächsten Wochen (E-325)', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 17, 12));
  await page.goto('./#/kalender/2026-12-17');
  await page.getByRole('button', { name: 'Planen' }).click();
  await expect(page.getByText('14.–20. Dez · diese Woche')).toBeVisible();
  // Vergangenes plant man nicht.
  await expect(page.getByRole('button', { name: 'Vorige Woche' })).toBeDisabled();
  await page.getByRole('button', { name: 'Nächste Woche' }).click();
  await expect(page.getByRole('heading', { name: 'Woche 52 planen' })).toBeVisible();
  await expect(page.getByText('21.–27. Dez')).toBeVisible();
  await page.getByRole('button', { name: 'Ziele eintragen' }).click();
  await page.getByRole('button', { name: /^KW 52 / }).click();
  await page.getByRole('textbox', { name: 'ATP-Woche' }).fill('Base 2 · W4 · Deload');
  await page.getByRole('button', { name: 'Speichern' }).click();
  // Zurück in derselben Woche, Blättern war kein Schritt.
  await expect(page.getByRole('heading', { name: 'Woche 52 planen' })).toBeVisible();
  await expect(page.getByText('Base 2 · W4 · Deload', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Vorige Woche' }).click();
  await expect(page.getByRole('heading', { name: 'Woche 51 planen' })).toBeVisible();
  await page.getByRole('button', { name: 'Fertig' }).click();
  await expect(page.getByRole('heading', { name: /^Woche 5\d$/, level: 1 })).toBeVisible();
});

test('Planen: „+“ vor dem Laden der Bibliothek zeigt trotzdem die Vorschläge (B-084)', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 17, 12));
  // Tippt im selben Moment, in dem die Taste erscheint, also bevor die Übungen aus der Datenbank da sind.
  await page.addInitScript(() => {
    const seen = new MutationObserver(() => {
      const add = document.querySelector<HTMLButtonElement>('button[aria-label^="Workout hinzufügen"]');
      if (!add) return;
      seen.disconnect();
      add.click();
    });
    seen.observe(document, { childList: true, subtree: true });
  });
  await page.goto('./#/kalender/2026-12-17/planen');
  const sheet = page.getByRole('dialog');
  await expect(sheet.getByRole('radio', { name: 'Passt in die Woche' })).toBeChecked();
  await expect(sheet.locator('.rowbtn').first()).toBeVisible();
});
