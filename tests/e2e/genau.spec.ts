import { loadTestData, openSheet } from './places';
import { expect, test } from './test';

// Jede Zahl zwischen − und + lässt sich auch eintippen (E-184, E-320): docs/spezifikation/bibliothek.md „Zahlen eingeben“.
test.beforeEach(async ({ page }) => {
  await loadTestData(page);
});

test('Steckbrief: Tempo antippen und genau eintippen, als Zahl und als Uhr (E-320)', async ({ page }) => {
  await openSheet(page, ['#/bibliothek/uebung/kb-swing', /^Heavy/]);
  const sheet = page.getByRole('dialog');
  await sheet.getByRole('textbox', { name: 'Tempo' }).fill('3,7');
  await sheet.getByRole('button', { name: 'Übernehmen' }).click();
  await expect(sheet).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^Heavy.*3,7/ })).toBeVisible();

  await openSheet(page, ['#/bibliothek/uebung/row', /^Meter/]);
  const pace = sheet.getByRole('textbox', { name: 'Tempo Meter' });
  // Die Zahlentastatur hat keinen Doppelpunkt: Er kommt von selbst.
  await pace.click();
  await page.keyboard.type('207');
  await expect(pace).toHaveValue('2:07');
  await pace.press('Enter');
  await sheet.getByRole('button', { name: 'Tempo Meter mehr' }).click();
  await expect(pace).toHaveValue('2:10');
  await pace.fill('203');
  // Kalorien: Kommazahlen, obwohl − und + in ganzen Schritten gehen.
  await sheet.getByRole('textbox', { name: 'Tempo Kalorien' }).fill('17,5');
  await sheet.getByRole('button', { name: 'Übernehmen' }).click();
  await expect(sheet).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^Meter .*2:03 min\/500 m$/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Kalorien .*17,5 cal\/min$/ })).toBeVisible();
});

test('Steckbrief: Schließen ohne „Übernehmen“ verwirft auch eine eben getippte Zahl (E-320)', async ({ page }) => {
  for (const [url, row, field, typed] of [
    ['#/bibliothek/uebung/kb-swing', /^Heavy/, 'Tempo', '9,5'],
    ['#/bibliothek/uebung/pull-up', /^Heavy/, 'Tempo', '9,5'],
    ['#/bibliothek/uebung/row', /^Meter/, 'Tempo Meter', '1:59'],
  ] as const) {
    await openSheet(page, [url, row]);
    const line = page.getByRole('main').getByRole('button', { name: row }).first();
    const before = await line.innerText();
    for (const close of [() => page.keyboard.press('Escape'), () => page.goBack()]) {
      if (!(await page.getByRole('dialog').count())) await line.click();
      await page.getByRole('dialog').getByRole('textbox', { name: field, exact: true }).fill(typed);
      await close();
      await expect(page.getByRole('dialog')).toHaveCount(0);
      expect(await line.innerText()).toBe(before);
    }
  }
});

test('Editor: Ziel-Tempo genau eintippen (E-320)', async ({ page }, info) => {
  test.skip(info.project.name === 'pc', 'Am PC steht der Eintrag neben dem Ablauf');
  await openSheet(page, ['#/bibliothek/workout/test-w-rudern', /Row/]);
  const sheet = page.getByRole('dialog');
  await sheet.getByRole('group', { name: 'Ziel-Tempo' }).getByRole('button', { name: 'min/500 m' }).click();
  const target = sheet.getByRole('group', { name: 'Ziel', exact: true }).getByRole('textbox');
  await target.fill('158');
  await target.press('Enter');
  await expect(target).toHaveValue('1:58');
});

test('Anzahl der Gewichte eintippen; zwei Zeilen und + gleich danach gehen nicht verloren (E-320, B-316)', async ({ page }) => {
  await page.goto('./#/profil/ort/test-ort-box/equipment/eq-kettlebell');
  const count = (kg: string) => page.getByRole('textbox', { name: `Anzahl ${kg} kg`, exact: true });
  await count('16').fill('7');
  await page.getByRole('button', { name: '16 kg mehr' }).click();
  await expect(count('16')).toHaveValue('8');
  await count('16').fill('5');
  await page.getByRole('button', { name: '24 kg mehr' }).click();
  await count('24').fill('120');
  await count('24').press('Enter');
  await expect(count('24')).toHaveValue('99');
  // Das Feld zeigt die Zahl schon vor dem Speichern, der Kopf erst danach: 5 + 4 + 99 + 2.
  await expect(page.getByText('110 Stück')).toBeVisible();
  await page.reload();
  await expect(count('16')).toHaveValue('5');
  await expect(count('24')).toHaveValue('99');
});
