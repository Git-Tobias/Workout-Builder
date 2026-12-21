import { expect, test } from '@playwright/test';

test('Steckbrief: ansehen, bearbeiten, zurücksetzen (M2.2)', async ({ page }) => {
  await page.goto('./#/bibliothek/uebungen');
  await page.getByRole('button', { name: /^KB Swing/ }).click();
  await expect(page.getByRole('heading', { name: 'KB Swing', level: 1 })).toBeVisible();
  await expect(page.getByText('Kettlebell · beidseitig')).toBeVisible();
  await expect(page.getByText('Core × 0,5')).toBeVisible();

  await page.getByRole('button', { name: 'Bearbeiten' }).click();
  await expect(page.getByRole('navigation', { name: 'Hauptnavigation' })).toHaveCount(0);
  await expect(page.getByText('Mit Arbeitsgewichten')).toHaveCount(0);
  await page.getByLabel(/^Hinweis/).fill('Glocke auf Brusthöhe');
  await page.getByRole('button', { name: 'Speichern' }).first().click();

  await expect(page.getByRole('heading', { name: 'KB Swing', level: 1 })).toBeVisible();
  await expect(page.getByText('Glocke auf Brusthöhe')).toBeVisible();
  await expect(page.getByText(/geändert/)).toBeVisible();

  // Bleibt nach Neuladen, lässt sich auf Standard zurücksetzen.
  await page.reload();
  await expect(page.getByText('Glocke auf Brusthöhe')).toBeVisible();
  await page.getByRole('button', { name: 'Bearbeiten' }).click();
  await page.getByRole('button', { name: 'Auf Standard zurücksetzen' }).click();
  await page.getByRole('button', { name: 'Ja' }).click();
  await page.getByRole('button', { name: 'Speichern' }).first().click();
  await expect(page.getByText('Glocke auf Brusthöhe')).toHaveCount(0);
  await expect(page.getByText(/geändert/)).toHaveCount(0);
});

test('Einheiten und Tempo: je Einheit höchstens eins, das erste ist im Editor vorgewählt (E-160, E-169)', async ({ page }) => {
  await page.goto('./#/bibliothek/uebung/row');
  await expect(page.getByText('Kalorien · Meter · Zeit')).toBeVisible();
  await page.getByRole('button', { name: 'Bearbeiten' }).click();
  await page.getByRole('radio', { name: 'Meter' }).click();
  await page.getByRole('button', { name: 'Speichern' }).first().click();
  await expect(page.getByText('Meter · Kalorien · Zeit')).toBeVisible();
  // Tempo bleibt je Einheit erhalten, auch wenn die Schreibweise wechselt: 18 cal/min = 1080 cal/h.
  await expect(page.getByRole('button', { name: 'Meter 2:23 min/500 m' })).toBeVisible();
  await page.getByRole('button', { name: 'Bearbeiten' }).click();
  await page.getByRole('button', { name: 'cal/h' }).click();
  await expect(page.getByRole('button', { name: 'cal/min' })).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('button', { name: 'min/km' }).click();
  await expect(page.getByRole('button', { name: 'min/500 m' })).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('button', { name: 'Speichern' }).first().click();
  await expect(page.getByRole('button', { name: 'Kalorien 1.080 cal/h' })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Meter 4:46 min\/km/ })).toBeVisible();
});

test('Tags: oben im Steckbrief, Body Focus änderbar, Filter in Übungen und Workouts (E-169)', async ({ page }) => {
  await page.goto('./#/bibliothek/uebung/kb-swing');
  const tags = page.getByRole('list', { name: 'Tags' });
  await expect(tags.getByRole('listitem')).toHaveText(['Hinge', 'Core × 0,5', 'Lower', 'Kettlebell']);
  await page.getByRole('button', { name: 'Bearbeiten' }).click();
  await page.getByRole('group', { name: 'Body Focus' }).getByRole('button', { name: 'Full' }).click();
  await page.getByRole('button', { name: 'Speichern' }).first().click();
  await expect(tags.getByRole('listitem')).toHaveText(['Hinge', 'Core × 0,5', 'Full', 'Kettlebell']);

  await page.goto('./#/bibliothek/uebungen');
  const pick = async (category: string, tag: string) => {
    await page.getByRole('button', { name: category, exact: true }).click();
    const sheet = page.getByRole('dialog', { name: category });
    await sheet.getByRole('button', { name: tag }).click();
    await sheet.getByRole('button', { name: 'Fertig' }).click();
  };
  await pick('Body Focus', 'Full');
  await pick('Equipment', 'Kettlebell');
  const list = page.getByRole('list', { name: 'Übungen' });
  await expect(list).toContainText('KB Swing');
  await expect(list).not.toContainText('Goblet Squat');
  await expect(page.getByRole('button', { name: 'Body Focus: Full' })).toHaveAttribute('aria-pressed', 'true');

  await page.goto('./#/bibliothek/workouts');
  await pick('Equipment', 'Barbell');
  const hits = page.getByRole('list', { name: 'Workout suchen' });
  await expect(hits).toContainText('Fran');
  await expect(hits).not.toContainText('Cindy');
});

