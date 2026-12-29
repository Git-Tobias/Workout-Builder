import type { Locator } from '@playwright/test';
import { atRest, drag, flick, tapOnce } from './finger';
import { expect, type Page, test } from './test';

// Offenes Blatt: Die Seite darunter steht fest, und Wischen am Kopf nach unten schließt es (E-221, B-174, P-36).
const scrollY = (page: Page) => page.evaluate(() => Math.round(window.scrollY));

/** Zieht den Kopf des Blattes senkrecht um `by`: am Handy mit dem Finger, am PC mit der Maus. */
async function pull(page: Page, sheet: Locator, by: number, how?: Parameters<typeof drag>[3]) {
  const box = await sheet.getByRole('heading').first().boundingBox();
  if (!box) throw new Error('Kopf des Blattes fehlt');
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await drag(page, { x, y }, { x, y: y + by }, how);
}

async function openModule(page: Page) {
  await page.goto('./#/bibliothek/workouts');
  await page.getByRole('button', { name: 'Neues Workout' }).click();
  await page.getByRole('button', { name: /Modul/ }).first().click();
  const sheet = page.getByRole('dialog', { name: 'Modul' });
  await expect(sheet).toBeVisible();
  await atRest(sheet);
  return sheet;
}

async function openDuration(page: Page) {
  await page.goto('./#/profil');
  await page.getByRole('button', { name: /^Dauer/ }).click();
  const sheet = page.getByRole('dialog');
  await expect(sheet).toBeVisible();
  await atRest(sheet);
  return sheet;
}

test('Offenes Blatt: Die Seite darunter scrollt nicht, danach wieder (B-174)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 });
  const sheet = await openDuration(page);
  const before = await scrollY(page);
  // Neben dem Blatt und auf dem Blatt, das selbst nichts zu scrollen hat.
  for (const y of [20, 670])
    for (const by of [300, -300]) {
      await page.mouse.move(195, y);
      await page.mouse.wheel(0, by);
      await page.waitForTimeout(150);
      expect(await scrollY(page)).toBe(before);
    }
  await page.keyboard.press('Escape');
  await expect(sheet).toHaveCount(0);
  await page.mouse.wheel(0, before > 200 ? -200 : 200);
  await expect.poll(() => scrollY(page)).not.toBe(before);
});

test('Langes Blatt scrollt selbst, sein Kopf bleibt oben, am Ende scrollt nicht die Seite (B-174)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 500 });
  const sheet = await openModule(page);
  const before = await scrollY(page);
  const title = sheet.getByRole('heading', { name: 'Modul', exact: true });
  const top = (await title.boundingBox())?.y;
  await page.mouse.move(195, 400);
  for (let i = 0; i < 6; i++) await page.mouse.wheel(0, 600);
  await expect.poll(() => sheet.evaluate((el) => el.scrollTop)).toBeGreaterThan(100);
  expect((await title.boundingBox())?.y).toBe(top);
  expect(await scrollY(page)).toBe(before);

  await pull(page, sheet, 200);
  await expect(sheet).toHaveCount(0);
});

