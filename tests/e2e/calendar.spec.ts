import { expect, test } from '@playwright/test';

test('Woche planen, aus dem Plan starten, gemacht in Heute und Kalender (E-142)', async ({ page }) => {
  await page.clock.install();
  await page.goto('./#/heute');
  await expect(page.getByText('Heute ist nichts geplant.')).toBeVisible();
  await page.getByRole('button', { name: 'Woche planen' }).click();
  await expect(page.getByRole('heading', { name: /^Woche \d+ planen$/ })).toBeVisible();

  // Heute ist markiert; + öffnet die Auswahl, ein Tipp legt eine Kopie auf den Tag.
  await page.getByRole('button', { name: /^Workout hinzufügen · .* · heute$/ }).click();
  const sheet = page.getByRole('dialog');
  await sheet.getByRole('searchbox', { name: 'Workout suchen' }).fill('fran');
  await sheet.getByText('Fran', { exact: true }).click();
  await expect(sheet).toBeHidden();
  await expect(page.getByRole('button', { name: 'Fran aus dem Plan nehmen' })).toBeVisible();
  await page.getByRole('button', { name: 'Fertig' }).click();

  // Zurück auf Heute: der Plan steht dort, Start über das Briefing.
  await expect(page.getByRole('heading', { name: 'Fran', level: 2 })).toBeVisible();
  await expect(page.getByText(/^1 geplant$/)).toBeVisible();
  await page.getByRole('button', { name: 'Briefing und Start' }).click();
  await expect(page.getByRole('button', { name: 'Umplanen' })).toBeVisible();
  await page.getByRole('button', { name: 'Starten', exact: true }).click();
  await page.clock.fastForward(12_000);
  await page.getByRole('button', { name: 'Mehr' }).click();
  await page.getByRole('button', { name: 'Workout beenden' }).click();
  await page.getByRole('button', { name: 'Speichern' }).click();

  // Gemacht: Heute zeigt es als gemacht, der Kalender im Tag und im Muster-Raster.
  await page.goto('./#/heute');
  await expect(page.getByText('gemacht', { exact: true })).toBeVisible();
  await expect(page.getByText(/^1 gemacht$/)).toBeVisible();
  await page.getByRole('button', { name: /^Woche \d+/ }).click();
  await expect(page).toHaveURL(/#\/kalender$/);
  await expect(page.getByRole('button', { name: 'Fran öffnen' })).toContainText('Brutto');
  const pull = page.getByRole('row', { name: /^Pull/ });
  await expect(pull.getByRole('img', { name: 'gemacht' })).toHaveCount(1);
  await expect(pull).toContainText('heute');

  // Andere Woche: Tag in der Adresse, Zurück zur aktuellen Woche.
  await page.getByRole('button', { name: 'Nächste Woche' }).click();
  await expect(page.getByText('Nichts geplant.')).toBeVisible();
  await page.getByRole('button', { name: 'Diese Woche' }).click();
  await expect(page.getByRole('button', { name: 'Fran öffnen' })).toBeVisible();
});
