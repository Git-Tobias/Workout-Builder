import { expect, type Page, test } from './test';

// Rundenzeiten in „Danach“ und auf der Ergebnis-Seite (E-289), 1RM und Max-Wdh im Verlauf (E-290).

async function start(page: Page, text: string) {
  await page.clock.install();
  await page.goto('./#/bibliothek/workouts');
  await page.getByRole('button', { name: 'Neues Workout' }).click();
  await page.getByRole('button', { name: 'Als Text' }).click();
  const sheet = page.getByRole('dialog', { name: 'Workout als Text' });
  await sheet.getByRole('textbox').fill(text);
  await sheet.getByRole('button', { name: 'Übernehmen' }).click();
  await page.getByRole('button', { name: /^(Starten|Briefing und Start)$/ }).click();
  await page.getByRole('button', { name: 'Starten', exact: true }).click();
  await page.clock.runFor(10_000);
}
async function rounds(page: Page, button: string, sec: readonly number[]) {
  for (const s of sec) {
    await page.clock.fastForward(s * 1000);
    await page.getByRole('button', { name: button }).click();
  }
}

test('AMRAP: Balken je Runde, ein Satz zum Ende; korrigierte Runden werden nicht ausgewertet', async ({ page }) => {
  await start(page, '# Kreis\nAMRAP 5\n- 5x Pull-up\n- 10x Push-up');
  await rounds(page, 'Runde +1', [60, 50, 70, 80]);
  await page.clock.fastForward(60_000);
  const times = page
    .getByRole('main')
    .getByRole('listitem')
    .filter({ hasText: /^Runde \d/ });
  await expect(times).toHaveCount(4);
  await expect(times.nth(1)).toContainText('Runde 2: 0:50');
  await expect(page.getByText('Zum Ende 20 s je Runde langsamer.')).toBeVisible();
  await expect(page.getByRole('main')).toContainText('Schnellste 0:50 · Langsamste 1:20');

  await page.getByRole('button', { name: 'Runden mehr' }).click();
  await expect(times).toHaveCount(4);
  await expect(page.getByText(/^Zum Ende/)).toHaveCount(0);
  await page.getByRole('button', { name: 'Runden weniger' }).click();

  await page.getByRole('radiogroup', { name: 'Sterne' }).getByRole('radio', { name: '4 von 5' }).click();
  await page.getByRole('button', { name: 'Speichern' }).click();
  await page.goto('./#/heute');
  await page.getByRole('button', { name: /^gemacht Kreis/ }).click();
  await expect(page.getByText('Zum Ende 20 s je Runde langsamer.')).toBeVisible();
});

test('Viele Runden bleiben auf dem Bildschirm (B-265); mit Schema zählt das Tempo', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await start(page, '# Leiter\n12-11-10-9-8-7-6-5-4-3-2-1 For Time\n- Burpee');
  await rounds(page, 'Runde fertig', [120, 110, 100, 90, 80, 70, 72, 60, 48, 36, 24, 12]);
  await expect(page.getByText('Tempo zum Ende 20 % langsamer.')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  const card = page.locator('section.card').first();
  const inside = await card.evaluate((el) =>
    [...el.querySelectorAll('*')].every((x) => x.getBoundingClientRect().right <= el.getBoundingClientRect().right),
  );
  expect(inside).toBe(true);
});

test('1RM im Verlauf: Karte ab zwei Werten, ein früherer lässt sich löschen', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-09-17T12:00:00+02:00') });
  await page.goto('./#/bibliothek/uebung/front-squat');
  const row = page.getByRole('button', { name: /^1RM/ });
  const sheet = page.getByRole('dialog', { name: '1RM' });
  const title = page.getByRole('heading', { name: '1RM im Verlauf' });
  const card = page.locator('section.card').filter({ has: title });
  const set = async (kg: string) => {
    await row.click();
    await sheet.getByRole('textbox').fill(kg);
    await sheet.getByRole('button', { name: 'Übernehmen' }).click();
    await expect(sheet).toHaveCount(0);
  };
  await set('480');
  await set('80');
  await expect(title).toHaveCount(0);
  await page.clock.setFixedTime(new Date('2026-10-20T12:00:00+02:00'));
  await page.reload();
  await set('85');
  await expect(row).toContainText('85 kg');
  await expect(card).toContainText(/\+5 kg seit 17\. Sept?/);
  await expect(card.locator('circle')).toHaveCount(2);
  await expect(card).toContainText(/September\s*heute/);
  // Der Vertipper vom selben Tag steht nirgends.
  await expect(card.locator('.row')).toHaveText([/^20\. Okt\s*\+5 kg\s*85 kg/, /^17\. Sept?\s*80 kg/]);
  // Nur 1RM: kein Umschalter. Der aktuelle Wert hat kein ×.
  await expect(card.getByRole('radiogroup')).toHaveCount(0);
  await expect(card.getByRole('button')).toHaveCount(1);
  await card.getByRole('button', { name: /^80 kg vom 17\. Sept? löschen$/ }).click();
  await page.getByRole('dialog', { name: 'Wert löschen?' }).getByRole('button', { name: 'Löschen' }).click();
  await expect(title).toHaveCount(0);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(row).toContainText('85 kg');
});

test('Mit 1RM und Max-Wdh schaltet die Karte um', async ({ page }) => {
  await page.goto('./#/profil');
  await page.getByRole('button', { name: 'Testdaten laden' }).click();
  await page.getByRole('button', { name: 'Testdaten entfernen' }).waitFor();
  await page.goto('./#/bibliothek/uebung/pull-up');
  const card = page.locator('section.card').filter({ has: page.getByRole('heading', { name: /im Verlauf$/ }) });
  await expect(card.getByRole('heading')).toHaveText('1RM im Verlauf');
  await expect(card.locator('.row')).toHaveCount(2);
  await expect(card.locator('.row').first()).toContainText('kg');
  await card.getByRole('radio', { name: 'Max-Wdh' }).click();
  await expect(card.getByRole('heading')).toHaveText('Max-Wdh im Verlauf');
  await expect(card.locator('.row')).toHaveCount(2);
  await expect(card.locator('.row').first()).toContainText('Wdh');
});