test('Am Kopf nach unten wischen schließt das Blatt, Zurück öffnet es nicht wieder (E-221)', async ({ page }) => {
  const sheet = await openModule(page);
  await pull(page, sheet, 200);
  await expect(sheet).toHaveCount(0);
  await expect(page.getByRole('textbox', { name: 'Name des Workouts' })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Bibliothek', level: 1 })).toBeVisible();
});

test('Ein kurzer schneller Wisch schließt auch, ein kurzes Ziehen oder Wischen nach oben nicht (E-221)', async ({ page }) => {
  const sheet = await openDuration(page);
  const top = (await sheet.boundingBox())?.y ?? 0;
  await pull(page, sheet, 40);
  await expect.poll(async () => (await sheet.boundingBox())?.y).toBe(top);
  await pull(page, sheet, -100);
  await expect.poll(async () => (await sheet.boundingBox())?.y).toBe(top);

  await pull(page, sheet, 60, { slow: false });
  await expect(sheet).toHaveCount(0);
});

test('Das Blatt folgt dem Finger (E-221)', async ({ page }) => {
  const sheet = await openDuration(page);
  const top = (await sheet.boundingBox())?.y ?? 0;
  await pull(page, sheet, 60, { release: false });
  await expect.poll(async () => (await sheet.boundingBox())?.y).toBeCloseTo(top + 60, 0);
});

test('Blatt über Blatt: Wischen schließt nur das obere (E-221)', async ({ page }, info) => {
  test.skip(info.project.name === 'pc', 'Am PC steht die Übungsauswahl neben dem Workout statt im Blatt');
  await page.goto('./#/bibliothek/workouts');
  await page.getByRole('button', { name: 'Neues Workout' }).click();
  await page.getByRole('button', { name: 'Übung', exact: true }).click();
  const pick = page.getByRole('dialog', { name: 'Übung hinzufügen' });
  await atRest(pick);
  await pick.getByRole('button', { name: 'Filter' }).click();
  const filter = page.getByRole('dialog', { name: 'Filter' });
  await atRest(filter);
  // Auch das untere Blatt steht fest, neben und auf dem oberen (P-36).
  const size = page.viewportSize();
  if (!size) throw new Error('Größe fehlt');
  for (const y of [size.height / 2, size.height - 60]) {
    await page.mouse.move(size.width / 2, y);
    await page.mouse.wheel(0, 300);
    await page.waitForTimeout(150);
    expect(await pick.evaluate((el) => el.scrollTop)).toBe(0);
  }
  await pull(page, filter, 200);
  await expect(filter).toHaveCount(0);
  await expect(pick).toBeVisible();
  await pull(page, pick, 200);
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

/** Zieht das Blatt mit Schwung am Kopf zu. */
async function flickShut(page: Page, sheet: Locator) {
  await atRest(sheet);
  const box = await sheet.getByRole('heading').first().boundingBox();
  if (!box) throw new Error('Kopf des Blattes fehlt');
  await flick(page, { x: box.x + 100, y: box.y + box.height / 2 }, { x: 0, y: 200 });
  await expect(page.locator('.sheet')).toHaveCount(0);
}

test('Nach dem Herunterziehen wirkt schon der erste Tipp (B-247)', async ({ page }, info) => {
  test.skip(info.project.name === 'pc', 'Nur mit dem Finger');
  await flickShut(page, await openModule(page));
  await tapOnce(page, page.getByRole('button', { name: 'Übung', exact: true }).first());
  const pick = page.getByRole('dialog', { name: 'Übung hinzufügen' });
  await expect(pick).toBeVisible();
  await flickShut(page, pick);
  await tapOnce(page, page.getByRole('button', { name: /^Hauptteil/ }).first());
  const module = page.getByRole('dialog', { name: 'Modul' });
  await expect(module).toBeVisible();
  await flickShut(page, module);

  await page.goto('./#/bibliothek/uebungen');
  await page.getByRole('button', { name: 'Filter' }).click();
  await flickShut(page, page.getByRole('dialog', { name: 'Filter' }));
  await tapOnce(page, page.getByRole('radio', { name: /^Workouts/ }));
  await expect(page).toHaveURL(/workouts$/);
});

test('Auch ein Wisch neben dem Blatt verschluckt den nächsten Tipp nicht (B-247)', async ({ page }, info) => {
  test.skip(info.project.name === 'pc', 'Nur mit dem Finger');
  const sheet = await openDuration(page);
  await flick(page, { x: 100, y: 20 }, { x: 0, y: 200 });
  await expect(sheet).toBeVisible();
  await page.waitForTimeout(150);
  await page.touchscreen.tap(100, 20);
  await expect(sheet).toHaveCount(0);
});

test('Wischen übernimmt eine getippte Zahl wie „Fertig“ (E-184, E-221)', async ({ page }) => {
  await page.goto('./#/bibliothek/workouts');
  await page.getByText('KB Hinge & Push', { exact: true }).click();
  await page.getByRole('button', { name: 'Anpassen' }).click();
  const swing = page.locator('[data-entry]').filter({ hasText: 'KB Swing' }).first();
  await swing.click();
  const sheet = page.getByRole('dialog');
  await atRest(sheet);
  const field = sheet.getByRole('textbox').first();
  await field.fill('17');
  await pull(page, sheet, 200);
  await expect(sheet).toHaveCount(0);
  await expect(swing).toContainText('17');
});

test('Eine Taste wirkt auch direkt nach dem Tippen einer Zahl, wenn darüber etwas dazukommt oder wegfällt (B-248)', async ({ page }) => {
  const sheet = await openModule(page);
  await sheet.getByRole('button', { name: 'For Time', exact: true }).click();
  const rounds = sheet.getByRole('textbox', { name: 'Runden' });
  const cap = sheet.getByRole('switch', { name: 'Time Cap' });
  const pause = sheet.getByRole('switch', { name: 'Pause zwischen den Runden' });
  // Erst mit mehreren Runden gibt es die Pause dazwischen: Sie schiebt „Time Cap“ nach unten, mit einer Runde rückt es wieder hoch.
  for (const [typed, on] of [
    ['5', true],
    ['1', false],
  ] as const) {
    await rounds.fill(typed);
    await tapOnce(page, cap);
    await expect(cap).toBeChecked({ checked: on });
    await expect(pause).toHaveCount(on ? 1 : 0);
  }
  // „+“ rechnet mit der getippten Zahl weiter.
  await rounds.fill('7');
  await tapOnce(page, sheet.getByRole('button', { name: 'Runden mehr' }));
  await expect(rounds).toHaveValue('8');
  // Auch halbe Minuten, obwohl ± ganze zählt (E-320).
  await cap.click();
  const minutes = sheet.getByRole('textbox', { name: 'Cap in Minuten' });
  await minutes.fill('7,5');
  await minutes.press('Enter');
  await expect(minutes).toHaveValue('7,5');
});

test('Im Blatt einer Übung ist die Zeile mit dem Modul ganz zu lesen (B-249)', async ({ page }) => {
  await page.goto('./#/bibliothek/workouts');
  await page.getByText('KB Hinge & Push', { exact: true }).click();
  await page.getByRole('button', { name: 'Anpassen' }).click();
  await page.locator('[data-entry]').first().click();
  const sheet = page.getByRole('dialog');
  await atRest(sheet);
  const covered = await sheet.evaluate((el) => {
    const head = el.querySelector('.head');
    const below = head?.nextElementSibling;
    if (!head || !below) throw new Error('Kopf oder Inhalt fehlt');
    return head.getBoundingClientRect().bottom - below.getBoundingClientRect().top;
  });
  expect(covered).toBeLessThan(0.5);
});

test('Tastatur: Der Fokus geht ins Blatt, bleibt darin und kehrt zur Taste davor zurück (E-248, B-211)', async ({ page }) => {
  await page.goto('./#/profil');
  const opener = page.getByRole('button', { name: /^Dauer/ });
  await opener.focus();
  await page.keyboard.press('Enter');
  const sheet = page.getByRole('dialog');
  await expect(sheet).toBeFocused();
  const inside = () => sheet.evaluate((el) => el.contains(document.activeElement));
  for (const key of [
    'Tab',
    'Tab',
    'Tab',
    'Tab',
    'Tab',
    'Shift+Tab',
    'Shift+Tab',
    'Shift+Tab',
    'Shift+Tab',
    'Shift+Tab',
    'Shift+Tab',
    'Shift+Tab',
  ]) {
    await page.keyboard.press(key);
    expect(await inside(), key).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(sheet).toHaveCount(0);
  await expect(opener).toBeFocused();
});

test('Ein Blatt mit nur einem Feld ist sofort bereit zum Tippen (E-248)', async ({ page }) => {
  await page.goto('./#/profil/orte');
  await page.getByRole('button', { name: 'Ort anlegen' }).click();
  await expect(page.getByRole('dialog').getByRole('textbox')).toBeFocused();
});

test('Auswahl mit der Tastatur: ein Halt je Gruppe, Pfeiltasten gehen hindurch, Enter wählt (E-248)', async ({ page }) => {
  await page.goto('./#/profil');
  const theme = page.getByRole('radiogroup', { name: 'Darstellung' });
  const start = page.getByRole('radiogroup', { name: 'Kalender öffnet mit' });
  await theme.getByRole('radio', { name: 'System' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(theme.getByRole('radio', { name: 'Hell' })).toBeFocused();
  // Der Pfeil allein wählt noch nicht.
  await expect(theme.getByRole('radio', { name: 'System' })).toBeChecked();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect(theme.getByRole('radio', { name: 'Dunkel' })).toBeChecked();
  await page.keyboard.press('ArrowRight');
  await expect(theme.getByRole('radio', { name: 'System' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(start.getByRole('radio', { name: 'Woche' })).toBeFocused();
});

test('Kommt in einer Auswahl etwas dazu oder fällt weg, bleibt genau ein Halt für Tab (B-217)', async ({ page }) => {
  await page.goto('./#/bibliothek/uebung/neu');
  const tags = page.getByRole('group', { name: 'Body Focus' });
  const main = page.getByRole('radiogroup', { name: 'Hauptfokus' });
  const halts = main.locator('[role="radio"][tabindex="0"]');
  for (const name of ['Upper', 'Core', 'Lower']) await tags.getByRole('button', { name }).click();
  await expect(main.getByRole('radio')).toHaveCount(3);
  await expect(halts).toHaveCount(1);
  // „Upper“ war Hauptfokus und damit der Halt.
  await tags.getByRole('button', { name: 'Upper' }).click();
  await expect(main.getByRole('radio')).toHaveCount(2);
  await expect(halts).toHaveCount(1);
});