test('Einseitig: im Steckbrief ohne Ablauf, im Editor je Eintrag wählbar (E-169)', async ({ page }, info) => {
  test.skip(info.project.name === 'pc', 'Handy-Ablauf mit Blatt Eintrag');
  await page.goto('./#/bibliothek/uebung/goblet-squat/bearbeiten');
  await page.getByRole('switch', { name: 'Einseitig' }).click();
  await expect(page.getByText('nacheinander')).toHaveCount(0);
  await page.getByRole('button', { name: 'Speichern' }).first().click();
  await expect(page.getByText('Kettlebell · einseitig')).toBeVisible();

  await page.goto('./#/bibliothek/workouts');
  await page.getByRole('button', { name: 'Neues Workout' }).click();
  await page.getByRole('button', { name: 'Als Text' }).click();
  const text = page.getByRole('dialog', { name: 'Workout als Text' });
  await text.getByRole('textbox').fill(['# Seiten', 'For Time:', '- 10 Goblet Squat'].join('\n'));
  await text.getByRole('button', { name: 'Übernehmen' }).click();
  await page.locator('[data-entry]').first().click();
  const entry = page.getByRole('dialog', { name: 'Goblet Squat' });
  await expect(entry.getByRole('button', { name: 'nacheinander' })).toHaveAttribute('aria-pressed', 'true');
  await entry.getByRole('button', { name: 'abwechselnd' }).click();
  await expect(entry.getByRole('button', { name: 'abwechselnd' })).toHaveAttribute('aria-pressed', 'true');
});

test('Eigene Übung anlegen, in Meine Übungen finden und löschen (M2.2)', async ({ page }) => {
  await page.goto('./#/bibliothek/uebungen');
  await page.getByRole('button', { name: 'Neue Übung' }).click();
  // Ohne Namen speichert nichts, und es steht da, warum.
  await page.getByRole('button', { name: 'Übung anlegen' }).click();
  await expect(page.getByText('Name fehlt.')).toBeVisible();
  await page.getByLabel(/^Name/).fill('KB Swing');
  await page.getByRole('button', { name: 'Übung anlegen' }).click();
  await expect(page.getByText('Diesen Namen gibt es schon.')).toBeVisible();

  await page.getByLabel(/^Name/).fill('Sandbag Clean');
  await page.getByLabel('Hauptmuster').selectOption('hinge');
  await page.getByLabel(/^Equipment/).selectOption('sandbag');
  await page.getByRole('button', { name: 'Übung anlegen' }).click();
  await expect(page.getByRole('heading', { name: 'Sandbag Clean', level: 1 })).toBeVisible();
  await expect(page.getByText('Sandbag · beidseitig · eigene Übung')).toBeVisible();

  await page.getByRole('button', { name: 'Zurück' }).click();
  await expect(page.getByRole('list', { name: 'Übungen' })).toContainText('Sandbag Clean');

  await page.getByRole('button', { name: /^Sandbag Clean/ }).click();
  await page.getByRole('button', { name: 'Bearbeiten' }).click();
  await page.getByRole('button', { name: 'Übung löschen' }).click();
  await page.getByRole('button', { name: 'Ja' }).click();
  await expect(page.getByRole('list', { name: 'Übungen' })).not.toContainText('Sandbag Clean');
});

test('„Meine Übungen“ im Steckbrief an- und abwählen (E-058)', async ({ page }) => {
  await page.goto('./#/bibliothek/uebungen');
  await page.getByRole('button', { name: 'Meine Übungen' }).click();
  await page.getByRole('button', { name: /^Thruster/ }).click();
  const mark = page.getByRole('button', { name: 'Meine Übungen' });
  await expect(mark).toHaveAttribute('aria-pressed', 'false');
  await mark.click();
  await expect(mark).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Zurück' }).click();
  await page.getByRole('button', { name: 'Meine Übungen' }).click();
  await expect(page.getByRole('list', { name: 'Übungen' })).toContainText('Thruster');
});
