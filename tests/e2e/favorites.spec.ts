// „Favoriten“ (E-279), Sätze aus docs/spezifikation/bibliothek.md.
import { hold } from './finger';
import { expect, type Page, test } from './test';

const row = (page: Page, name: string) => page.getByRole('main').getByRole('button', { name: new RegExp(`^${name}`) });
const mark = (page: Page, name: string) => page.getByRole('button', { name: `Favorit: ${name}`, exact: true });
/** Lange drücken und „hinzufügen“ bzw. „entfernen“ wählen (E-306). */
async function toggle(page: Page, name: string, how: 'hinzufügen' | 'entfernen') {
  await hold(page, row(page, name));
  await page
    .getByRole('dialog', { name, exact: true })
    .getByRole('button', { name: new RegExp(`Favoriten ${how}$`) })
    .click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
}
const mine = (page: Page) => page.getByRole('list', { name: /^Favoriten · / });
const others = (page: Page) => page.getByRole('list', { name: /^Weitere Übungen · / });

async function markSwingAndSquat(page: Page) {
  await page.goto('./#/bibliothek/uebungen');
  await expect(page.getByRole('list', { name: 'Übungen', exact: true })).toContainText('KB Swing');
  for (const name of ['KB Swing', 'Air Squat']) {
    await toggle(page, name, 'hinzufügen');
    await expect(mine(page)).toContainText(name);
  }
}

test('Lange drücken macht eine Übung zum Favoriten: oben, nirgends doppelt, bleibt nach dem Neuladen', async ({ page }) => {
  await markSwingAndSquat(page);
  await expect(page.getByRole('heading', { name: 'Favoriten · 2' })).toBeVisible();
  await expect(mine(page).getByRole('listitem')).toContainText(['Air Squat', 'KB Swing']);
  await expect(row(page, 'KB Swing')).toHaveCount(1);
  // Kein Lesezeichen in den Zeilen, die Überschrift sagt es schon.
  await expect(page.getByRole('button', { name: /^Favorit:/ })).toHaveCount(0);
  await page.reload();
  await expect(mine(page).getByRole('listitem')).toHaveCount(2);
  await expect(others(page)).toContainText('Thruster');
});

test('Herausnehmen lässt sich rückgängig machen; ohne Favoriten bleibt eine Liste ohne Überschriften', async ({ page }) => {
  await markSwingAndSquat(page);
  await toggle(page, 'KB Swing', 'entfernen');
  await expect(page.getByRole('heading', { name: 'Favoriten · 1' })).toBeVisible();
  await expect(page.getByText('KB Swing ist kein Favorit mehr')).toBeVisible();
  await page.getByRole('button', { name: 'Rückgängig' }).click();
  await expect(page.getByRole('heading', { name: 'Favoriten · 2' })).toBeVisible();
  await page.getByRole('searchbox', { name: 'Übung suchen' }).fill('thruster');
  await expect(page.getByRole('list', { name: 'Übungen', exact: true })).toContainText('KB Thruster');
  await expect(page.getByRole('heading', { name: /Übungen · / })).toHaveCount(0);
});

test('Hinweis nach jedem Wechsel, mit „Rückgängig“ (E-314)', async ({ page }) => {
  await page.goto('./#/bibliothek/uebungen');
  await toggle(page, 'KB Swing', 'hinzufügen');
  await expect(page.getByText('KB Swing ist jetzt Favorit')).toBeVisible();
  await page.goto('./#/bibliothek/uebung/deadlift');
  await mark(page, 'Deadlift').click();
  await expect(page.getByText('Deadlift ist jetzt Favorit')).toBeVisible();
  // Gleich wieder heraus: Die Leiste sagt den neuen Stand, nicht den alten.
  await mark(page, 'Deadlift').click();
  await expect(page.getByText('Deadlift ist kein Favorit mehr')).toBeVisible();
  await expect(page.getByText('ist jetzt Favorit')).toHaveCount(0);
  await page.getByRole('button', { name: 'Rückgängig' }).click();
  await expect(mark(page, 'Deadlift')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: 'Rückgängig' })).toHaveCount(0);
});

test('Tastatur: Nach dem Hinzufügen geht es bei der nächsten Zeile weiter', async ({ page }) => {
  await markSwingAndSquat(page);
  const byKey = async (name: string) => {
    await row(page, name).focus();
    await row(page, name).dispatchEvent('contextmenu');
    await page
      .getByRole('dialog')
      .getByRole('button', { name: /Favoriten/ })
      .press('Enter');
  };
  await byKey('Back Squat');
  await expect(mine(page)).toContainText('Back Squat');
  await expect(row(page, 'Bar Facing Burpee')).toBeFocused();
  // Auch wenn mit der letzten der ganze Teil verschwindet (B-255).
  await page.getByRole('searchbox', { name: 'Übung suchen' }).fill('swing');
  await expect(mine(page).getByRole('listitem')).toHaveCount(1);
  await byKey('KB Swing');
  await expect(mine(page)).toHaveCount(0);
  await expect(row(page, 'American KB Swing')).toBeFocused();
});

test('Lesezeichen im Steckbrief gilt auch in der Übungsauswahl des Editors', async ({ page }) => {
  await page.goto('./#/bibliothek/uebung/deadlift');
  await expect(mark(page, 'Deadlift')).toHaveAttribute('aria-pressed', 'false');
  await mark(page, 'Deadlift').click();
  await expect(mark(page, 'Deadlift')).toHaveAttribute('aria-pressed', 'true');
  await page.goto('./#/bibliothek/workouts');
  await page.getByRole('button', { name: 'Neues Workout' }).click();
  await page.getByRole('button', { name: 'Übung', exact: true }).first().click();
  const sheet = page.getByRole('dialog', { name: 'Übung hinzufügen' });
  await expect(sheet.getByRole('list', { name: 'Favoriten · 1' })).toContainText('Deadlift');
  // Dort fügt Antippen ein, Favoriten wählt man nur in der Bibliothek.
  await expect(sheet.getByRole('button', { name: /^Favorit:/ })).toHaveCount(0);
  await sheet.getByRole('button', { name: /^Deadlift/ }).click();
  await expect(sheet.getByRole('status')).toContainText('Deadlift');
});

test('Filter „Sammlung“ zeigt nur Favoriten und fehlt, solange es keine gibt', async ({ page }) => {
  await page.goto('./#/bibliothek/uebungen');
  await expect(page.getByRole('list', { name: 'Übungen', exact: true })).toContainText('KB Swing');
  await page.getByRole('button', { name: 'Filter', exact: true }).click();
  const sheet = page.getByRole('dialog', { name: 'Filter' });
  await expect(sheet.getByRole('group', { name: 'Body Focus' })).toBeVisible();
  await expect(sheet.getByRole('group', { name: 'Sammlung' })).toHaveCount(0);
  await sheet.getByRole('button', { name: /Übungen zeigen$/ }).click();
  await toggle(page, 'KB Swing', 'hinzufügen');
  await toggle(page, 'Air Squat', 'hinzufügen');
  await expect(mine(page).getByRole('listitem')).toHaveCount(2);
  await page.getByRole('button', { name: 'Filter', exact: true }).click();
  await sheet.getByRole('group', { name: 'Sammlung' }).getByRole('button', { name: 'Favoriten' }).click();
  await sheet.getByRole('button', { name: '2 Übungen zeigen' }).click();
  await expect(others(page)).toHaveCount(0);
  await expect(page.getByText(/^2 von \d+ Übungen$/)).toBeVisible();
  await page.getByRole('button', { name: 'Favoriten entfernen' }).click();
  await expect(others(page)).toBeVisible();
});
