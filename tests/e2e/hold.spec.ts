import type { Locator } from '@playwright/test';
import { drag } from './finger';
import { expect, type Page, test } from './test';

/** Lange drücken mit dem Finger, am PC ein Rechtsklick. */
async function hold(page: Page, row: Locator) {
  await row.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  if (!(await page.evaluate(() => navigator.maxTouchPoints > 0))) return row.click({ button: 'right' });
  const box = await row.boundingBox();
  if (!box) throw new Error('Zeile fehlt');
  const at = { x: box.x + 60, y: box.y + box.height / 2 };
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at] });
  await page.waitForTimeout(700);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}
const row = (page: Page, name: string) => page.getByRole('main').getByRole('button', { name: new RegExp(`^${name}`) });

test('Lange drücken: für einen Tag einplanen, ohne das Workout zu öffnen (E-228)', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 25, 12));
  await page.goto('./#/start');
  await hold(page, row(page, 'Fran'));
  const sheet = page.getByRole('dialog', { name: 'Fran' });
  await expect(sheet).toBeVisible();
  await expect(page).toHaveURL(/#\/start$/);
  // Dieselbe Wochenliste wie beim Umplanen (E-238): Ziele sind die Tage ab heute; ein Beispiel lässt sich nicht löschen.
  await expect(sheet.getByRole('heading', { name: 'Woche 52 · diese Woche' })).toBeVisible();
  await expect(sheet.getByRole('button', { name: /Hierhin$/ })).toHaveCount(3);
  await expect(sheet.getByText('bisher')).toHaveCount(0);
  await expect(sheet.getByRole('button', { name: /^Fr 25 heute .*Hierhin$/ })).toBeVisible();
  await expect(sheet.getByRole('button', { name: /^Workout / })).toHaveCount(0);

  await sheet.getByRole('button', { name: /^Sa 26 .*Hierhin$/ }).click();
  await expect(sheet).toHaveCount(0);
  await expect(page.getByRole('status')).toContainText('Für Sa 26. Dez geplant');
  await page.getByRole('button', { name: 'Rückgängig' }).click();
  await expect(page.getByRole('status')).toBeEmpty();

  await hold(page, row(page, 'Fran'));
  await sheet.getByRole('button', { name: 'Nächste Woche' }).click();
  await sheet.getByRole('button', { name: /^Mo 28 .*Hierhin$/ }).click();
  await expect(sheet).toHaveCount(0);
  await page.goto('./#/kalender/2026-12-28');
  await expect(page.getByRole('button', { name: /^Fran/ })).toHaveCount(1);
  // Beim nächsten Einplanen sieht man, dass dort schon etwas liegt.
  await page.goto('./#/start');
  await hold(page, row(page, 'Cindy'));
  const next = page.getByRole('dialog', { name: 'Cindy' });
  await next.getByRole('button', { name: 'Nächste Woche' }).click();
  await expect(next.getByRole('listitem').filter({ hasText: 'Mo28' })).toContainText('Fran');
  await page.keyboard.press('Escape');
  await page.goto('./#/kalender/2026-12-26');
  await expect(page.getByRole('button', { name: /^Fran/ })).toHaveCount(0);
});

test('Lange drücken: Zurück schließt nur das Blatt, auch wenn man vorher nichts angetippt hat (E-228, E-190)', async ({ page }) => {
  await page.goto('./#/heute');
  await page.goto('./#/bibliothek/workouts');
  await hold(page, row(page, 'Cindy'));
  await expect(page.getByRole('dialog', { name: 'Cindy' })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Bibliothek', level: 1 })).toBeVisible();
});

test('Lange drücken: eigenes Workout anpassen und löschen, Entwurf ohne Einplanen (E-228)', async ({ page }) => {
  await page.goto('./#/start');
  await hold(page, row(page, 'Fran'));
  await page.getByRole('button', { name: 'Anpassen' }).click();
  await page.getByRole('textbox', { name: 'Name des Workouts' }).fill('Mein Fran');
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByRole('heading', { name: 'Start', level: 1 })).toBeVisible();

  await hold(page, row(page, 'Mein Fran'));
  const sheet = page.getByRole('dialog', { name: 'Mein Fran' });
  await expect(sheet.getByRole('button', { name: /Hierhin$/ }).first()).toBeVisible();
  // Kopieren öffnet gleich die Kopie, Zurück führt wieder in die Liste (E-252).
  await sheet.getByRole('button', { name: 'Workout kopieren' }).click();
  await expect(page.getByRole('textbox', { name: 'Name des Workouts' })).toHaveValue('Mein Fran (Kopie)');
  await page.goBack();
  await expect(row(page, 'Mein Fran')).toHaveCount(2);
  await hold(page, row(page, 'Mein Fran \\(Kopie\\)'));
  await page.getByRole('dialog', { name: 'Mein Fran (Kopie)' }).getByRole('button', { name: 'Workout löschen' }).click();
  await page.getByRole('dialog', { name: 'Workout löschen' }).getByRole('button', { name: 'Löschen', exact: true }).click();
  await expect(row(page, 'Mein Fran')).toHaveCount(1);
  await hold(page, row(page, 'Mein Fran'));
  await sheet.getByRole('button', { name: 'Workout löschen' }).click();
  await page.getByRole('dialog', { name: 'Workout löschen' }).getByRole('button', { name: 'Löschen', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(row(page, 'Mein Fran')).toHaveCount(0);

  // Ein leerer Entwurf lässt sich nicht planen.
  await page.getByRole('button', { name: 'Neues Workout' }).click();
  await page.getByRole('textbox', { name: 'Name des Workouts' }).fill('Halb fertig');
  await page.goBack();
  await hold(page, row(page, 'Halb fertig'));
  const draft = page.getByRole('dialog', { name: 'Halb fertig' });
  await expect(draft.getByRole('button', { name: 'Anpassen' })).toBeVisible();
  await expect(draft.getByRole('button', { name: /Hierhin$/ })).toHaveCount(0);
});

test('Langsam scrollen öffnet kein Blatt, kurz tippen das Briefing (E-228)', async ({ page }, info) => {
  test.skip(info.project.name === 'pc', 'Nur mit dem Finger');
  await page.goto('./#/start');
  await expect(row(page, 'Fran')).toBeVisible();
  await drag(page, { x: 200, y: 700 }, { x: 200, y: 640 }, { release: false });
  await page.waitForTimeout(700);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.reload();
  await row(page, 'Fran').tap();
  await expect(page.getByRole('button', { name: 'Starten', exact: true })).toBeVisible();
});
