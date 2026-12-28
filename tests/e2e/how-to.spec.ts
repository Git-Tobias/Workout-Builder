import type { Page } from '@playwright/test';
import { expect, test } from './test';

/** Der Player wird nie wirklich geladen: Hier zählt, wann und mit welcher Adresse die App ihn holt. */
async function youtube(page: Page): Promise<string[]> {
  const asked: string[] = [];
  await page.route(/youtube|youtu\.be/, (route) => {
    asked.push(route.request().url());
    return route.fulfill({ contentType: 'text/html', body: '<p>Player</p><button>Pause</button>' });
  });
  return asked;
}

const row = (page: Page) => page.getByRole('main').getByRole('button', { name: /^Ausführung/ });

test('Ausführung: Zeile im Steckbrief, YouTube erst nach dem Antippen (E-305)', async ({ page }) => {
  const asked = await youtube(page);
  const blocked: string[] = [];
  page.on('console', (m) => {
    if (m.text().includes('Content Security Policy')) blocked.push(m.text());
  });
  await page.goto('./#/bibliothek/uebung/kb-swing');
  await expect(row(page)).toContainText('Video und Bewegungsstandard');
  await row(page).click();
  const sheet = page.getByRole('dialog', { name: 'KB Swing' });
  await expect(sheet.getByRole('heading', { name: 'Bewegungsstandard' })).toBeVisible();
  await expect(sheet.getByRole('listitem')).toHaveCount(2);
  await expect(sheet.getByRole('button', { name: 'Steckbrief' })).toHaveCount(0);
  expect(asked).toEqual([]);

  await sheet.getByRole('button', { name: 'Video auf YouTube: KB Swing' }).click();
  await expect(sheet.frameLocator('iframe').getByText('Player')).toBeVisible();
  expect(asked).toHaveLength(1);
  expect(asked[0]).toMatch(/^https:\/\/www\.youtube-nocookie\.com\/embed\/[\w-]{11}\?autoplay=1&playsinline=1&rel=0$/);
  await expect(sheet.getByRole('link', { name: 'Auf YouTube öffnen' })).toHaveAttribute('href', /^https:\/\/youtu\.be\/[\w-]{11}$/);
  expect(blocked).toEqual([]);
});

test('Ausführung mit der Tastatur: Der Player ist erreichbar, und der Fokus bleibt im Blatt (B-304)', async ({ page }) => {
  await youtube(page);
  await page.goto('./#/bibliothek/uebung/kb-swing');
  await row(page).press('Enter');
  const sheet = page.getByRole('dialog', { name: 'KB Swing' });
  await sheet.getByRole('button', { name: 'Video auf YouTube: KB Swing' }).press('Enter');
  const pause = sheet.frameLocator('iframe').getByRole('button', { name: 'Pause' });
  const link = sheet.getByRole('link', { name: 'Auf YouTube öffnen' });
  await expect(pause).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(pause).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(link).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(sheet.locator('iframe')).toBeFocused();
  // Rückwärts aus dem Player hinaus: nicht auf die verdeckte Seite dahinter.
  await page.keyboard.press('Shift+Tab');
  await expect.poll(() => page.evaluate(() => !!document.activeElement?.closest('[role=dialog]'))).toBe(true);
});

test('Ausführung ohne Internet: ein Satz statt eines leeren Rahmens (E-305)', async ({ page, context }) => {
  await page.goto('./#/bibliothek/uebung/kb-swing');
  await row(page).click();
  await context.setOffline(true);
  await page.getByRole('button', { name: 'Video auf YouTube: KB Swing' }).click();
  await expect(page.getByText('Kein Internet. Das Video läuft nur online.')).toBeVisible();
  await expect(page.locator('iframe')).toHaveCount(0);
});

test('Ausführung bearbeiten: Text und Link, Falsches wartet mit dem Speichern (E-305)', async ({ page }) => {
  await youtube(page);
  await page.goto('./#/bibliothek/uebung/back-squat');
  await expect(page.getByRole('heading', { name: 'Back Squat', level: 1 })).toBeVisible();
  await expect(row(page)).toHaveCount(0);
  await page.getByRole('button', { name: 'Bearbeiten' }).click();
  await expect(page.getByRole('link', { name: 'Auf YouTube suchen' })).toHaveAttribute('href', /search_query=Back%20Squat$/);

  const video = page.getByLabel(/^YouTube-Video/);
  await video.fill('Back Squat Video');
  await expect(page.getByText('Das ist kein Link zu einem YouTube-Video.')).toBeVisible();
  await page.getByRole('button', { name: 'Speichern' }).first().click();
  await expect(page.getByRole('heading', { name: 'Übung bearbeiten' })).toBeVisible();

  await video.fill('https://www.youtube.com/watch?v=aB3_-xYz901&t=1m30s');
  await expect(page.getByRole('button', { name: 'Video auf YouTube: Back Squat' })).toBeVisible();
  await expect(page.getByText('Das ist kein Link zu einem YouTube-Video.')).toHaveCount(0);
  await page.getByLabel(/^Bewegungsstandard/).fill('- Unten: tief\n\n- Oben: gestreckt');
  await page.getByRole('button', { name: 'Speichern' }).first().click();

  await row(page).click();
  await expect(page.getByRole('dialog').getByRole('listitem')).toHaveText(['Unten: tief', 'Oben: gestreckt']);
  await page.getByRole('button', { name: 'Video auf YouTube: Back Squat' }).click();
  await expect(page.locator('iframe')).toHaveAttribute('src', /aB3_-xYz901\?.*&start=90$/);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Bearbeiten' }).click();
  await expect(video).toHaveValue('https://youtu.be/aB3_-xYz901?t=90');
});

test('Ausführung im Briefing: Übung antippen, von dort in den Steckbrief (E-305)', async ({ page }) => {
  await page.goto('./#/start/std-fran');
  await page
    .getByRole('main')
    .getByRole('button', { name: /Thruster/ })
    .first()
    .click();
  const sheet = page.getByRole('dialog', { name: 'Thruster' });
  await expect(sheet.getByRole('heading', { name: 'Bewegungsstandard' })).toBeVisible();
  await sheet.getByRole('button', { name: /^Steckbrief/ }).click();
  await expect(page.getByRole('heading', { name: 'Thruster', level: 1 })).toBeVisible();
});
