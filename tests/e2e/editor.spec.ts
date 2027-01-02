import { expect, type Page, test } from './test';

test('Workout bauen: Name, Übung, Modul, Rückgängig, Check, Starten, Fortsetzen (M2.4)', async ({ page }, info) => {
  test.skip(info.project.name === 'pc', 'Handy-Ablauf; am PC gilt der eigene Test mit Ziehen');
  await page.clock.install();
  await page.goto('./#/bibliothek/workouts');
  await page.getByRole('button', { name: 'Neues Workout' }).click();
  await expect(page.getByText('Workout bauen')).toBeVisible();
  // Leeres Workout startet mit einem AMRAP-Modul.
  await expect(page.getByRole('button', { name: /Hauptteil.*AMRAP 12:00/ })).toBeVisible();

  await page.getByRole('button', { name: 'Übung', exact: true }).click();
  await page
    .getByRole('dialog', { name: 'Übung hinzufügen' })
    .getByRole('button', { name: /^KB Swing/ })
    .click();
  await page.getByRole('dialog', { name: 'Übung hinzufügen' }).getByRole('button', { name: 'Fertig' }).click();
  await expect(page.getByRole('button', { name: /KB Swing/ })).toContainText('10 Wdh');

  // Rückgängig nimmt die Übung heraus, Wiederholen holt sie zurück.
  await page.getByRole('button', { name: 'Rückgängig' }).click();
  await expect(page.getByText('Noch keine Übung.')).toBeVisible();
  await page.getByRole('button', { name: 'Wiederholen' }).click();

  await page.getByRole('button', { name: /KB Swing/ }).click();
  const entry = page.getByRole('dialog', { name: 'KB Swing' });
  for (let i = 0; i < 5; i++) await entry.getByRole('button', { name: 'Je Runde mehr' }).click();
  await entry.getByRole('button', { name: 'Fertig' }).click();
  await expect(page.getByRole('button', { name: /KB Swing/ })).toContainText('15 Wdh');

  // Zweites Modul: For Time ohne Übungen → der Check meldet es beim Starten.
  await page.getByRole('button', { name: 'Modul', exact: true }).click();
  const mod = page.getByRole('dialog', { name: 'Modul' });
  await mod.getByRole('button', { name: 'Buy-out' }).click();
  await mod.getByRole('button', { name: 'For Time', exact: true }).click();
  await mod.getByRole('button', { name: 'Runden weniger' }).click();
  await mod.getByRole('button', { name: 'Runden weniger' }).click();
  await mod.getByRole('button', { name: 'Fertig' }).click();
  await page.getByRole('button', { name: 'Starten' }).click();
  await expect(page.getByText('Zum Starten fehlt noch')).toBeVisible();
  // Rot, weil es so nicht weitergeht (B-097).
  await expect(page.locator('.error', { hasText: 'Zum Starten fehlt noch' })).toBeVisible();
  await expect(page.getByText('ein Name für das Workout')).toBeVisible();
  await expect(page.getByText(/Übungen im For-Time-Modul/)).toBeVisible();

  await page.getByRole('textbox', { name: 'Name des Workouts' }).fill('Test AMRAP');
  await page.getByRole('button', { name: 'Übung', exact: true }).nth(1).click();
  const pick = page.getByRole('dialog', { name: 'Übung hinzufügen' });
  await pick.getByRole('searchbox').fill('push-up');
  await pick
    .getByRole('button', { name: /^Push-up/ })
    .first()
    .click();
  await pick.getByRole('button', { name: 'Fertig' }).click();
  await expect(page.getByText('Zum Starten fehlt noch')).toHaveCount(0);

  await page.getByRole('button', { name: 'Starten' }).click();
  // Briefing vor dem Start (E-103): Ablauf wie am Whiteboard, Bereitlegen zum Abhaken; „Anpassen“ zurück in den Editor.
  await expect(page.getByRole('heading', { name: 'Ablauf' })).toBeVisible();
  await page.getByRole('button', { name: 'Anpassen' }).click();
  await expect(page.getByRole('textbox', { name: 'Name des Workouts' })).toBeVisible();
  await page.getByRole('button', { name: 'Starten' }).click();
  await page.getByRole('button', { name: 'Starten', exact: true }).click();
  await expect(page.getByText('Gleich geht’s los')).toBeVisible();
  await page.clock.fastForward(12_000);
  await expect(page.getByText('Hauptteil', { exact: true })).toBeVisible();
  await expect(page.getByRole('list', { name: 'Übungen dieser Runde' })).toContainText('15 KB Swing');

  // Eigene Workouts lassen sich nach einem Neuladen fortsetzen (P-11).
  await page.goto('./#/start');
  await page.reload();
  await expect(page.getByText('Workout läuft noch')).toBeVisible();
  await page.getByRole('button', { name: 'Fortsetzen' }).click();
  await expect(page.getByText('Hauptteil', { exact: true })).toBeVisible();
});

test('Beispiel als Kopie bearbeiten und speichern landet unter „Eigene“', async ({ page }) => {
  await page.goto('./#/bibliothek/workouts');
  await page.getByText('KB Hinge & Push', { exact: true }).click();
  await page.getByRole('button', { name: 'Anpassen' }).click();
  await expect(page.getByRole('textbox', { name: 'Name des Workouts' })).toHaveValue('KB Hinge & Push (Kopie)');
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByRole('heading', { name: 'Eigene' })).toBeVisible();
  await expect(page.getByRole('list', { name: 'Eigene' })).toContainText('KB Hinge & Push (Kopie)');
  // Auf „Start“ stehen gespeicherte eigene Workouts mit dabei.
  await page.goto('./#/start');
  await expect(page.getByText('KB Hinge & Push (Kopie)', { exact: true })).toBeVisible();
});

