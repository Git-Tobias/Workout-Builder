import { expect, type Page, test } from './test';

// Umplanen (docs/spezifikation/kalender.md, E-237). Mittwoch, 23. Dezember; Testwerte allgemein (E-007).
const NOW = new Date('2026-12-23T12:00:00+01:00');
const LONG = 'Ein sehr langer Name für ein Workout mit Rudern, Laufen und Burpees';

/** „Squat Test“ liegt am Fr 25., „Lauf Test“ am Sa 26. Dezember, der lange Name verpasst am Mo 14. */
async function seed(page: Page) {
  await page.clock.setFixedTime(NOW);
  await page.goto('./#/heute');
  await expect(page.getByRole('heading', { name: 'Heute', level: 1 })).toBeVisible();
  await page.evaluate(
    (long) =>
      new Promise<void>((res, rej) => {
        const r = indexedDB.open('workout-builder');
        r.onerror = () => rej(r.error);
        r.onsuccess = () => {
          const tx = r.result.transaction('plans', 'readwrite');
          const plan = (id: string, date: string, name: string, exerciseId: string) => {
            const entry = { id: 'e', exerciseId, name: exerciseId, measure: 'reps', dose: { mode: 'fixed', value: 5 } };
            const format = { kind: 'amrap', durationSec: 720 };
            const modules = [{ id: 'm', role: 'Hauptteil', title: '', format, entries: [entry], transition: { kind: 'direct' } }];
            tx.objectStore('plans').put({ id, date, workout: { id: `w${id}`, name, modules }, createdAt: 1, v: 1 });
          };
          plan('p1', '2026-12-25', 'Squat Test', 'front-squat');
          plan('p2', '2026-12-26', 'Lauf Test', 'push-up');
          plan('p3', '2026-12-14', long, 'front-squat');
          tx.oncomplete = () => res();
          tx.onerror = () => rej(tx.error);
        };
      }),
    LONG,
  );
  await page.reload();
}
const sheetOf = (page: Page, name = 'Squat Test') => page.getByRole('dialog', { name, exact: true });
const day = (page: Page, label: string) => page.getByRole('dialog').getByRole('listitem').filter({ hasText: label });

