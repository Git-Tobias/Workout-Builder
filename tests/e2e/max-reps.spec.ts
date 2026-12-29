import { expect, test } from './test';

// Max-Wdh je Übung (E-267), Sätze aus docs/spezifikation/bibliothek.md und danach.md.

test('Max-Wdh eintragen, im Editor die RPE ausgeruht, nach „Max“ den neuen Wert annehmen', async ({ page }) => {
  await page.clock.install();
  await page.goto('./#/bibliothek/uebung/pull-up');
  const row = page.getByRole('button', { name: /^Max-Wdh/ });
  await expect(row).toContainText('nicht eingetragen');
  await row.click();
  const sheet = page.getByRole('dialog', { name: 'Max-Wdh' });
  await expect(sheet.getByText('am Stück, nur mit Körpergewicht')).toBeVisible();
  await sheet.getByRole('textbox').fill('12,5');
  await sheet.getByRole('button', { name: 'Übernehmen' }).click();
  await expect(sheet.getByText('Bitte eine ganze Zahl von 1 bis 999 eingeben.')).toBeVisible();
  await sheet.getByRole('textbox').fill('12');
  await sheet.getByRole('button', { name: 'Übernehmen' }).click();
  await expect(row).toContainText('12 Wdh');

  await page.goto('./#/bibliothek/workouts');
  await page.getByRole('button', { name: 'Neues Workout' }).click();
  await page.getByRole('button', { name: 'Als Text' }).click();
  const text = page.getByRole('dialog', { name: 'Workout als Text' });
  await text.getByRole('textbox').fill('# Zug\n3 Runden For Time\n- 10x Pull-up\n\nIntervalle 2 x 60/60\n- Max Pull-up');
  await text.getByRole('button', { name: 'Übernehmen' }).click();
  await page
    .getByRole('button', { name: /10 Pull-up|Pull-up.*10/ })
    .first()
    .click();
  const entry = page.getByRole('dialog', { name: 'Pull-up' });
  await expect(entry.getByText('Du schaffst 12 am Stück: 10 sind ausgeruht RPE 8, hart.')).toBeVisible();
  await entry.getByRole('button', { name: 'Fertig' }).click();
  await page.getByRole('button', { name: /^(Starten|Briefing und Start)$/ }).click();
  await page.getByRole('button', { name: 'Starten', exact: true }).click();
  await page.clock.runFor(11_000);
  for (let i = 0; i < 3; i++) {
    await page.getByRole('button', { name: 'Runde fertig' }).click();
    await page.clock.runFor(2_000);
  }
  await page.clock.fastForward(200_000);
  await page.clock.runFor(1_000);

  await expect(page.getByRole('heading', { name: 'Pull-up: neue Max-Wdh?' })).toHaveCount(0);
  await page
    .getByRole('button', { name: /Anpassen$/ })
    .last()
    .click();
  const done = page.getByRole('dialog');
  // Auch genau die geschätzte Zahl gilt als eingetragen (B-246).
  await expect(done.getByText('geschätzt')).toBeVisible();
  await done.getByRole('textbox', { name: 'Pull-up', exact: true }).press('Enter');
  await expect(done.getByText('geschätzt')).toBeVisible();
  const guess = await done.getByRole('textbox', { name: 'Pull-up', exact: true }).inputValue();
  await done.getByRole('textbox', { name: 'Pull-up', exact: true }).pressSequentially(guess);
  await done.getByRole('textbox', { name: 'Pull-up', exact: true }).press('Enter');
  await expect(done.getByText('geschätzt')).toHaveCount(0);
  await done.getByRole('textbox', { name: 'Pull-up', exact: true }).fill('27');
  await done.getByRole('textbox', { name: 'Pull-up', exact: true }).press('Enter');
  await done.getByRole('button', { name: 'Fertig' }).click();
  const card = page.locator('section', { has: page.getByRole('heading', { name: 'Pull-up: neue Max-Wdh?' }) });
  await expect(card).toContainText('27 Wdh in 2 Sätzen, also mindestens einer mit 14.');
  await expect(card).toContainText('14 Wdh bisher 12');
  await card.getByRole('button', { name: 'Annehmen' }).click();
  await expect(card).toContainText('Wird beim Speichern übernommen');
  await page.getByRole('radiogroup', { name: 'Sterne' }).getByRole('radio', { name: '4 von 5' }).click();
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByRole('heading', { name: 'Geschafft' })).toHaveCount(0);
  await page.goto('./#/bibliothek/uebung/pull-up');
  await expect(row).toContainText('14 Wdh');
});
