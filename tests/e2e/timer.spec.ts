import { expect, type Page, test } from '@playwright/test';

/** Start-Seite → Briefing → Starten (E-103). Eine Zeile der Liste öffnet das Briefing (E-141). */
async function startWorkout(page: Page, name: string) {
  await page.getByText(name, { exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Ablauf' })).toBeVisible();
  await page.getByRole('button', { name: 'Starten', exact: true }).click();
}

test.beforeEach(async ({ page }) => {
  await page.clock.install();
  await page.goto('./#/start');
});

test('führt 21-15-9 mit Schema-Leiste und Restzeit-AMRAP', async ({ page }) => {
  await startWorkout(page, '21-15-9 & Swing-Finisher');
  await expect(page.getByText('Gleich geht’s los')).toBeVisible();
  await page.clock.fastForward(11_000);
  await expect(page.getByRole('list', { name: 'Übungen dieser Runde' })).toContainText('42 Double Under');
  await page.clock.fastForward(60_000);
  await page.getByRole('button', { name: 'Runde fertig → 15' }).click();
  await expect(page.getByRole('list', { name: 'Übungen dieser Runde' })).toContainText('30 Double Under');
  // Versehentlich getippt und zurückgenommen (E-123)
  await page.getByRole('button', { name: 'Runde fertig → 9' }).click();
  await page.getByRole('button', { name: 'Runde zurück' }).click();
  await expect(page.getByRole('list', { name: 'Übungen dieser Runde' })).toContainText('30 Double Under');
  await page.getByRole('button', { name: 'Runde fertig → 9' }).click();
  await page.getByRole('button', { name: 'Runde fertig', exact: true }).click();
  await expect(page.getByText('Finisher · AMRAP in der Restzeit')).toBeVisible();
  await page.getByRole('button', { name: 'Runde +1' }).click();
  await expect(page.getByText('Runde 2', { exact: true })).toBeVisible();
});

test('übersteht ein Neuladen und setzt fort (Autosave)', async ({ page }) => {
  await startWorkout(page, 'KB Hinge & Push');
  await page.clock.fastForward(15_000);
  await page.reload();
  await expect(page.getByText('Workout läuft noch')).toBeVisible();
  await page.getByRole('button', { name: 'Fortsetzen' }).click();
  await expect(page.getByText('Buy-in · Tabata 8 × 20/10')).toBeVisible();
});

test('pausiert mit Taste P und beendet über das Menü', async ({ page }) => {
  await startWorkout(page, 'E3MOM Pull & Core');
  await page.clock.fastForward(12_000);
  await page.keyboard.press('p');
  await expect(page.getByText('Pausiert')).toBeVisible();
  // „Weiter“ überspringt Abschnitte; nach einer Pause geht es eindeutig mit „Fortsetzen“ weiter,
  // auch für Vorleser an der runden Pause-Taste (B-037).
  await expect(page.getByRole('button', { name: 'Fortsetzen' })).toHaveCount(2);
  await expect(page.getByRole('button', { name: 'Weiter' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Mehr' }).click();
  await page.getByRole('button', { name: 'Workout beenden' }).click();
  await expect(page.getByRole('heading', { name: 'Geschafft' })).toBeVisible();
  await expect(page.getByText('vorzeitig beendet')).toBeVisible();
  // Danach (E-085, E-145): Speichern erst mit Sternen.
  await expect(page.getByRole('button', { name: 'Speichern' })).toBeDisabled();
  await page.getByRole('radiogroup', { name: 'Sterne' }).getByRole('radio', { name: '4 von 5' }).click();
  await page.getByRole('radiogroup', { name: 'Gesamt-RPE' }).getByRole('radio', { name: 'RPE 8' }).click();
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByRole('heading', { name: 'Start', level: 1 })).toBeVisible();
  // Im Verlauf (E-141): die Liste zeigt, wie oft und wann zuletzt.
  await expect(page.getByRole('listitem').filter({ hasText: 'E3MOM Pull & Core' })).toContainText('1× · heute');
});

test('verwirft ein im Vorlauf abgebrochenes Workout direkt (E-124)', async ({ page }) => {
  await startWorkout(page, 'E3MOM Pull & Core');
  await page.clock.fastForward(3_000);
  await page.getByRole('button', { name: 'Mehr' }).click();
  await page.getByRole('button', { name: 'Workout beenden' }).click();
  await expect(page.getByRole('heading', { name: 'Start', level: 1 })).toBeVisible();
  await expect(page.getByText('Workout läuft noch')).toHaveCount(0);
});

test('zeigt bei Timern ohne Übungen die Schritte, springt per Antippen und überspringt Pausen (E-124, E-127, E-131)', async ({ page }) => {
  await startWorkout(page, 'Nur Timer: Tabata');
  const steps = page.getByRole('list', { name: 'Schritte' });
  await expect(steps).toContainText('Vorbereitung');
  await expect(steps).toContainText('Work 8');
  await page.clock.fastForward(11_000 + 60_000);
  await expect(page.getByText('Runde 3 von 8')).toBeVisible();
  // Auch mit nur einem Modul: Die große Uhr zeigt nur den Abschnitt, daher die Gesamtzeit (E-129).
  await expect(page.getByText('Gesamt noch 2:49')).toBeVisible();
  await steps.getByRole('button', { name: /Work 1/ }).click();
  await expect(page.getByText('Runde 1 von 8')).toBeVisible();
  await steps.getByRole('button', { name: /Work 5/ }).click();
  await expect(page.getByText('Runde 5 von 8')).toBeVisible();
  // „Weiter“ in der Pause überspringt nur die Pause, nicht das Workout (Tobis Test 17.12., E-131).
  await page.clock.fastForward(21_000);
  await expect(page.getByText('Pause · Gleich: Runde 6 von 8')).toBeVisible();
  await page.getByRole('button', { name: 'Weiter' }).click();
  await expect(page.getByText('Runde 6 von 8', { exact: true })).toBeVisible();
  // Bei nur einem Modul wäre „Modul beenden“ dasselbe wie „Workout beenden“.
  await page.getByRole('button', { name: 'Mehr' }).click();
  await expect(page.getByRole('button', { name: 'Modul beenden' })).toHaveCount(0);
});

test('wählt Übungen per Antippen und geht nach der Zeit-Übung von selbst weiter (E-127)', async ({ page }) => {
  await startWorkout(page, 'Einseitig & Double KB');
  await page.clock.fastForward(11_000);
  const list = page.getByRole('list', { name: 'Übungen dieser Runde' });
  await expect(list).toContainText('2 × 16 kg');
  // „Nacheinander“ steht als zwei Zeilen da (E-128).
  await expect(list.getByRole('button', { name: /Single Arm KB Swing/ })).toHaveCount(2);
  await list.getByRole('button', { name: /Side Plank.*Links/ }).click();
  await page.clock.fastForward(4_000);
  await expect(list.locator('li.focus')).toContainText('Links');
  await page.clock.fastForward(23_000);
  await expect(list.locator('li.focus')).toContainText('Rechts');
  await page.clock.fastForward(23_000);
  await expect(page.getByText('Runde 2 von 3')).toBeVisible();
});
