import { expect, type Page, test } from './test';

const choose = (page: Page, group: string, option: string) =>
  page.getByRole('radiogroup', { name: group }).getByRole('radio', { name: option, exact: true }).click();
const chosen = (page: Page, group: string) => page.getByRole('radiogroup', { name: group }).getByRole('radio', { checked: true });
const background = (page: Page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
const LIGHT = 'rgb(244, 244, 240)';
const DARK = 'rgb(15, 16, 18)';

/** Merkt sich die Lautstärke jedes Tons, den die App spielt. */
async function recordTones(page: Page) {
  await page.addInitScript(() => {
    const peaks: number[] = [];
    Object.assign(window, { peaks });
    const ramp = AudioParam.prototype.linearRampToValueAtTime;
    AudioParam.prototype.linearRampToValueAtTime = function (value: number, at: number) {
      if (value > 0) peaks.push(Math.round(value * 100) / 100);
      return ramp.call(this, value, at);
    };
  });
}
const tones = (page: Page) => page.evaluate(() => (window as unknown as { peaks: number[] }).peaks);

test('Darstellung: „System“ folgt dem System, die Wahl gilt sofort und nach dem Neuladen (E-199)', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('./#/profil');
  await expect(chosen(page, 'Darstellung')).toHaveText('System');
  await expect(page.getByText('Wie am Handy oder PC eingestellt.')).toBeVisible();
  expect(await background(page)).toBe(LIGHT);
  await page.emulateMedia({ colorScheme: 'dark' });
  expect(await background(page)).toBe(DARK);

  await choose(page, 'Darstellung', 'Hell');
  expect(await background(page)).toBe(LIGHT);
  await expect(page.getByText('Wie am Handy oder PC eingestellt.')).toHaveCount(0);

  await page.emulateMedia({ colorScheme: 'light' });
  await choose(page, 'Darstellung', 'Dunkel');
  expect(await background(page)).toBe(DARK);
  await page.reload();
  await expect(chosen(page, 'Darstellung')).toHaveText('Dunkel');
  expect(await background(page)).toBe(DARK);
});

test('Timer-Klänge: Probeton je Stufe, Aus ist still, im Timer unter „Mehr“ (E-199)', async ({ page }) => {
  await recordTones(page);
  await page.clock.install();
  await page.goto('./#/profil');
  await choose(page, 'Timer-Klänge', 'Laut');
  await expect.poll(() => tones(page)).toEqual([0.75]);
  await choose(page, 'Timer-Klänge', 'Leise');
  await expect.poll(() => tones(page)).toEqual([0.75, 0.08]);
  await choose(page, 'Timer-Klänge', 'Aus');

  await page.goto('./#/start');
  await page.getByText('Fran', { exact: true }).click();
  await page.getByRole('button', { name: 'Starten', exact: true }).click();
  for (let i = 0; i < 12; i++) await page.clock.runFor(1000);
  expect(await tones(page)).toHaveLength(2);

  // Im Timer wieder an: das Menü bleibt offen, es gibt keinen Probeton, der nächste Ton ist zu hören.
  await page.getByRole('button', { name: 'Mehr' }).click();
  await expect(chosen(page, 'Timer-Klänge')).toHaveText('Aus');
  await choose(page, 'Timer-Klänge', 'Normal');
  expect(await tones(page)).toHaveLength(2);
  await page.getByRole('button', { name: 'Workout beenden' }).click();
  await expect.poll(async () => (await tones(page)).at(-1)).toBe(0.25);
});

test('Kalender öffnet mit Monat oder Planen (E-095, E-199)', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 17, 12));
  await page.goto('./#/profil');
  const tab = page.getByRole('navigation').getByRole('button', { name: 'Kalender' });
  await expect(chosen(page, 'Kalender öffnet mit')).toHaveText('Woche');
  await choose(page, 'Kalender öffnet mit', 'Monat');
  await tab.click();
  await expect(page).toHaveURL(/#\/kalender\/2026-12-17\/monat$/);

  await page.goBack();
  await choose(page, 'Kalender öffnet mit', 'Planen');
  await tab.click();
  await expect(page).toHaveURL(/#\/kalender\/2026-12-17\/planen$/);
  // Fertig führt in die Woche, auch nach dem Neuladen (B-129); Zurück von dort dahin, wo man vorher war (P-13, P-30).
  await page.reload();
  await page.getByRole('button', { name: 'Fertig' }).click();
  await expect(page).toHaveURL(/#\/kalender\/2026-12-17$/);
  await page.goBack();
  await expect(page).toHaveURL(/#\/profil$/);
  await tab.click();
  await page.getByRole('button', { name: 'Zurück' }).click();
  await expect(page).toHaveURL(/#\/profil$/);

  // Links nennen ihr Ziel und führen weiter dorthin: Woche planen von Heute kommt nach Heute zurück.
  await page.goto('./#/heute');
  await page.getByRole('button', { name: 'Woche planen' }).click();
  await page.getByRole('button', { name: 'Fertig' }).click();
  await expect(page).toHaveURL(/#\/heute$/);
});

test('Lässt sich nichts speichern, steht der Fehler an der Einstellung (P-19)', async ({ page }) => {
  await page.goto('./#/profil');
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new Error('voll');
    };
  });
  await choose(page, 'Darstellung', 'Dunkel');
  await expect(page.getByRole('alert')).toContainText('voll');
  expect(await background(page)).toBe(DARK);
});

test('Einstellungen: jedes Wort passt bei 360 px in sein Feld (P-12)', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('./#/profil');
  // Gewählt ist fett und damit am breitesten.
  for (const radio of await page.getByRole('radio').all()) {
    await radio.click();
    expect(await radio.evaluate((e) => e.scrollWidth - e.clientWidth), await radio.innerText()).toBe(0);
  }
});
