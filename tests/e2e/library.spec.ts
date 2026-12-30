import { DAY, loadTestData } from './places';
import { expect, type Page, putRows, test } from './test';

test('navigiert über die Leiste und filtert die Übungen (M2.1)', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'Heute', level: 1 })).toBeVisible();
  const nav = page.getByRole('navigation', { name: 'Hauptnavigation' });
  await nav.getByRole('button', { name: 'Bibliothek' }).click();
  // Zuerst die Workouts, die Übungen sind einen Tipp entfernt (E-276).
  await expect(page).toHaveURL(/#\/bibliothek\/workouts$/);
  await expect(page.getByRole('radio', { name: /^Workouts/ })).toBeChecked();
  await page.getByRole('radio', { name: /^Übungen/ }).click();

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
  await expect(page).toHaveURL(/#\/bibliothek\/workouts$/);
  await page.goBack();
  await expect(page).toHaveURL(/#\/bibliothek\/uebungen$/);
  await page.goBack();
  await expect(page).toHaveURL(/#\/bibliothek\/workouts$/);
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

  await page.getByRole('button', { name: 'Filter zurücksetzen' }).click();
  await page.goto('./#/bibliothek/workouts');
  await open.click();
  await sheet.getByRole('group', { name: 'Kategorie' }).getByRole('button', { name: 'Hybrid' }).click();
  await sheet.getByRole('button', { name: 'bis 20 min' }).click();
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

const half = (page: Page, name: 'Workouts' | 'Übungen') => page.getByRole('radio', { name: new RegExp(`^${name} · `) });
const tab = (page: Page, name: string) => page.getByRole('navigation').getByRole('button', { name, exact: true });
const pattern = (page: Page, name: string) =>
  page.getByRole('group', { name: 'Bewegungsmuster' }).getByRole('button', { name, exact: true });
const search = (page: Page) => page.getByRole('searchbox');
/** Wählt im Blatt „Filter“ und schließt es. */
async function choose(page: Page, ...names: string[]) {
  await page.getByRole('button', { name: /^Filter( · \d+)?$/ }).click();
  const sheet = page.getByRole('dialog', { name: 'Filter' });
  for (const name of names) await sheet.getByRole('button', { name, exact: true }).click();
  await sheet.getByRole('button', { name: / zeigen$/ }).click();
  await expect(sheet).toHaveCount(0);
}

const chip = (page: Page, name: string) => page.getByRole('button', { name: `${name} entfernen` });

test('Bibliothek: Muster gelten für beide Hälften, Suche und übrige Filter je Hälfte (E-276)', async ({ page }) => {
  await page.goto('./#/heute');
  await tab(page, 'Bibliothek').click();
  await pattern(page, 'Squat').click();
  await choose(page, 'bis 30 min');
  await search(page).fill('thruster');
  await expect(page.getByText(/^\d+ von \d+ Workouts mit Squat$/)).toBeVisible();

  await half(page, 'Übungen').click();
  await expect(pattern(page, 'Squat')).toHaveAttribute('aria-pressed', 'true');
  await expect(search(page)).toHaveValue('');
  await expect(chip(page, 'bis 30 min')).toHaveCount(0);
  const list = page.getByRole('list', { name: 'Übungen' });
  await expect(list).toContainText('Air Squat');
  await expect(list).not.toContainText('KB Swing');
  // Alle gewählten Muster müssen in derselben Übung stecken.
  await pattern(page, 'Push').click();
  await expect(page.getByText(/^\d+ von \d+ Übungen mit Squat \+ Push$/)).toBeVisible();
  await expect(list).toContainText('Thruster');
  await expect(list).not.toContainText('Air Squat');
  await choose(page, 'Barbell');

  await half(page, 'Workouts').click();
  await expect(pattern(page, 'Push')).toHaveAttribute('aria-pressed', 'true');
  await expect(search(page)).toHaveValue('thruster');
  await expect(chip(page, 'bis 30 min')).toBeVisible();
  await expect(chip(page, 'Barbell')).toHaveCount(0);

  // „Zurücksetzen“ leert, was man sieht, und das Gemeinsame; Barbell gehört den Übungen.
  await page.getByRole('button', { name: 'Filter zurücksetzen' }).click();
  await expect(page.getByRole('list', { name: 'The Girls' })).toBeVisible();
  await half(page, 'Übungen').click();
  await expect(pattern(page, 'Squat')).toHaveAttribute('aria-pressed', 'false');
  await expect(chip(page, 'Barbell')).toBeVisible();
});

test('Bibliothek: No Equipment gilt für beide Hälften (E-276)', async ({ page }) => {
  await page.goto('./#/bibliothek/workouts');
  await choose(page, 'No Equipment');
  await half(page, 'Übungen').click();
  const list = page.getByRole('list', { name: 'Übungen' });
  await expect(list).toContainText('Air Squat');
  await expect(list).not.toContainText('KB Swing');
  await chip(page, 'No Equipment').click();
  await expect(list).toContainText('KB Swing');
  await half(page, 'Workouts').click();
  await expect(page.getByRole('list', { name: 'The Girls' })).toBeVisible();
});

test('Bibliothek: Filter bleiben, solange man in ihr ist, und sind nach einem anderen Tab weg (E-276)', async ({ page }) => {
  await page.goto('./#/heute');
  await tab(page, 'Bibliothek').click();
  await pattern(page, 'Pull').click();
  await choose(page, 'The Girls');
  await page.getByRole('button', { name: /^Fran/ }).first().click();
  await expect(page.getByRole('heading', { name: 'Fran', level: 1 })).toBeVisible();
  await page.goBack();
  await expect(chip(page, 'The Girls')).toBeVisible();

  // Steckbrief und zurück an den Anfang des Tabs: noch in der Bibliothek.
  await half(page, 'Übungen').click();
  await page
    .getByRole('button', { name: /^Pull-up/ })
    .first()
    .click();
  await expect(page.getByRole('heading', { name: 'Pull-up', level: 1 })).toBeVisible();
  await tab(page, 'Bibliothek').click();
  await expect(half(page, 'Workouts')).toBeChecked();
  await expect(chip(page, 'The Girls')).toBeVisible();
  await expect(pattern(page, 'Pull')).toHaveAttribute('aria-pressed', 'true');

  // Start hat seine eigenen Filter.
  await tab(page, 'Start').click();
  await expect(pattern(page, 'Pull')).toHaveAttribute('aria-pressed', 'false');
  await pattern(page, 'Hinge').click();
  await tab(page, 'Bibliothek').click();
  for (const name of ['Pull', 'Hinge']) await expect(pattern(page, name)).toHaveAttribute('aria-pressed', 'false');
  await expect(chip(page, 'The Girls')).toHaveCount(0);

  // Auch über Zurück verlassen.
  await pattern(page, 'Pull').click();
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Heute', level: 1 })).toBeVisible();
  await tab(page, 'Bibliothek').click();
  await expect(pattern(page, 'Pull')).toHaveAttribute('aria-pressed', 'false');
  await half(page, 'Übungen').click();
  await expect(pattern(page, 'Pull')).toHaveAttribute('aria-pressed', 'false');
});

test('Kein vergessener Filter: Muster rechts außen steht im Bild, die leere Liste nennt die Muster (E-276)', async ({ page }) => {
  await page.goto('./#/bibliothek/workouts');
  await pattern(page, 'Core').click();
  await half(page, 'Übungen').click();
  await expect(pattern(page, 'Core')).toBeInViewport({ ratio: 1 });
  await pattern(page, 'Carry').click();
  await pattern(page, 'Jump').click();
  await expect(page.getByText(/^Keine Übung mit Core \+ Carry \+ Jump passt\. Filter lockern oder anders suchen\.$/)).toBeVisible();
  await page.getByRole('button', { name: 'Filter zurücksetzen' }).click();
  await expect(page.getByRole('list', { name: 'Übungen' })).toContainText('KB Swing');
});

test('Push und Pull nach Richtung: eigene Zeile, Übungen eine, Workouts beide (E-283)', async ({ page }) => {
  await page.goto('./#/bibliothek/uebungen');
  const list = page.getByRole('list', { name: 'Übungen' });
  const way = (family: string, name: string) => page.getByRole('group', { name: family, exact: true }).getByRole('button', { name });
  await expect(way('Pull', 'Vertikal')).toHaveCount(0);
  await pattern(page, 'Pull').click();
  await expect(list).toContainText('Ring Row');
  await way('Pull', 'Vertikal').click();
  await expect(page.getByText(/^\d+ von \d+ Übungen mit Pull vertikal$/)).toBeVisible();
  await expect(list).toContainText('Pull-up');
  await expect(list).not.toContainText('Ring Row');
  // Die andere antippen wechselt.
  await way('Pull', 'Horizontal').click();
  await expect(way('Pull', 'Vertikal')).toHaveAttribute('aria-pressed', 'false');
  await expect(list).toContainText('Ring Row');

  await half(page, 'Workouts').click();
  await expect(way('Pull', 'Horizontal')).toHaveAttribute('aria-pressed', 'true');
  await way('Pull', 'Vertikal').click();
  await expect(page.getByText(/mit Pull horizontal \+ Pull vertikal/)).toBeVisible();
  await half(page, 'Übungen').click();
  await expect(page.getByText(/^\d+ von \d+ Übungen mit Pull$/)).toBeVisible();

  // Mit dem Muster geht auch seine Richtung.
  await pattern(page, 'Pull').click();
  await pattern(page, 'Pull').click();
  await expect(way('Pull', 'Horizontal')).toHaveAttribute('aria-pressed', 'false');
  await expect(way('Pull', 'Vertikal')).toHaveAttribute('aria-pressed', 'false');
});

test('Übungsauswahl im Editor beginnt ohne Filter und ändert die der Bibliothek nicht (E-276)', async ({ page }) => {
  await page.goto('./#/bibliothek/workouts');
  await pattern(page, 'Squat').click();
  await page.getByRole('button', { name: 'Neues Workout' }).click();
  await page.getByRole('textbox', { name: 'Name des Workouts' }).fill('Filter Test');
  await page.getByRole('button', { name: 'Übung', exact: true }).click();
  const sheet = page.getByRole('dialog', { name: 'Übung hinzufügen' });
  const chips = sheet.getByRole('group', { name: 'Bewegungsmuster' });
  await expect(chips.getByRole('button', { name: 'Squat' })).toHaveAttribute('aria-pressed', 'false');
  await chips.getByRole('button', { name: 'Hinge' }).click();
  await sheet.getByRole('button', { name: /^KB Swing/ }).click();
  await expect(chips.getByRole('button', { name: 'Hinge' })).toHaveAttribute('aria-pressed', 'true');
  await sheet.getByRole('button', { name: 'Fertig' }).click();
  await page.getByRole('button', { name: 'Zurück' }).click();
  await expect(pattern(page, 'Squat')).toHaveAttribute('aria-pressed', 'true');
  await expect(pattern(page, 'Hinge')).toHaveAttribute('aria-pressed', 'false');
});

test('Hat ein Workout mehr Muster, als in der Zeile stehen, sagt „+2“ wie viele, überall gleich (E-327)', async ({ page }) => {
  await loadTestData(page);
  const main = page.getByRole('main');
  await page.goto('./#/bibliothek/workouts');
  const row = main.getByRole('button', { name: /^Tabata-Quartett/ });
  await expect(row).toContainText('Squat · Push · Core +2');
  await expect(main.getByRole('button', { name: /^Montagsmotor/ })).toContainText('Hinge · Push · Jump · AMRAP');
  await row.click();
  await expect(main).toContainText('Squat · Push · Core · Lunge +1');

  await page.goto('./#/heute');
  await expect(main).toContainText('Hinge · Pull · Squat +1');
  await page.goto(`./#/kalender/${DAY}`);
  await expect(main.getByRole('button', { name: /^Kettlebell-Karussell/ })).toContainText('Hinge · Pull · Squat +1');
  await page.goto(`./#/kalender/${DAY}/verlauf`);
  await expect(main.getByRole('button', { name: /Tabata-Quartett/ }).first()).toContainText('Squat · Push · Core +2');
});