test('Briefing eines Beispiels: Ablauf, Zeiten, Bereitlegen abhaken, Kopie anpassen', async ({ page }, info) => {
  await page.goto('./#/start');
  await page.getByText('21-15-9 & Swing-Finisher', { exact: true }).click();
  await expect(page.getByRole('heading', { name: '21-15-9 & Swing-Finisher' })).toBeVisible();
  await expect(page.getByText('Hauptteil · For Time · Cap 15:00 · 21-15-9')).toBeVisible();
  await expect(page.getByText('42-30-18', { exact: true })).toBeVisible();
  await expect(page.getByText(/^Finisher ≈ \d+ min · ≈ \d+ Runden?$/)).toBeVisible();
  const ready = page.getByRole('checkbox');
  await expect(page.getByText('0 von')).toBeVisible();
  await ready.first().click();
  await expect(ready.first()).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByText('1 von')).toBeVisible();
  await page.getByRole('button', { name: 'Anpassen' }).click();
  await expect(page.getByRole('textbox', { name: 'Name des Workouts' })).toHaveValue('21-15-9 & Swing-Finisher (Kopie)');
  // Bilanz je Muster und Bereich: am Handy als Blatt, am PC als rechte Spalte.
  if (info.project.name !== 'pc') await page.getByRole('button', { name: /^Bilanz/ }).click();
  const balance =
    info.project.name === 'pc' ? page.getByRole('complementary', { name: 'Bilanz' }) : page.getByRole('dialog', { name: 'Bilanz' });
  await expect(balance).toContainText('Hinge');
  await expect(balance).toContainText('Bereitlegen');
});

