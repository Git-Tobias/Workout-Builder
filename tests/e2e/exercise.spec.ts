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

test('Tempi: Standard eigens wählbar, Details zeigen ihn, ein Strecken-Tempo ersetzt das andere (E-159, E-160)', async ({ page }) => {
  await page.goto('./#/bibliothek/uebung/row');
  await expect(page.getByText('Cal/min · Standard, Split /500 m')).toBeVisible();
  await page.getByRole('button', { name: 'Bearbeiten' }).click();
  await page.getByRole('radio', { name: 'Split /500 m' }).click();
  await page.getByRole('button', { name: 'Speichern' }).first().click();
  await expect(page.getByText('Split /500 m · Standard, Cal/min')).toBeVisible();
  // Tempo bleibt je Einheit erhalten.
  await expect(page.getByRole('button', { name: 'Meter 2:23 /500 m' })).toBeVisible();
  await page.getByRole('button', { name: 'Bearbeiten' }).click();
  await page.getByRole('button', { name: 'Pace /km' }).click();
  await expect(page.getByRole('button', { name: 'Split /500 m' })).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('button', { name: 'Cal/min' }).click();
  await page.getByRole('button', { name: 'Pace /km' }).click();
  await expect(page.getByText('Nur Zeit')).toBeVisible();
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
  const sw = page.getByRole('switch', { name: 'In Meine Übungen' });
  await expect(sw).toHaveAttribute('aria-checked', 'false');
  await sw.click();
  await expect(sw).toHaveAttribute('aria-checked', 'true');
  await page.getByRole('button', { name: 'Zurück' }).click();
  await page.getByRole('button', { name: 'Meine Übungen' }).click();
  await expect(page.getByRole('list', { name: 'Übungen' })).toContainText('Thruster');
});
