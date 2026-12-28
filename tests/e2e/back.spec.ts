import { expect, type Page, test } from './test';

// Zurück schließt immer nur den letzten Schritt, in der ganzen App (E-190, B-125, P-30).
// `goBack` ist die Zurück-Taste bzw. -Geste des Handys; der Pfeil in der App tut dasselbe.
const name = (page: Page) => page.getByRole('textbox', { name: 'Name des Workouts' });
const workoutList = (page: Page) => page.getByRole('heading', { name: 'Bibliothek', level: 1 });
const tab = (page: Page, name: string) => page.getByRole('navigation').getByRole('button', { name, exact: true });
const pickSheet = (page: Page) => page.getByRole('dialog', { name: 'Übung hinzufügen' });

async function openSample(page: Page) {
  await page.goto('./#/bibliothek/workouts');
  await page.getByText('KB Hinge & Push', { exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Ablauf' })).toBeVisible();
}

async function newWorkout(page: Page, title: string) {
  await page.getByRole('button', { name: 'Neues Workout' }).click();
  await name(page).fill(title);
  await page.getByRole('button', { name: 'Übung', exact: true }).click();
  await pickSheet(page)
    .getByRole('button', { name: /^KB Swing/ })
    .click();
  await pickSheet(page).getByRole('button', { name: 'Fertig' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
}

test('Bibliothek, Workout, Anpassen, Modul: Zurück schließt Schritt für Schritt (B-125)', async ({ page }) => {
  await openSample(page);
  await page.getByRole('button', { name: 'Anpassen' }).click();
  await expect(name(page)).toHaveValue('KB Hinge & Push (Kopie)');
  await page
    .getByRole('button', { name: /^Buy-in/ })
    .first()
    .click();
  await expect(page.getByRole('dialog', { name: 'Modul' })).toBeVisible();

  await page.goBack();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(name(page)).toBeVisible();
  await page.locator('[data-entry]').first().click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(name(page)).toBeVisible();

  await page.goBack();
  await expect(page.getByRole('heading', { name: 'KB Hinge & Push', exact: true })).toBeVisible();
  await page.goBack();
  await expect(workoutList(page)).toBeVisible();
  // Nur angesehen: Die unveränderte Kopie bleibt nicht liegen (P-20).
  await expect(page.getByText('KB Hinge & Push (Kopie)', { exact: true })).toHaveCount(0);
});

test('Eine geänderte Kopie bleibt bei Zurück als Entwurf; der Pfeil in der App geht dieselben Schritte', async ({ page }) => {
  await openSample(page);
  await page.getByRole('button', { name: 'Anpassen' }).click();
  await name(page).fill('Meine Fassung');
  await page.getByRole('button', { name: 'Zurück' }).click();
  await expect(page.getByRole('heading', { name: 'KB Hinge & Push', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Zurück' }).click();
  await expect(workoutList(page)).toBeVisible();
  await expect(page.getByText('Meine Fassung', { exact: true })).toBeVisible();
});

test('Ein Blatt, das man in der App schließt, zählt nicht mehr als Schritt', async ({ page }) => {
  await page.goto('./#/bibliothek/workouts');
  await newWorkout(page, 'Zurück Test');
  await page.locator('[data-entry]').first().click();
  await page.getByRole('dialog').getByRole('button', { name: 'Fertig' }).click();
  await page.locator('[data-entry]').first().click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.goBack();
  await expect(page.getByText('Zurück Test', { exact: true })).toBeVisible();
  // Vor öffnet kein leeres Blatt: Der Editor steht da, und Zurück führt wieder in die Liste.
  await page.goForward();
  await expect(name(page)).toHaveValue('Zurück Test');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.goBack();
  await expect(workoutList(page)).toBeVisible();
});

test('Blatt über Blatt: Zurück und Escape schließen nur das oberste', async ({ page }) => {
  await page.goto('./#/bibliothek/workouts');
  await newWorkout(page, 'Zurück Filter');
  await page.getByRole('button', { name: 'Übung', exact: true }).click();
  const filter = page.getByRole('dialog', { name: 'Filter' });
  for (const close of [() => page.goBack(), () => page.keyboard.press('Escape')]) {
    await pickSheet(page).getByRole('button', { name: 'Filter' }).click();
    await expect(filter).toBeVisible();
    await close();
    await expect(filter).toHaveCount(0);
    await expect(pickSheet(page)).toBeVisible();
  }
  await page.goBack();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(name(page)).toBeVisible();
});

test('Editor, Briefing, Anpassen: Zurück geht durch jede Seite; Neuladen mit offenem Blatt stört nicht', async ({ page }) => {
  await page.goto('./#/bibliothek/workouts');
  await newWorkout(page, 'Zurück Kette');
  await page.getByRole('button', { name: /^(Starten|Briefing und Start)$/ }).click();
  await expect(page.getByRole('heading', { name: 'Ablauf' })).toBeVisible();
  await page.getByRole('button', { name: 'Anpassen' }).click();
  await page.getByRole('button', { name: /^Hauptteil/ }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.reload();
  await expect(name(page)).toHaveValue('Zurück Kette');
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Ablauf' })).toBeVisible();
  await page.goBack();
  await expect(name(page)).toBeVisible();
  await page.goBack();
  await expect(workoutList(page)).toBeVisible();
});

test('Gelöschtes Workout: Zurück führt auf keine seiner Seiten (P-13)', async ({ page }) => {
  await page.goto('./#/heute');
  await page.getByRole('button', { name: 'Bibliothek' }).click();
  await newWorkout(page, 'Zurück Löschen');
  await page.getByRole('button', { name: 'Speichern' }).click();
  await page.getByText('Zurück Löschen', { exact: true }).click();
  await page.getByRole('button', { name: 'Anpassen' }).click();
  await page.getByRole('button', { name: 'Workout löschen' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Löschen' }).click();
  await expect(workoutList(page)).toBeVisible();
  await expect(page.getByText('Zurück Löschen', { exact: true })).toHaveCount(0);
  await page.goBack();
  await expect(page).toHaveURL(/#\/heute$/);
});

test('Kalender: Monat und Verlauf sind Schritte, ein anderer Tag nicht', async ({ page }) => {
  await page.goto('./#/kalender/2026-12-16');
  await page.getByRole('group', { name: 'Tage' }).getByRole('button').nth(3).click();
  await expect(page).toHaveURL(/#\/kalender\/2026-12-17$/);
  await page.getByRole('radio', { name: 'Monat' }).click();
  await expect(page).toHaveURL(/monat$/);
  await page.getByRole('radio', { name: 'Verlauf' }).click();
  await expect(page).toHaveURL(/verlauf$/);
  await page.goBack();
  await expect(page).toHaveURL(/monat$/);
  await page.goBack();
  await expect(page).toHaveURL(/#\/kalender\/2026-12-17$/);
});

test('Neuer Ort: Zurück führt in die Liste, nicht ins Blatt', async ({ page }) => {
  await page.goto('./#/profil');
  await page.getByRole('button', { name: /Orte und Equipment/ }).click();
  await page.getByRole('button', { name: 'Ort anlegen' }).click();
  await page.getByRole('dialog').getByRole('textbox').fill('Garage');
  await page.getByRole('dialog').getByRole('button', { name: 'Übernehmen' }).click();
  await expect(page.getByRole('heading', { name: 'Garage', level: 1 })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Orte und Equipment', level: 1 })).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Profil', level: 1 })).toBeVisible();
});

test('Timer: Zurück öffnet das Menü statt das Workout zu verlassen; in Danach fragt es nach (P-11)', async ({ page }) => {
  await page.clock.install();
  await openSample(page);
  await page.getByRole('button', { name: 'Starten', exact: true }).click();
  await page.clock.fastForward(12_000);
  const menu = page.getByRole('dialog', { name: 'Mehr' });
  await page.goBack();
  await expect(menu).toBeVisible();
  await page.goBack();
  await expect(menu).toHaveCount(0);
  await expect(page.getByText('Buy-in · Tabata 8 × 20/10')).toBeVisible();
  // Auch oft hintereinander, ohne dazwischen zu tippen.
  for (let i = 0; i < 3; i++) {
    await page.goBack();
    await expect(menu).toBeVisible();
    await page.goBack();
    await expect(menu).toHaveCount(0);
  }
  await expect(page).toHaveURL(/#\/start\//);
  await page.goBack();
  await expect(menu).toBeVisible();
  await page.getByRole('button', { name: 'Workout beenden' }).click();
  await expect(page.getByRole('heading', { name: 'Geschafft' })).toBeVisible();

  const ask = page.getByRole('dialog', { name: 'Ergebnis verwerfen?' });
  await page.goBack();
  await expect(ask).toBeVisible();
  await ask.getByRole('button', { name: 'Abbrechen' }).click();
  await expect(page.getByRole('heading', { name: 'Geschafft' })).toBeVisible();
  await page.goBack();
  await ask.getByRole('button', { name: 'Verwerfen' }).click();
  // Nach dem Workout auf die Seite vor dem Briefing (E-148); von dort ist kein Rest des Timers übrig.
  await expect(workoutList(page)).toBeVisible();
  await tab(page, 'Profil').click();
  await page.goBack();
  await expect(page).toHaveURL(/#\/heute$/);
});

test('Tabs der Leiste sind kein Schritt: Zurück bleibt im Tab, dann Heute (E-223)', async ({ page }) => {
  await page.goto('./#/heute');
  await expect(tab(page, 'Heute')).toBeVisible();
  const start = await page.evaluate(() => history.length);
  await tab(page, 'Bibliothek').click();
  await page.getByRole('radio', { name: /^Übungen/ }).click();
  await page
    .getByRole('button', { name: /^Wall Ball/ })
    .first()
    .click();
  await expect(page.getByRole('heading', { name: 'Wall Ball', level: 1 })).toBeVisible();
  await tab(page, 'Profil').click();
  await expect(page).toHaveURL(/#\/profil$/);
  await tab(page, 'Kalender').click();
  await expect(page).toHaveURL(/#\/kalender$/);
  await page.getByRole('radio', { name: 'Monat' }).click();
  await expect(page).toHaveURL(/monat$/);

  await page.goBack();
  await expect(page).toHaveURL(/#\/kalender$/);
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Heute', level: 1 })).toBeVisible();
  await expect(page).toHaveURL(/#\/heute$/);
  // Beim Wechseln wächst die Geschichte nicht: Vor Heute liegt nur, was vor der App war.
  for (const name of ['Bibliothek', 'Start', 'Kalender', 'Profil', 'Heute'] as const) {
    await tab(page, name).click();
    await expect(tab(page, name)).toHaveAttribute('aria-current', 'page');
  }
  expect(await page.evaluate(() => history.state.pages)).toEqual([]);
  expect(await page.evaluate(() => history.length)).toBeLessThanOrEqual(start + 2);
});

test('Der offene Tab führt an seinen Anfang und nach oben (E-223)', async ({ page }) => {
  await page.goto('./#/heute');
  await tab(page, 'Bibliothek').click();
  const wallBall = page.getByRole('button', { name: /^Wall Ball/ }).first();
  await page.getByRole('radio', { name: /^Übungen/ }).click();
  await wallBall.click();
  await expect(page.getByRole('heading', { name: 'Wall Ball', level: 1 })).toBeVisible();
  await tab(page, 'Bibliothek').click();
  await expect(workoutList(page)).toBeVisible();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  await page.getByRole('button', { name: /^Murph/ }).scrollIntoViewIfNeeded();
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(300);
  await tab(page, 'Bibliothek').click();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  await page.goBack();
  await expect(page).toHaveURL(/#\/heute$/);
});

test('Link in einen Tab geöffnet: Nach einem Wechsel liegt auch dort Heute darunter (E-223)', async ({ page }) => {
  await page.goto('./#/bibliothek/workouts');
  await page.getByRole('radio', { name: /^Übungen/ }).click();
  await expect(page).toHaveURL(/uebungen$/);
  await tab(page, 'Profil').click();
  await expect(page.getByRole('heading', { name: 'Profil', level: 1 })).toBeVisible();
  await expect(page).toHaveURL(/#\/profil$/);
  await page.reload();
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Heute', level: 1 })).toBeVisible();
});

test('Was man auf einer Seite antippt, bleibt ein Schritt, auch in einen anderen Tab (E-223)', async ({ page }) => {
  await page.goto('./#/heute');
  await page.getByRole('button', { name: 'Alle Workouts' }).click();
  await expect(page).toHaveURL(/#\/start$/);
  await page.getByRole('button', { name: /Cindy/ }).first().click();
  await page.goBack();
  await expect(page).toHaveURL(/#\/start$/);
  await page.goBack();
  await expect(page).toHaveURL(/#\/heute$/);
});