test('Briefing nennt den Tag; ein Tipp legt das Workout um, „Rückgängig“ wieder zurück', async ({ page }) => {
  await seed(page);
  await page.goto('./#/start/p1');
  await expect(page.getByText('Geplant für Fr 25. Dez', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Umplanen' }).click();
  const sheet = sheetOf(page);
  await expect(sheet.getByRole('heading', { name: 'Woche 52 · diese Woche' })).toBeVisible();

  // Man sieht, was an jedem Tag liegt; der eigene und vergangene Tage sind keine Ziele.
  await expect(day(page, 'Fr25')).toContainText('Squat Test');
  await expect(day(page, 'Fr25')).toContainText('bisher');
  await expect(day(page, 'Sa26')).toContainText('Lauf Test');
  await expect(day(page, 'So27')).toContainText('frei');
  await expect(sheet.getByRole('button', { name: /^Auf .* legen$/ })).toHaveCount(4);
  for (const label of ['Mo21', 'Di22', 'Fr25']) await expect(day(page, label).getByRole('button')).toHaveCount(0);

  // Die ganze Zeile ist antippbar, auch links beim Datum.
  await sheet.getByRole('button', { name: 'Auf Sa 26. Dez legen' }).click({ position: { x: 10, y: 10 } });
  await expect(sheet).toHaveCount(0);
  await expect(page).toHaveURL(/#\/start\/p1$/);
  await expect(page.getByText('Geplant für Sa 26. Dez', { exact: true })).toBeVisible();
  await expect(page.getByRole('status').filter({ hasText: 'Auf Sa 26. Dez verschoben' })).toBeVisible();

  // Es kommt dazu und ersetzt nichts.
  await page.getByRole('button', { name: 'Umplanen' }).click();
  await expect(day(page, 'Sa26')).toContainText('Lauf Test');
  await expect(day(page, 'Sa26')).toContainText('Squat Test');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Rückgängig' }).click();
  await expect(page.getByText('Geplant für Fr 25. Dez', { exact: true })).toBeVisible();
});

test('In eine andere Woche, auf heute; vor die aktuelle Woche geht es nicht', async ({ page }) => {
  await seed(page);
  await page.goto('./#/start/p1');
  await page.getByRole('button', { name: 'Umplanen' }).click();
  const sheet = sheetOf(page);
  const back = sheet.getByRole('button', { name: 'Vorige Woche' });
  await expect(back).toBeDisabled();
  await sheet.getByRole('button', { name: 'Nächste Woche' }).click();
  await expect(sheet.getByRole('heading', { name: 'Woche 53', exact: true })).toBeVisible();
  await expect(sheet.getByText('28. Dez – 3. Jan')).toBeVisible();
  await expect(sheet.getByRole('button', { name: /^Auf .* legen$/ })).toHaveCount(7);
  await sheet.getByRole('button', { name: 'Auf Fr 1. Jan legen' }).click();
  await expect(page.getByText('Geplant für Fr 1. Jan', { exact: true })).toBeVisible();

  // Das Blatt beginnt in der Woche des Plans; zurück geht es bis zur aktuellen.
  await page.getByRole('button', { name: 'Umplanen' }).click();
  await expect(sheet.getByRole('heading', { name: 'Woche 53', exact: true })).toBeVisible();
  await back.click();
  await expect(back).toBeDisabled();
  await sheet.getByRole('button', { name: 'Auf Mi 23. Dez · heute legen' }).click();
  await expect(page.getByText('Geplant für heute, Mi 23. Dez', { exact: true })).toBeVisible();
});

test('Verpasstes beginnt in der aktuellen Woche; ein langer Name bleibt im Bild', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await seed(page);
  await page.goto('./#/start/p3');
  await expect(page.getByText('Geplant für Mo 14. Dez', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Umplanen' }).click();
  const sheet = sheetOf(page, LONG);
  await expect(sheet.getByRole('heading', { name: 'Woche 52 · diese Woche' })).toBeVisible();
  await expect(sheet.getByRole('button', { name: /^Auf .* legen$/ })).toHaveCount(5);
  await sheet.getByRole('button', { name: 'Auf Do 24. Dez legen' }).click();
  await page.getByRole('button', { name: 'Umplanen' }).click();
  await expect(day(page, 'Do24')).toContainText(LONG);
  expect(await sheet.evaluate((e) => e.scrollWidth - e.clientWidth)).toBe(0);
  const tag = await day(page, 'Do24').getByText('bisher').boundingBox();
  expect((tag?.x ?? 0) + (tag?.width ?? 0)).toBeLessThanOrEqual(340);
});

test('Aus dem Plan nehmen führt vor das Briefing und lässt sich rückgängig machen', async ({ page }) => {
  await seed(page);
  await page.goto('./#/kalender/2026-12-25');
  await page.getByRole('button', { name: 'Squat Test öffnen', exact: true }).click();
  await page.getByRole('button', { name: 'Umplanen' }).click();
  await page.getByRole('button', { name: 'Aus dem Plan nehmen' }).click();
  await expect(page).toHaveURL(/#\/kalender\/2026-12-25$/);
  await expect(page.getByRole('button', { name: 'Squat Test öffnen', exact: true })).toHaveCount(0);
  await expect(page.getByRole('status').filter({ hasText: 'Squat Test entfernt' })).toBeVisible();
  await page.getByRole('button', { name: 'Rückgängig' }).click();
  await expect(page.getByRole('button', { name: 'Squat Test öffnen', exact: true })).toBeVisible();
});

test('In Planen öffnet der Chip dasselbe Blatt', async ({ page }) => {
  await seed(page);
  await page.goto('./#/kalender/2026-12-23/planen');
  await page.getByRole('button', { name: 'Squat Test', exact: true }).click();
  await sheetOf(page).getByRole('button', { name: 'Auf So 27. Dez legen' }).click();
  await expect(sheetOf(page)).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Woche 52 planen' })).toBeVisible();
  await expect(page.locator('li.day').last().getByRole('button', { name: 'Squat Test', exact: true })).toBeVisible();
  await expect(page.getByRole('status').filter({ hasText: 'Auf So 27. Dez verschoben' })).toBeVisible();
});

test('Lässt es sich nicht speichern, steht der Grund im offenen Blatt', async ({ page }) => {
  await seed(page);
  await page.goto('./#/start/p1');
  await page.getByRole('button', { name: 'Umplanen' }).click();
  await page.evaluate(() => {
    IDBObjectStore.prototype.put = () => {
      throw new Error('Speicher voll');
    };
  });
  await sheetOf(page).getByRole('button', { name: 'Auf So 27. Dez legen' }).click();
  await expect(sheetOf(page).getByRole('alert')).toContainText('Der Plan ließ sich nicht speichern');
  await expect(page.getByText('Geplant für Fr 25. Dez', { exact: true })).toBeVisible();
});
