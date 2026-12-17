import { expect, test } from '@playwright/test';

test('Workout bauen: Name, Übung, Modul, Rückgängig, Check, Starten, Fortsetzen (M2.4)', async ({ page }) => {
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
  await expect(page.getByText('Hauptteil · AMRAP')).toBeVisible();
  await expect(page.getByRole('list', { name: 'Übungen dieser Runde' })).toContainText('15 KB Swing');

  // Eigene Workouts lassen sich nach einem Neuladen fortsetzen (P-11).
  await page.goto('./#/start');
  await page.reload();
  await expect(page.getByText('Workout läuft noch')).toBeVisible();
  await page.getByRole('button', { name: 'Fortsetzen' }).click();
  await expect(page.getByText('Hauptteil · AMRAP')).toBeVisible();
});

test('Beispiel als Kopie bearbeiten und speichern landet unter „Eigene“', async ({ page }) => {
  await page.goto('./#/bibliothek/workouts');
  await page.getByRole('button', { name: 'KB Hinge & Push als Kopie bearbeiten' }).click();
  await expect(page.getByRole('textbox', { name: 'Name des Workouts' })).toHaveValue('KB Hinge & Push (Kopie)');
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByRole('heading', { name: 'Eigene' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'KB Hinge & Push (Kopie) starten' })).toBeVisible();
  // Auf „Start“ stehen gespeicherte eigene Workouts mit dabei.
  await page.goto('./#/start');
  await expect(page.getByRole('button', { name: 'KB Hinge & Push (Kopie) starten' })).toBeVisible();
});

test('Briefing eines Beispiels: Ablauf, Zeiten, Bereitlegen abhaken, Kopie anpassen', async ({ page }) => {
  await page.goto('./#/start');
  await page.getByRole('button', { name: '21-15-9 & Swing-Finisher starten' }).click();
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
  // Bilanz je Muster und Bereich als Blatt.
  await page.getByRole('button', { name: 'Bilanz ansehen' }).click();
  await expect(page.getByRole('dialog', { name: 'Bilanz' })).toContainText('Hinge');
  await expect(page.getByRole('dialog', { name: 'Bilanz' })).toContainText('Bereitlegen');
});