test('PC: Bibliothek daneben, Ziehen an eine Stelle, auch zwischen Modulen, Tastatur (M2.4b)', async ({ page }, info) => {
  test.skip(info.project.name !== 'pc', 'nur am PC');
  await page.goto('./#/bibliothek/workouts');
  await page.getByRole('button', { name: 'Neues Workout' }).click();
  const lib = page.getByRole('complementary', { name: 'Bibliothek' });
  const entries = page.locator('[data-entry]');
  const names = () => entries.locator('.ename').allTextContents();

  // Klick fügt ins aktive Modul ein, Ziehen in die obere Hälfte einer Zeile setzt davor.
  await lib.getByRole('searchbox').fill('kb swing');
  await lib.getByRole('button', { name: /^KB Swing/ }).click();
  await lib.getByRole('searchbox').fill('push-up');
  await lib
    .getByRole('button', { name: /^Push-up/ })
    .first()
    .dragTo(entries.first(), { targetPosition: { x: 20, y: 4 } });
  await expect.poll(names).toEqual(['Push-up', 'KB Swing · Kettlebell']);

  // Alt+↓ verschiebt, Entf löscht, Strg+Z holt zurück.
  await entries.first().focus();
  await page.keyboard.press('Alt+ArrowDown');
  await expect.poll(names).toEqual(['KB Swing · Kettlebell', 'Push-up']);
  await expect(entries.nth(1)).toBeFocused();
  await page.keyboard.press('Delete');
  await expect.poll(names).toEqual(['KB Swing · Kettlebell']);
  await page.keyboard.press('Control+z');
  await expect.poll(names).toEqual(['KB Swing · Kettlebell', 'Push-up']);

  // Zweites Modul; Eintrag hinüberziehen.
  await page.getByRole('button', { name: 'Modul', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Fertig' }).click();
  const second = page.locator('section.module').nth(1);
  await entries.first().dragTo(second.getByRole('button', { name: 'Übung', exact: true }));
  await expect(second.locator('[data-entry]')).toHaveCount(1);
  await expect(page.locator('section.module').first().locator('[data-entry]')).toHaveCount(1);

  // „/“ springt in die Suche; rechts die Bilanz mit Start.
  await page.locator('body').click({ position: { x: 700, y: 5 } });
  await page.keyboard.press('/');
  await expect(lib.getByRole('searchbox')).toBeFocused();
  await expect(page.getByRole('complementary', { name: 'Bilanz' })).toContainText('Hinge');
  await expect(page.getByRole('button', { name: 'Briefing und Start' })).toBeVisible();
});

test('Workout als Text einfügen, Vorschlag für Unbekanntes, übernehmen und rückgängig (E-067)', async ({ page }) => {
  await page.goto('./#/bibliothek/workouts');
  await page.getByRole('button', { name: 'Neues Workout' }).click();
  await page.getByRole('button', { name: 'Als Text' }).click();
  const sheet = page.getByRole('dialog', { name: 'Workout als Text' });
  await sheet
    .getByRole('textbox')
    .fill(['# Montag', 'Buy in: Tabata Airbike', 'AMRAP 15:', '- 15x KB Swing w/ 24kg', '- 10 Push Ups', '- 8 Gobblet Squat'].join('\n'));
  await expect(sheet).toContainText('2 Module · 4 Übungen · 1 unbekannt');
  await sheet.getByRole('button', { name: 'Goblet Squat' }).click();
  await expect(sheet).toContainText('2 Module · 4 Übungen');
  await expect(sheet).not.toContainText('unbekannt');
  await sheet.getByRole('button', { name: 'Übernehmen' }).click();
  await expect(page.getByRole('textbox', { name: 'Name des Workouts' })).toHaveValue('Montag');
  await expect(page.locator('[data-entry]')).toHaveCount(4);
  await expect(page.locator('[data-entry]').nth(1)).toContainText('24 kg');
  await page.getByRole('button', { name: 'Rückgängig' }).click();
  await expect(page.locator('[data-entry]')).toHaveCount(0);
});

test('Als Text: Was fehlt, steht mit seiner Zeile da; „Meintest du“ nur mit Vorschlag (B-206, B-207)', async ({ page }) => {
  await page.goto('./#/bibliothek/workouts');
  await page.getByRole('button', { name: 'Neues Workout' }).click();
  await page.getByRole('button', { name: 'Als Text' }).click();
  const sheet = page.getByRole('dialog', { name: 'Workout als Text' });
  await sheet.getByRole('textbox').fill(['Fran', '21-15-9', 'Thruster 43 kg, 5 Xyz', 'Pause 2', '10 Pull-ups'].join('\n'));
  await expect(sheet).toContainText('2 Module · 2 Übungen · 1 unbekannt');
  await expect(sheet).toContainText('Zeile 5: „10 Pull-ups“ fehlt im Workout.');
  await expect(sheet).toContainText('Zeile 3: „Xyz“ kenne ich nicht.');
  await expect(sheet).not.toContainText('Meintest du');
  await sheet.getByRole('button', { name: 'Übernehmen' }).click();
  await expect(page.getByRole('textbox', { name: 'Name des Workouts' })).toHaveValue('Fran');
  await expect(page.locator('[data-entry]').first()).toContainText('21-15-9');
});

test('Leerer Entwurf verschwindet beim Verlassen, eigenes Workout lässt sich löschen (B-031)', async ({ page }) => {
  await page.goto('./#/bibliothek/workouts');
  await page.getByRole('button', { name: 'Neues Workout' }).click();
  await expect(page.getByText('Workout bauen')).toBeVisible();
  await page.getByRole('button', { name: 'Zurück' }).click();
  await expect(page.getByRole('heading', { name: 'Bibliothek', level: 1 })).toBeVisible();
  await expect(page.getByText('Entwurf', { exact: true })).toHaveCount(0);

  await page.getByRole('button', { name: 'Neues Workout' }).click();
  await page.getByRole('textbox', { name: 'Name des Workouts' }).fill('Löschtest');
  await page.getByRole('button', { name: 'Zurück' }).click();
  await page.getByText('Löschtest', { exact: true }).click();
  await page.getByRole('button', { name: 'Workout löschen' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Löschen' }).click();
  await expect(page.getByRole('heading', { name: 'Bibliothek', level: 1 })).toBeVisible();
  await expect(page.getByText('Löschtest', { exact: true })).toHaveCount(0);
  // Zurück führt nicht in den gelöschten Editor (P-13).
  await page.goBack();
  await expect(page.getByRole('textbox', { name: 'Name des Workouts' })).toHaveCount(0);
});

test('Workout kopieren: ein zweites eigenes mit allem, das Original bleibt (E-252, B-219)', async ({ page }) => {
  const name = page.getByRole('textbox', { name: 'Name des Workouts' });
  await page.goto('./#/start');
  await page.getByRole('button', { name: 'Neues Workout' }).click();
  await expect(name).toBeVisible();
  // An einem leeren Workout gibt es nichts zu kopieren.
  await expect(page.getByRole('button', { name: 'Workout kopieren' })).toHaveCount(0);
  await name.fill('X');
  await expect(page.getByRole('button', { name: 'Workout kopieren' })).toBeVisible();
  await name.fill('');

  await page.goto('./#/bibliothek/workouts');
  await page.getByText('KB Hinge & Push', { exact: true }).click();
  await page.getByRole('button', { name: 'Anpassen' }).click();
  await name.fill('Montag');
  await page.getByRole('textbox', { name: 'So läuft es gut' }).fill('Ruhig anfangen');
  await page.getByRole('button', { name: 'Speichern' }).click();

  const list = page.getByRole('list', { name: 'Eigene' });
  await list.getByRole('button', { name: /^Montag/ }).click();
  await page.getByRole('button', { name: 'Anpassen' }).click();
  await expect(name).toHaveValue('Montag');
  const rows = await page.locator('[data-entry]').allInnerTexts();
  await page.getByRole('button', { name: 'Workout kopieren' }).click();
  await expect(name).toHaveValue('Montag (Kopie)');
  await expect(page.getByRole('textbox', { name: 'So läuft es gut' })).toHaveValue('Ruhig anfangen');
  expect(await page.locator('[data-entry]').allInnerTexts()).toEqual(rows);
  // Sie steht an Stelle des Originals: Zurück führt vor dessen Editor. Auch ohne Änderung bleibt sie, als Entwurf.
  await page.getByRole('button', { name: 'Zurück' }).click();
  await expect(page.getByRole('heading', { name: 'Montag', level: 1 })).toBeVisible();
  await page.getByRole('button', { name: 'Zurück' }).click();
  await expect(list.getByRole('button', { name: /^Montag/ })).toHaveCount(2);
  await expect(list.getByRole('button', { name: /^Montag \(Kopie\)/ })).toContainText('Entwurf');

  // Die Kopie ist unabhängig: Umbenennen und leeren ändert das Original nicht.
  await list.getByRole('button', { name: /^Montag \(Kopie\)/ }).click();
  await name.fill('Dienstag');
  await page.locator('[data-entry]').first().click();
  await page.getByRole('dialog').getByRole('button', { name: 'Entfernen' }).click();
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(list.getByRole('button', { name: /^Dienstag/ })).not.toContainText('Entwurf');
  await list.getByRole('button', { name: /^Montag/ }).click();
  await page.getByRole('button', { name: 'Anpassen' }).click();
  await expect(page.locator('[data-entry]')).toHaveText(rows.map((r) => new RegExp(r.split('\n')[1] ?? '')));
});

test('Notiz je Übung: nur für dieses Workout, im Editor, im Briefing und im Timer (E-049, B-220)', async ({ page }) => {
  await page.clock.install();
  await fromText(page, ['# Mit Notiz', 'AMRAP 12', '- 10 KB Swing', '- 8 Push-up']);
  const row = page.locator('[data-entry]').nth(1);
  await row.click();
  const note = page.getByRole('dialog', { name: 'Push-up' }).getByRole('textbox', { name: /^Notiz/ });
  await note.pressSequentially('Ellbogen eng');
  await page.getByRole('dialog', { name: 'Push-up' }).getByRole('button', { name: 'Fertig' }).click();
  await expect(row).toContainText('Ellbogen eng');
  // Ein getippter Satz ist ein Schritt für Rückgängig (B-114).
  await page.getByRole('button', { name: 'Rückgängig' }).click();
  await expect(row).not.toContainText('Ell');
  await expect(row).toContainText('Push-up');
  await page.getByRole('button', { name: 'Wiederholen' }).click();
  await expect(row).toContainText('Ellbogen eng');

  await page.getByRole('button', { name: /^(Starten|Briefing und Start)$/ }).click();
  await expect(page.locator('.wb', { hasText: 'Push-up' })).toContainText('Ellbogen eng');
  await page.getByRole('button', { name: 'Starten', exact: true }).click();
  await page.clock.fastForward(12_000);
  // Die Übung im Fokus ist KB Swing; die Notiz steht trotzdem da.
  const round = page.getByRole('list', { name: 'Übungen dieser Runde' });
  await expect(round.getByRole('listitem').nth(1)).toContainText('Ellbogen eng');
  await expect(round.getByRole('listitem').first()).not.toContainText('Ellbogen eng');
});

test('Ziel-Tempo: im Eintrag wählbar, im Editor sichtbar, sonst ohne (E-160)', async ({ page }, info) => {
  test.skip(info.project.name === 'pc', 'Handy-Ablauf mit Blatt Eintrag');
  await page.goto('./#/bibliothek/workouts');
  await page.getByRole('button', { name: 'Neues Workout' }).click();
  await page.getByRole('button', { name: 'Als Text' }).click();
  const sheet = page.getByRole('dialog', { name: 'Workout als Text' });
  await sheet.getByRole('textbox').fill(['# Ruder', 'For Time:', '- 500m Row', '- 10 Push Ups'].join('\n'));
  await sheet.getByRole('button', { name: 'Übernehmen' }).click();
  const row = page.locator('[data-entry]').first();
  await expect(row).toContainText('≈ 2:05');
  await expect(row).not.toContainText('Ziel');

  await row.click();
  const entry = page.getByRole('dialog', { name: 'Row' });
  // Menge in Cal, Meter oder Zeit; Ziel-Tempo nur aus den Tempi der Übung.
  await expect(entry.getByRole('radio', { name: 'Zeit' })).toBeVisible();
  const target = entry.getByRole('group', { name: 'Ziel-Tempo' });
  await expect(target.getByRole('button')).toHaveText(['Ohne', 'cal/min', 'min/500 m']);
  await target.getByRole('button', { name: 'min/500 m' }).click();
  await entry.getByRole('button', { name: 'Ziel weniger' }).click();
  await entry.getByRole('button', { name: 'Fertig' }).click();
  await expect(row).toContainText('Ziel 2:00 min/500 m');
  await expect(row).toContainText('≈ 2:00');
  // Push-ups gehen nach Wdh: kein Ziel-Tempo.
  await page.locator('[data-entry]').nth(1).click();
  await expect(page.getByRole('dialog', { name: 'Push-up' }).getByRole('group', { name: 'Ziel-Tempo' })).toHaveCount(0);
});

/** Neues Workout aus Text; das Blatt ist danach zu. */
async function fromText(page: Page, lines: readonly string[]) {
  await page.goto('./#/bibliothek/workouts');
  await page.getByRole('button', { name: 'Neues Workout' }).click();
  await page.getByRole('button', { name: 'Als Text' }).click();
  const sheet = page.getByRole('dialog', { name: 'Workout als Text' });
  await sheet.getByRole('textbox').fill(lines.join('\n'));
  await sheet.getByRole('button', { name: 'Übernehmen' }).click();
}

test('Zahlen lassen sich eintippen; Unsinn springt zurück, Grenzen gelten, + geht zum vollen Schritt (E-184)', async ({ page }, info) => {
  test.skip(info.project.name === 'pc', 'Handy-Ablauf mit Blatt Eintrag');
  await fromText(page, ['# Zahlen', 'AMRAP 12:', '- 10 KB Swing', '- 400m Run']);
  const row = page.locator('[data-entry]');
  await row.first().click();
  const swing = page.getByRole('dialog', { name: 'KB Swing' });
  const reps = swing.getByRole('textbox', { name: 'Je Runde' });
  await reps.fill('25');
  await reps.press('Enter');
  await expect(row.first()).toContainText('25 Wdh');
  await reps.fill('abc');
  await reps.press('Enter');
  await expect(reps).toHaveValue('25');
  await reps.fill('0');
  await reps.press('Enter');
  await expect(reps).toHaveValue('1');
  // Mit Escape zu, der Finger noch im Feld: das Getippte gilt.
  await reps.fill('18');
  await page.keyboard.press('Escape');
  await expect(row.first()).toContainText('18 Wdh');

  await row.nth(1).click();
  const run = page.getByRole('dialog', { name: 'Run' });
  await run.getByRole('textbox', { name: 'Je Runde' }).fill('225');
  await run.getByRole('button', { name: 'Je Runde mehr' }).click();
  await expect(run.getByRole('textbox', { name: 'Je Runde' })).toHaveValue('230');
});

test('Schema gilt auch für vorhandene Übungen und geht wieder weg, ohne zu blockieren (B-108)', async ({ page }) => {
  await fromText(page, ['# Schema', 'For Time 3 Runden:', '- 10 KB Swing', '- 400m Run']);
  const row = page.locator('[data-entry]');
  const head = page.getByRole('button', { name: /Hauptteil.*For Time/ });
  await head.click();
  const mod = page.getByRole('dialog', { name: 'Modul' });
  await mod.getByRole('button', { name: '21-15-9', exact: true }).click();
  await expect(row.first()).toContainText('21-15-9');
  await expect(row.nth(1)).toContainText('400 m');
  // Leeren und neu tippen verliert nichts; „Ohne“ nimmt es weg.
  await mod.getByRole('textbox', { name: /^Schema/ }).fill('');
  await expect(row.first()).toContainText('21-15-9');
  await mod.getByRole('button', { name: 'Ohne', exact: true }).click();
  await expect(row.first()).toContainText('15 Wdh');
  await mod.getByRole('button', { name: 'Fertig' }).click();
  await page.getByRole('button', { name: 'Rückgängig' }).click();
  await expect(row.first()).toContainText('21-15-9');
});

test('EMOM: „Im Wechsel“ erst ab zwei Übungen, „Death By“ setzt Minuten, Runden und Schema (E-255)', async ({ page }) => {
  await fromText(page, ['# Wechsel', 'EMOM x 16', '- 12 Wall Balls', '- 8 Pull-ups']);
  const mod = page.getByRole('dialog', { name: 'Modul' });
  await page.getByRole('button', { name: /Hauptteil.*EMOM/ }).click();
  await mod.getByRole('switch', { name: /Im Wechsel/ }).click();
  await expect(mod.getByText('Reihum: jede Übung 8×.')).toBeVisible();
  await mod.getByRole('button', { name: 'Fertig' }).click();
  await expect(page.getByRole('button', { name: /EMOM × 16 im Wechsel/ })).toBeVisible();

  await fromText(page, ['# Eine', 'EMOM x 10', '- 8 Pull-ups']);
  await page.getByRole('button', { name: /Hauptteil.*EMOM/ }).click();
  await expect(mod.getByRole('switch', { name: /Im Wechsel/ })).toHaveCount(0);
  await mod.getByRole('button', { name: 'Fertig' }).click();

  // Death By heißt jede Minute eine mehr, auch aus einem E2MOM im Wechsel heraus.
  await fromText(page, ['# Tod', 'E2MOM x 5 im Wechsel', '- 8 Pull-ups', '- 8 Burpees']);
  await page.getByRole('button', { name: /Hauptteil.*E2MOM × 5 im Wechsel/ }).click();
  const deathBy = mod.getByRole('button', { name: 'Death By' });
  await expect(deathBy).toHaveAttribute('aria-pressed', 'false');
  await deathBy.click();
  await expect(deathBy).toHaveAttribute('aria-pressed', 'true');
  await expect(mod.getByRole('switch', { name: /Im Wechsel/ })).toHaveAttribute('aria-checked', 'false');
  await mod.getByRole('button', { name: 'Fertig' }).click();
  await expect(page.getByRole('button', { name: /Hauptteil.*EMOM × 20 1-2-3 … 20/ })).toBeVisible();
  await expect(page.locator('[data-entry]').first()).toContainText('1-2-3 … 20 Wdh');
});

test('Speichern mit Lücke bleibt Entwurf; was fehlt, öffnet sich per Tipp (B-115, B-116)', async ({ page }) => {
  await page.goto('./#/bibliothek/workouts');
  await page.getByRole('button', { name: 'Neues Workout' }).click();
  await page.getByRole('textbox', { name: 'Name des Workouts' }).fill('Lücke');
  await page.locator('section.module .head, section.module button').first().click();
  const mod = page.getByRole('dialog', { name: 'Modul' });
  await mod.getByRole('button', { name: 'For Time', exact: true }).click();
  await mod.getByRole('button', { name: 'Fertig' }).click();
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByRole('list', { name: 'Eigene' }).getByText('Entwurf', { exact: true })).toBeVisible();

  await page.getByText('Lücke', { exact: true }).click();
  await page.getByRole('textbox', { name: 'Name des Workouts' }).fill('');
  await page.getByRole('button', { name: /^(Starten|Briefing und Start)$/ }).click();
  await page.getByRole('button', { name: 'ein Name für das Workout' }).click();
  await expect(page.getByRole('textbox', { name: 'Name des Workouts' })).toBeFocused();
  await page.getByRole('button', { name: /^Übungen im For-Time-Modul/ }).click();
  await expect(page.getByRole('dialog', { name: 'Übung hinzufügen' }).or(page.getByRole('searchbox')).first()).toBeVisible();
});

test('Modul duplizieren; ein getipptes Wort ist ein Schritt für Rückgängig (B-114)', async ({ page }) => {
  await fromText(page, ['# Kopie', 'AMRAP 12:', '- 10 KB Swing']);
  await page.getByRole('button', { name: /Hauptteil.*AMRAP/ }).click();
  await page.getByRole('dialog', { name: 'Modul' }).getByRole('button', { name: 'Duplizieren' }).click();
  await page.getByRole('dialog', { name: 'Modul' }).getByRole('button', { name: 'Fertig' }).click();
  await expect(page.locator('[data-entry]')).toHaveCount(2);
  const name = page.getByRole('textbox', { name: 'Name des Workouts' });
  await name.focus();
  await name.press('End');
  await name.pressSequentially(' von Montag');
  await expect(name).toHaveValue('Kopie von Montag');
  await page.getByRole('button', { name: 'Rückgängig' }).click();
  await expect(name).toHaveValue('Kopie');
});

test('Schritte sind nummeriert, der Übergang steht als Taste zwischen den Modulen (E-185)', async ({ page }) => {
  await fromText(page, ['# Schritte', 'Buy-in: For Time 5 Runden', '- 10 KB Swing', '- 400m Run', '', 'Tabata', '- Push Ups']);
  const first = page.locator('section.module').first();
  await expect(first.locator('.step')).toHaveText(['1', '2', '']);
  // Beim nächsten Modul beginnt die Zählung neu.
  await expect(page.locator('section.module').nth(1).locator('.step')).toHaveText(['1', '']);
  await expect(page.getByRole('button', { name: /Buy-in.*For Time · 5 Runden/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Hauptteil.*Tabata 8 × 20\/10/ })).toBeVisible();

  await page.getByRole('button', { name: 'Zwischen den Modulen: direkt weiter' }).click();
  const sheet = page.getByRole('dialog', { name: 'Zwischen den Modulen' });
  await sheet.getByRole('radio', { name: 'Pause' }).click();
  await sheet.getByRole('textbox', { name: 'Sekunden' }).fill('90');
  await sheet.getByRole('button', { name: 'Fertig' }).click();
  await expect(page.getByRole('button', { name: 'Zwischen den Modulen: Pause 1:30' })).toBeVisible();
});

test('Lange Angaben passen auf ein schmales Handy (E-185, P-12)', async ({ page }, info) => {
  test.skip(info.project.name === 'pc', 'nur schmal');
  await page.setViewportSize({ width: 320, height: 700 });
  await fromText(page, [
    '# Sehr langer Name für ein Workout mit allem drin',
    `For Time Cap 45: ${Array.from({ length: 30 }, (_, i) => 30 - i).join('-')}`,
    '- Pull-up w/ +10kg Weight Vest',
    '- 1000m Row @ 2:00/500m',
    'AMRAP in der Restzeit',
    '- 20 Double Under',
  ]);
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(wide).toBeLessThanOrEqual(0);
  await expect(page.getByRole('button', { name: /Hauptteil.*For Time 30-29-28 … 1/ })).toBeVisible();
});

test('Übungsauswahl bleibt für mehrere Übungen offen und zeigt ihre Nummern (E-186)', async ({ page }) => {
  await fromText(page, ['# Mehrere', 'AMRAP 12', '- 10 KB Swing']);
  await page.getByRole('button', { name: 'Übung', exact: true }).click();
  const pick = page.getByRole('dialog', { name: 'Übung hinzufügen' });
  await expect(pick.getByRole('button', { name: /^KB Swing/ }).first()).toContainText('1');
  await pick.getByRole('searchbox').fill('push-up');
  const push = pick.getByRole('button', { name: /^Push-up/ }).first();
  await push.click();
  await push.click();
  await expect(push).toContainText('2 · 3');
  // Viele Stellen schieben Name und Plus auch auf einem schmalen Handy nicht weg (P-12).
  const size = page.viewportSize();
  await page.setViewportSize({ width: 320, height: 700 });
  for (let i = 0; i < 12; i++) await push.click();
  await expect(push).toContainText('14×');
  expect(await pick.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
  for (let i = 0; i < 12; i++) await pick.getByRole('button', { name: 'Rückgängig' }).click();
  if (size) await page.setViewportSize(size);
  await expect(pick.getByRole('status')).toHaveText('2 hinzugefügt, zuletzt Push-up');

  // Die letzte zurücknehmen, dann ist die Auswahl weiter offen.
  await pick.getByRole('button', { name: 'Rückgängig' }).click();
  await expect(pick.getByRole('status')).toHaveText('1 hinzugefügt, zuletzt Push-up');
  await pick.getByRole('button', { name: 'Fertig' }).click();
  await expect(pick).toHaveCount(0);
  await expect(page.locator('[data-entry]')).toHaveCount(2);
});

test('Pause zwischen den Runden: einstellen, im Briefing sehen, im Timer laufen lassen (E-186)', async ({ page }) => {
  await page.clock.install();
  await fromText(page, ['# Rundenpause', '3 Runden For Time', '- 10 KB Swing']);
  await page.getByRole('button', { name: /Hauptteil.*For Time · 3 Runden/ }).click();
  const mod = page.getByRole('dialog', { name: 'Modul' });
  await mod.getByRole('switch', { name: 'Pause zwischen den Runden' }).click();
  await mod.getByRole('textbox', { name: 'Pause in Sekunden' }).fill('90');
  await mod.getByRole('button', { name: 'Fertig' }).click();
  await page.getByRole('button', { name: 'Zwischen den Runden: Pause 1:30' }).click();
  await expect(mod).toBeVisible();
  await mod.getByRole('button', { name: 'Fertig' }).click();

  await page.getByRole('button', { name: /^(Starten|Briefing und Start)$/ }).click();
  await expect(page.getByText('Zwischen den Runden: Pause 1:30')).toBeVisible();
  await page.getByRole('button', { name: 'Starten', exact: true }).click();
  await page.clock.fastForward(12_000);
  await page.getByRole('button', { name: 'Runde fertig' }).click();
  await expect(page.getByText('Pause · Gleich: Runde 2 von 3')).toBeVisible();
  await page.clock.fastForward(5_000);
  await page.getByRole('button', { name: 'Weiter', exact: true }).click();
  await expect(page.getByText('Runde 2 von 3', { exact: true })).toBeVisible();
});

test('Ziel-RPE: bei jeder Übung wählbar, Gewicht „Nach RPE“, im Timer und im Danach (E-211)', async ({ page }, info) => {
  test.skip(info.project.name === 'pc', 'Handy-Ablauf mit Blatt Eintrag');
  await page.clock.install();
  await page.goto('./#/start');
  await expect(page.getByRole('heading', { name: 'Start', level: 1 })).toBeVisible();
  await page.evaluate(
    () =>
      new Promise<void>((res, rej) => {
        const r = indexedDB.open('workout-builder');
        r.onerror = () => rej(r.error);
        r.onsuccess = () => {
          const tx = r.result.transaction('exercises', 'readwrite');
          const all = tx.objectStore('exercises');
          const g = all.get('front-squat');
          g.onsuccess = () => all.put({ ...g.result, oneRm: { kg: 80, date: '2026-01-01' } });
          tx.oncomplete = () => res();
          tx.onerror = () => rej(tx.error);
        };
      }),
  );
  await page.reload();
  await fromText(page, ['# Ziel', 'AMRAP 12', '- 8 Front Squat', '- Max Pull-up', '- 12 cal Row @ 18cal/min']);
  const row = page.locator('[data-entry]');
  const goal = page.getByRole('radiogroup', { name: 'Ziel-RPE' });
  const done = page.getByRole('button', { name: 'Fertig' });

  // Gewicht aus dem 1RM, folgt den Wdh; von Hand bleibt es stehen.
  await row.nth(0).click();
  await expect(goal.getByRole('radio', { name: 'Ohne' })).toBeChecked();
  await expect(page.getByRole('button', { name: 'Nach RPE' })).toHaveCount(0);
  await goal.getByRole('radio', { name: 'RPE 7' }).click();
  await expect(page.getByText('Am Ende ungefähr: anstrengend')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Nach RPE' })).toHaveAttribute('aria-pressed', 'true');
  await expect(
    page.getByText('Aus deinem 1RM (80 kg) für 8 Wdh, ausgeruht gerechnet. In späteren Runden fühlt es sich schwerer an.'),
  ).toBeVisible();
  await expect(row.nth(0)).toContainText('8 Wdh · 60 kg · Ziel-RPE 7');
  const reps = page.getByRole('textbox', { name: 'Je Runde' });
  await reps.fill('3');
  await reps.press('Enter');
  await expect(row.nth(0)).toContainText('3 Wdh · 70 kg · Ziel-RPE 7');
  await done.click();

  // Bei Max sagt sie, wann Schluss ist; beim Rudern löst sie das Ziel-Tempo ab.
  await row.nth(1).click();
  await goal.getByRole('radio', { name: 'RPE 8' }).click();
  await expect(page.getByText('Aufhören bei ungefähr: hart')).toBeVisible();
  await done.click();
  await expect(row.nth(1)).toContainText('Max Wdh · bis RPE 8');
  await expect(row.nth(2)).toContainText('Ziel 18 cal/min');
  await row.nth(2).click();
  await goal.getByRole('radio', { name: 'RPE 8' }).click();
  await expect(page.getByText('Tempo frei wählen, am Ende ungefähr: hart')).toBeVisible();
  await done.click();
  await expect(row.nth(2)).toContainText('Ziel-RPE 8');
  await expect(row.nth(2)).not.toContainText('cal/min');

  // „Als Text“ öffnen und unverändert übernehmen lässt „Nach RPE“ stehen.
  await page.getByRole('button', { name: 'Als Text' }).click();
  const sheet = page.getByRole('dialog', { name: 'Workout als Text' });
  await expect(sheet.getByRole('textbox')).toHaveValue(/3x Front Squat w\/ 70kg @ RPE 7/);
  await sheet.getByRole('button', { name: 'Übernehmen' }).click();
  await row.nth(0).click();
  await expect(page.getByRole('button', { name: 'Nach RPE' })).toHaveAttribute('aria-pressed', 'true');
  await done.click();

  await page.getByRole('button', { name: /^(Starten|Briefing und Start)$/ }).click();
  await expect(page.locator('.wb').nth(0)).toContainText('Front Squat · 70 kg · Ziel-RPE 7');
  await page.getByRole('button', { name: 'Starten', exact: true }).click();
  await page.clock.fastForward(12_000);
  await expect(page.getByText('Barbell · Ziel-RPE 7')).toBeVisible();
  await expect(page.getByText('Pull-up Bar · bis RPE 8')).toBeVisible();
  await page.getByRole('button', { name: 'Runde +1' }).click();
  await page.clock.fastForward(2_000);
  await page.getByRole('button', { name: 'Mehr' }).click();
  await page.getByRole('button', { name: 'Workout beenden' }).click();

  // Danach: Urteil gegen das gewählte Ziel, auch ohne Last, und kein Angebot zum Arbeitsgewicht.
  await page.getByRole('radiogroup', { name: 'RPE Front Squat' }).getByRole('radio', { name: 'RPE 9' }).click();
  await page
    .getByRole('radiogroup', { name: 'RPE Row' })
    .getByRole('radio', { name: /^RPE 8/ })
    .click();
  await expect(page.getByText('zu schwer', { exact: true })).toBeVisible();
  await expect(page.getByText('passt', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Ja' })).toHaveCount(0);
});

test('Arbeit je Runde: im Blatt Modul wählen, der Timer läuft damit (E-265)', async ({ page }, info) => {
  test.skip(info.project.name === 'pc', 'Handy-Ablauf mit Blatt Modul');
  await page.clock.install();
  await fromText(page, ['# Kürzer', '4 x 60/15', '- Max Burpee', '- Max KB Swing w/ 24kg']);
  const head = page.getByRole('button', { name: /^Hauptteil Intervalle/ });
  await head.click();
  const sheet = page.getByRole('dialog', { name: 'Modul' });
  const way = sheet.getByRole('group', { name: 'Arbeit je Runde' });
  await way.getByRole('button', { name: 'Kürzer' }).click();
  await expect(sheet.getByText('60-45 s')).toBeVisible();
  await expect(sheet.getByText('Je Stufe jede Übung einmal: 4 Runden.')).toBeVisible();
  await sheet.getByRole('group', { name: 'Stufen' }).getByRole('button', { name: 'mehr' }).click();
  await expect(sheet.getByText('60-45-30 s')).toBeVisible();
  await expect(sheet.getByText('Je Stufe jede Übung einmal: 6 Runden.')).toBeVisible();
  await sheet.getByRole('button', { name: 'Fertig' }).click();
  await expect(page.locator('main')).toContainText('Intervalle 60-45-30, Pause 15');

  await page.getByRole('button', { name: 'Starten' }).click();
  await expect(page.locator('main')).toContainText('60-45-30, Pause 15');
  await page.getByRole('button', { name: 'Starten', exact: true }).click();
  // Vorlauf 10 s, zweimal 60 s mit 15 s Pause, dann 5 s der dritten Runde mit 45 s.
  await page.clock.runFor(165_000);
  await expect(page.getByText('Runde 3 von 6')).toBeVisible();
  await expect(page.locator('.timer')).toContainText('0:40');
});

test('Gewicht je Runde: im Blatt wählen, im Editor alle sehen, im Timer das der Runde (E-262)', async ({ page }, info) => {
  test.skip(info.project.name === 'pc', 'Handy-Ablauf mit Blatt Eintrag');
  await page.clock.install();
  await fromText(page, ['# Schwerer', '3 Runden For Time', '- 5x Deadlift w/ 60kg', '- 8x Burpee']);
  const row = page.locator('[data-entry]').first();
  await row.click();
  const entry = page.getByRole('dialog', { name: 'Deadlift' });
  const way = entry.getByRole('group', { name: 'Gewicht je Runde' });
  // Ohne Ort 2,5 kg je Runde.
  await way.getByRole('button', { name: 'Schwerer' }).click();
  await expect(entry.getByText('60-62,5-65 kg')).toBeVisible();
  const by = entry.getByRole('textbox', { name: 'kg je Runde' });
  await by.fill('10');
  await by.press('Enter');
  await expect(entry.getByText('60-70-80 kg')).toBeVisible();
  await way.getByRole('button', { name: 'Leichter' }).click();
  await way.getByRole('button', { name: 'Gleich' }).click();
  await expect(by).toHaveCount(0);
  await way.getByRole('button', { name: 'Schwerer' }).click();
  await by.fill('10');
  await by.press('Enter');
  await entry.getByRole('button', { name: 'Fertig' }).click();
  await expect(row).toContainText('60-70-80 kg');

  await page.getByRole('button', { name: 'Starten' }).click();
  await expect(page.getByRole('heading', { name: 'Ablauf' })).toBeVisible();
  await expect(page.locator('main')).toContainText('60-70-80 kg');
  await page.getByRole('button', { name: 'Starten', exact: true }).click();
  await page.clock.runFor(11_000);
  const list = page.locator('.timer li', { hasText: 'Deadlift' });
  for (const kg of ['60 kg', '70 kg', '80 kg']) {
    await expect(list).toContainText(kg);
    await page.clock.runFor(5_000);
    await page.locator('.timer button.main').click();
  }

  // „Danach“: je Runde eine Zeile, eine Korrektur gilt nur für ihre (E-262).
  await page.clock.runFor(1_000);
  await expect(page.locator('main')).toContainText('60-70-80 kg');
  await page.getByRole('button', { name: /Anpassen$/ }).click();
  await page.getByRole('button', { name: /^Gewicht Deadlift, Runde.3 weniger/ }).click();
  await expect(page.getByRole('textbox', { name: /^Gewicht Deadlift, Runde.3/ })).toHaveValue('77,5');
  await expect(page.getByRole('textbox', { name: /^Gewicht Deadlift, Runde.2/ })).toHaveValue('70');
});

test('Warm-up zählt für kein Muster; allein lässt es sich starten und zählt gar nicht (E-277, E-338)', async ({ page }, info) => {
  test.skip(info.project.name === 'pc', 'Blatt „Bilanz“ gibt es nur am Handy');
  await page.goto('./#/bibliothek/workouts');
  await page.getByRole('button', { name: 'Neues Workout' }).click();
  await page.getByRole('textbox', { name: 'Name des Workouts' }).fill('Nur warm');
  await page.getByRole('button', { name: 'Übung', exact: true }).click();
  const pick = page.getByRole('dialog', { name: 'Übung hinzufügen' });
  await pick.getByRole('button', { name: /^KB Swing/ }).click();
  await pick.getByRole('button', { name: 'Fertig' }).click();

  await page.getByRole('button', { name: /Hauptteil.*AMRAP 12:00/ }).click();
  const mod = page.getByRole('dialog', { name: 'Modul' });
  const rule = mod.getByText('Zählt zur Dauer, aber nicht zu den Mustern.');
  await expect(rule).toHaveCount(0);
  await mod.getByRole('button', { name: 'Warm-up' }).click();
  const alone = 'Nur Warm-up und Cool-down: zählt nicht für Woche und Fortschritt.';
  await expect(mod.getByText(alone)).toBeVisible();
  await expect(rule).toHaveCount(0);
  await mod.getByRole('button', { name: 'Fertig' }).click();

  await page.getByRole('button', { name: /^Bilanz/ }).click();
  const balance = page.getByRole('dialog', { name: 'Bilanz' });
  await expect(balance.getByText(alone)).toBeVisible();
  await expect(balance.getByRole('heading', { name: 'Diese Woche' })).toHaveCount(0);
  await page.goBack();

  // Mit einem weiteren Modul gilt wieder die Regel je Modul.
  await page.getByRole('button', { name: 'Modul', exact: true }).click();
  await mod.getByRole('button', { name: 'Fertig' }).click();
  await page.getByRole('button', { name: /^Warm-up/ }).click();
  await expect(rule).toBeVisible();
  await mod.getByRole('button', { name: 'Fertig' }).click();
  await page.getByRole('button', { name: /^Bilanz/ }).click();
  await expect(balance.getByText('Ohne Warm-up und Cool-down.')).toBeVisible();
  await page.goBack();
  await page.getByRole('button', { name: /^Hauptteil/ }).click();
  await mod.getByRole('button', { name: 'Entfernen' }).click();

  await page.getByRole('button', { name: 'Starten' }).click();
  await expect(page).toHaveURL(/#\/start\//);
  await expect(page.locator('.meta').getByText('zählt nicht mit')).toBeVisible();
});

test('Der Bereich folgt den Wdh, die Bilanz zählt seine Sätze (E-322, E-323)', async ({ page }, info) => {
  await page.goto('./#/bibliothek/uebung/front-squat');
  await page.getByRole('button', { name: /^1RM/ }).click();
  const oneRm = page.getByRole('dialog', { name: '1RM' });
  await oneRm.getByRole('textbox').fill('100');
  await oneRm.getByRole('button', { name: 'Übernehmen' }).click();
  await page.getByRole('button', { name: 'Übernehmen' }).click();
  await expect(page.getByRole('button', { name: /^Heavy 1–6 Wdh 85 kg/ })).toBeVisible();

  await fromText(page, ['# Schwer', '5 Runden For Time', '- 10x Front Squat', '- 12x Toes-to-Bar']);
  const row = page.locator('[data-entry]').first();
  await expect(row).toContainText(/75 kg.*Moderate/);
  await row.click();
  const sheet = page.getByRole('dialog', { name: 'Front Squat' });
  const range = (name: string) => sheet.getByRole('group', { name: 'Arbeitsgewicht' }).getByRole('button', { name, exact: true });
  const reps = sheet.getByRole('textbox', { name: 'Je Runde' });
  const set = async (n: string) => {
    await reps.fill(n);
    await reps.press('Enter');
  };
  await set('5');
  await expect(range('Heavy')).toHaveAttribute('aria-pressed', 'true');
  await expect(sheet.getByRole('textbox', { name: 'Gewicht' })).toHaveValue('85');

  // Bewusst anders gewählt: bleibt, mit Hinweis.
  await range('Light').click();
  await set('8');
  await expect(range('Light')).toHaveAttribute('aria-pressed', 'true');
  await expect(sheet.getByText('8 Wdh passen zu Moderate, nicht zu Light.')).toBeVisible();
  await sheet.getByRole('button', { name: /^Moderate nehmen/ }).click();
  // Von Hand eingetragen: Das Gewicht bleibt, der Bereich folgt.
  await sheet.getByRole('textbox', { name: 'Gewicht' }).fill('70');
  await sheet.getByRole('textbox', { name: 'Gewicht' }).press('Enter');
  await set('5');
  await expect(range('Heavy')).toHaveAttribute('aria-pressed', 'true');
  await expect(sheet.getByRole('textbox', { name: 'Gewicht' })).toHaveValue('70');
  await sheet.getByRole('button', { name: 'Fertig' }).click();
  await expect(row).toContainText(/70 kg.*Heavy/);

  if (info.project.name !== 'pc') await page.getByRole('button', { name: /^Bilanz/ }).click();
  const balance =
    info.project.name === 'pc' ? page.getByRole('complementary', { name: 'Bilanz' }) : page.getByRole('dialog', { name: 'Bilanz' });
  const family = (name: RegExp) => balance.getByRole('listitem').filter({ hasText: name });
  await expect(family(/^\s*Squat/)).toContainText(/25 Wdh\s*5 Sätze Heavy/);
  await expect(family(/^\s*Core/)).toContainText('60 Wdh');
  await expect(family(/^\s*Core/)).not.toContainText('Sätze');
  if (info.project.name === 'pc') return;
  await balance.getByRole('button', { name: 'Erklärung: So schätzt die App' }).click();
  await expect(page.getByRole('dialog', { name: 'So schätzt die App' })).toContainText('gezählt wie im Fortschritt');
});
