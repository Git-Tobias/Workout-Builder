import { expect, type Page, test } from './test';

// Formulare, die erst mit „Speichern“ gelten (docs/spezifikation/README.md „Formulare“, E-249): Eingetragenes geht nie mit einem Tipp verloren.
const FORMS = [
  {
    title: 'Übung bearbeiten',
    at: './#/bibliothek/uebung/back-squat/bearbeiten',
    field: (page: Page) => page.getByLabel(/^Name/),
    leaves: /#\/bibliothek\/uebung\/back-squat$/,
  },
  {
    title: 'Nachtragen',
    at: './#/kalender/2026-12-17/nachtragen',
    field: (page: Page) => page.getByRole('textbox', { name: 'Name' }),
    leaves: /#\/kalender\/2026-12-17$/,
  },
  {
    title: 'Wochenziele',
    at: './#/kalender/2026-12-17/ziele',
    field: (page: Page) => page.getByRole('textbox', { name: 'ATP-Woche' }),
    leaves: /#\/kalender\/2026-12-17$/,
  },
];

for (const { title, at, field, leaves } of FORMS)
  test(`${title}: Abbrechen und Zurück fragen nur nach, wenn etwas eingetragen ist (E-249)`, async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-12-17T12:00:00+01:00'));
    const open = async () => {
      await page.goto('./#/heute');
      await page.goto(at);
      await expect(page.getByRole('heading', { name: title, level: 1 })).toBeVisible();
      if (title === 'Nachtragen') await page.getByRole('radio', { name: 'Freies Training' }).click();
      if (title === 'Wochenziele') await page.getByRole('button', { name: /^KW 51 / }).click();
    };
    const ask = page.getByRole('dialog', { name: 'Änderungen verwerfen?' });
    const cancel = page.getByRole('button', { name: 'Abbrechen' });

    // Nichts geändert: ohne Rückfrage zurück.
    await open();
    await cancel.click();
    await expect(page).toHaveURL(leaves);

    // Geändert: Abbrechen und Zurück fragen, und das Eingetragene bleibt stehen.
    await open();
    await field(page).fill('Etwas Neues');
    await cancel.click();
    await ask.getByRole('button', { name: 'Abbrechen' }).click();
    await expect(ask).toHaveCount(0);
    await page.goBack();
    await expect(ask).toBeVisible();
    // Noch einmal Zurück schließt nur die Rückfrage.
    await page.goBack();
    await expect(ask).toHaveCount(0);
    await expect(field(page)).toHaveValue('Etwas Neues');

    // Verwerfen verlässt die Seite, und nichts davon ist gespeichert.
    await page.goBack();
    await ask.getByRole('button', { name: 'Verwerfen' }).click();
    await expect(page).toHaveURL(leaves);
    await expect(page.getByText('Etwas Neues')).toHaveCount(0);
    await open();
    await expect(field(page)).not.toHaveValue('Etwas Neues');
  });

test('Wer seine Änderung zurücknimmt, wird nicht mehr gefragt (E-249)', async ({ page }) => {
  await page.goto('./#/bibliothek/uebung/back-squat/bearbeiten');
  const name = page.getByLabel(/^Name/);
  await name.fill('Anders');
  await name.fill('Back Squat');
  await page.getByRole('button', { name: 'Abbrechen' }).click();
  await expect(page).toHaveURL(/#\/bibliothek\/uebung\/back-squat$/);
  await expect(page.getByRole('heading', { name: 'Back Squat', level: 1 })).toBeVisible();
});

test('Wer zuerst in einem Blatt etwas ändert, schließt mit Escape und Zurück trotzdem erst das Blatt (B-216)', async ({ page }) => {
  await page.goto('./#/heute');
  await page.goto('./#/bibliothek/uebung/back-squat/bearbeiten');
  const sheet = page.getByRole('dialog', { name: 'Bewegungsmuster' });
  const ask = page.getByRole('dialog', { name: 'Änderungen verwerfen?' });
  const change = async (pattern: RegExp) => {
    await page.getByRole('button', { name: /^Bewegungsmuster/ }).click();
    await sheet.getByRole('checkbox', { name: pattern }).click();
  };
  await change(/^Hinge/);
  await page.keyboard.press('Escape');
  await expect(sheet).toHaveCount(0);
  await expect(ask).toHaveCount(0);

  await page.goBack();
  await ask.getByRole('button', { name: 'Verwerfen' }).click();
  await page.goto('./#/bibliothek/uebung/back-squat/bearbeiten');
  await change(/^Hinge/);
  await page.goBack();
  await expect(sheet).toHaveCount(0);
  await expect(ask).toHaveCount(0);
  await page.goBack();
  await expect(ask).toBeVisible();
});
