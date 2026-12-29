import type { Locator } from '@playwright/test';
import { expect, type Page, test } from './test';

// Tasten in einer sonst leeren Zeile reichen über die ganze Breite (E-233); lange Namen in Planen bleiben neben dem + (B-178).

/** Tippt mitten in die Zeile der Taste, weit rechts von ihrem Wort. */
async function tapBeside(page: Page, button: Locator) {
  await button.scrollIntoViewIfNeeded();
  const box = await button.boundingBox();
  if (!box) throw new Error('Taste fehlt');
  await page.mouse.click(box.x + box.width * 0.75, box.y + box.height / 2);
}

test('„+ Übung“ und „+ Nachtragen“ gehen auch neben dem Wort (E-233)', async ({ page }) => {
  await page.goto('./#/bibliothek/workouts');
  await page.getByRole('button', { name: 'Neues Workout' }).click();
  const add = page.getByRole('button', { name: 'Übung', exact: true });
  const card = page.locator('section.module');
  await expect(add).toBeVisible();
  // Innen bleibt nur der Abstand der Karte frei.
  expect((await add.boundingBox())?.width).toBeGreaterThan(((await card.boundingBox())?.width ?? 0) - 40);

  await page.goto('./#/kalender');
  await tapBeside(page, page.getByRole('button', { name: 'Nachtragen' }));
  await expect(page.getByRole('button', { name: 'Speichern' })).toBeVisible();
});

test('Planen: am leeren Tag öffnet die ganze Karte die Auswahl, sonst nur das + (E-233)', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 17, 12));
  // Nächste Woche: alle Tage noch vor uns, einer ohne Vorschlag (B-312).
  await page.goto('./#/kalender/2026-12-23/planen');
  await expect(page.getByText('Vorschlag', { exact: true }).first()).toBeVisible();
  const empty = await page.locator('li.day').evaluateAll((all) => all.findIndex((d) => !d.querySelector('.proposal')));
  const day = page.locator('li.day').nth(empty);
  const middle = async () => {
    await day.scrollIntoViewIfNeeded();
    const box = await day.boundingBox();
    if (!box) throw new Error('Tag fehlt');
    await page.mouse.click(box.x + box.width / 2, box.y + box.height - 6);
  };
  const sheet = page.getByRole('dialog', { name: /^Workout für / });
  await middle();
  await expect(sheet).toBeVisible();
  await sheet.locator('.rowbtn').first().click();
  await expect(day.locator('.chip.planned')).toBeVisible();
  await middle();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('Planen: ein langer Name bleibt neben dem +, im Blatt steht er ganz (B-178, E-232, P-12)', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.clock.setFixedTime(new Date(2026, 11, 17, 12));
  const name = 'Langhantel-Komplex mit Ruderintervallen und Farmer Carry zum Schluss';
  await page.goto('./#/kalender/2026-12-17/planen');
  await expect(page.getByRole('heading', { name: 'Woche 51 planen' })).toBeVisible();
  await page.evaluate(
    (name) =>
      new Promise<void>((res, rej) => {
        const r = indexedDB.open('workout-builder');
        r.onerror = () => rej(r.error);
        r.onsuccess = () => {
          const tx = r.result.transaction('plans', 'readwrite');
          const entry = { id: 'e', exerciseId: 'push-up', name: 'Push-up', measure: 'reps', dose: { mode: 'fixed', value: 10 } };
          const module = {
            id: 'm',
            role: 'Hauptteil',
            title: '',
            format: { kind: 'amrap', durationSec: 600 },
            entries: [entry],
            transition: { kind: 'direct' },
          };
          tx.objectStore('plans').put({ id: 'p', date: '2026-12-18', workout: { id: 'w', name, modules: [module] }, createdAt: 1, v: 1 });
          tx.oncomplete = () => res();
          tx.onerror = () => rej(tx.error);
        };
      }),
    name,
  );
  await page.reload();
  const day = page.locator('li.day', { has: page.getByRole('button', { name: 'Workout hinzufügen · Fr 18. Dez' }) });
  const chip = day.getByRole('button', { name, exact: true });
  const a = await chip.boundingBox();
  const b = await day.getByRole('button', { name: /^Workout hinzufügen/ }).boundingBox();
  if (!a || !b) throw new Error('Tag fehlt');
  expect(a.x + a.width).toBeLessThan(b.x);

  await chip.click();
  const title = page.getByRole('dialog', { name }).getByRole('heading', { name, exact: true });
  await expect(title).toBeVisible();
  expect(await title.evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true);
});
