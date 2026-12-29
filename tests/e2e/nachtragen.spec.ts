import { expect, type Page, test } from './test';

// Nachtragen (E-215), Sätze aus docs/spezifikation/kalender.md und verlauf.md. Heute ist Mi 23. Dezember 2026.
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-23T12:00:00+01:00'));
  await page.goto('./#/kalender/2026-12-22');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});

/** Plan für gestern, schreibt am Formular vorbei. */
async function planYesterday(page: Page, warmUp = false): Promise<void> {
  await page.evaluate(
    (warmUp) =>
      new Promise<void>((res, rej) => {
        const r = indexedDB.open('workout-builder');
        r.onerror = () => rej(r.error);
        r.onsuccess = () => {
          const tx = r.result.transaction('plans', 'readwrite');
          const entries = [
            { id: 'a', exerciseId: 'air-squat', name: 'Kniebeuge von früher', measure: 'reps', dose: { mode: 'fixed', value: 20 } },
          ];
          const format = { kind: 'amrap', durationSec: 1200 };
          const workout = {
            id: 'hyrox',
            name: 'Hyrox',
            modules: [...(warmUp ? ['Warm-up'] : []), 'Hauptteil'].map((role) => {
              return { id: role, role, title: '', format, entries, transition: { kind: 'direct' } };
            }),
          };
          tx.objectStore('plans').put({ id: 'p', date: '2026-12-22', workout, createdAt: 1, v: 1 });
          tx.oncomplete = () => res();
          tx.onerror = () => rej(tx.error);
        };
      }),
    warmUp,
  );
  await page.reload();
}

const minutes = (page: Page) => page.getByRole('textbox', { name: 'Minuten' });
const save = (page: Page) => page.getByRole('button', { name: 'Speichern', exact: true }).click();

test('Freies Training: eintragen, zählt in der Woche, ansehen und ändern', async ({ page }) => {
  await page.getByRole('button', { name: 'Nachtragen' }).click();
  await expect(page.getByText('Di 22. Dez 2026')).toBeVisible();
  await page.getByRole('radio', { name: 'Freies Training' }).click();
  await save(page);
  await expect(page.getByRole('alert')).toHaveText('Es fehlt noch: Name, Minuten, Gesamt-RPE');

  await page.getByLabel('Name').fill('Lauf');
  await page.getByRole('button', { name: /^Bewegungsmuster/ }).click();
  // Ein ganzes Workout kann beide Richtungen haben (E-268).
  for (const name of ['Push H', 'Push V']) await page.getByRole('checkbox', { name }).click();
  for (const name of ['Push H', 'Push V']) await expect(page.getByRole('checkbox', { name })).toBeChecked();
  for (const name of ['Push H', 'Push V']) await page.getByRole('checkbox', { name }).click();
  await page.getByRole('checkbox', { name: 'Gait' }).click();
  await page.getByRole('button', { name: 'Fertig' }).click();
  await minutes(page).fill('60');
  await page.getByRole('radio', { name: 'RPE 6' }).click();
  await expect(page.getByRole('alert')).toHaveCount(0);
  await save(page);

  await expect(page.getByRole('button', { name: /^Lauf/ })).toContainText('Brutto 60:00 · Gait');
  await expect(page.locator('dl')).toContainText('360');
  // Zählt wie jedes Workout für die Woche (E-216).
  await expect(page.locator('dl > div').filter({ hasText: 'Minuten' }).locator('.value')).toHaveText('60');

  await page.getByRole('button', { name: /^Lauf/ }).click();
  await expect(page.getByText('Di 22. Dez 2026 · nachgetragen')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Verlauf' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Nochmal machen' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Bearbeiten' }).click();
  await minutes(page).fill('50');
  await save(page);
  await expect(page.locator('dl')).toContainText('300');

  await page.goto('./#/kalender/2026-12-22/fortschritt');
  await expect(page.getByRole('button', { name: /^Gait/ })).toContainText('ohne Menge');
});

test('Mehrere am selben Tag stehen in der Reihenfolge da, in der man sie nachträgt (B-229)', async ({ page }) => {
  const names = ['Morgens', 'Mittags', 'Nachmittags', 'Abends'];
  for (const name of names) {
    await page.getByRole('button', { name: 'Nachtragen' }).click();
    await page.getByRole('radio', { name: 'Freies Training' }).click();
    await page.getByLabel('Name').fill(name);
    await minutes(page).fill('20');
    await page.getByRole('radio', { name: 'RPE 6' }).click();
    await save(page);
    await expect(page.getByRole('button', { name: new RegExp(`^${name}`) })).toBeVisible();
  }
  const rows = page.getByRole('button', { name: /Brutto 20:00/ });
  await expect(rows).toHaveCount(4);
  expect((await rows.allTextContents()).map((text) => names.find((name) => text.includes(name)))).toEqual(names);
});

test('Ein geplantes Workout ist vorgewählt und gilt danach als gemacht', async ({ page }) => {
  await planYesterday(page);
  await page.getByRole('button', { name: 'Nachtragen: Hyrox' }).click();
  await expect(page.getByRole('button', { name: 'Workout: Hyrox' })).toBeVisible();
  await expect(page.getByText('geschätzt ≈ 20 min')).toBeVisible();
  // Namen und Gewichte wie im Briefing nach dem Steckbrief von heute (E-189, B-168).
  await expect(page.getByRole('button', { name: /Anpassen/ })).toContainText('Air Squat');
  // AMRAP: Runden geschätzt, bis man sie einträgt.
  await expect(page.getByText('geschätzt', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Runden mehr' }).click();
  await expect(page.getByText('geschätzt', { exact: true })).toHaveCount(0);
  await minutes(page).fill('22');
  await page.getByRole('radio', { name: 'RPE 8' }).click();
  await save(page);
  const row = page.getByRole('button', { name: /^Hyrox/ });
  await expect(row).toHaveCount(1);
  await expect(row).toContainText('Brutto 22:00 · Squat');
  await row.click();
  await expect(page.locator('p.big')).toHaveText(/^\d+ Runden$/);
});

test('Workout aus der Liste wählen; Zurück führt nicht ins Formular', async ({ page }) => {
  await page.getByRole('button', { name: 'Nachtragen' }).click();
  await page.getByRole('button', { name: 'Workout: Workout wählen' }).click();
  await page.getByRole('searchbox').fill('Cindy');
  await page.getByRole('dialog').getByRole('button', { name: /Cindy/ }).first().click();
  await expect(page.getByRole('button', { name: /^Workout: .*Cindy/ })).toBeVisible();
  await minutes(page).fill('20');
  await page.getByRole('radio', { name: 'RPE 9' }).click();
  await save(page);
  await expect(page.getByRole('button', { name: /Cindy/ })).toBeVisible();
  await page.getByRole('button', { name: /Cindy/ }).click();
  await expect(page.locator('p.big')).toHaveText(/^≈ \d+ Runden$/);
});

test('For Time mit der eigenen Uhr: Die Zeit lässt sich eintragen und steht im Ergebnis (E-257)', async ({ page }) => {
  await page.getByRole('button', { name: 'Nachtragen' }).click();
  await page.getByRole('button', { name: 'Workout: Workout wählen' }).click();
  await page.getByRole('searchbox').fill('Fran');
  await page.getByRole('dialog').getByRole('button', { name: /^Fran/ }).first().click();
  await minutes(page).fill('12');
  await page.getByRole('radio', { name: 'RPE 9' }).click();
  await page.getByRole('button', { name: /Anpassen$/ }).click();
  const sheet = page.getByRole('dialog', { name: 'Geschafft' });
  // Nichts vorausgefüllt: Die App hat keine Zeit gemessen.
  await expect(sheet.getByRole('textbox', { name: 'Zeit (min)' })).toHaveValue('');
  await sheet.getByRole('textbox', { name: 'Zeit (min)' }).fill('6');
  await sheet.getByRole('textbox', { name: 'Zeit (s)' }).fill('4');
  await sheet.getByRole('button', { name: 'Fertig' }).click();
  await expect(page.locator('section.card', { has: page.getByRole('button', { name: /Anpassen$/ }) })).toContainText('6:04');
  await save(page);
  await page.getByRole('button', { name: /^Fran/ }).click();
  await expect(page.locator('p.big')).toHaveText('6:04');
  await expect(page.locator('dl')).toContainText('12:00');
});

test('Nur heute und davor; ein Tag in der Zukunft in der Adresse gilt als heute', async ({ page }) => {
  await page.goto('./#/kalender/2026-12-24');
  await expect(page.getByRole('heading', { name: /24\. Dez/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Nachtragen' })).toHaveCount(0);
  await page.goto('./#/kalender/2027-01-01/nachtragen');
  await expect(page.getByText('Mi 23. Dez 2026')).toBeVisible();
});

test('Alles passt bei 360 px (P-12)', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await planYesterday(page);
  await page.getByRole('button', { name: 'Nachtragen: Hyrox' }).click();
  for (const kind of ['Workout', 'Freies Training']) {
    await page.getByRole('radio', { name: kind }).click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  }
});

test('Warm-up beim Nachtragen: eigene RPE, die Minuten teilt die App nach der Schätzung auf (E-280)', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await planYesterday(page, true);
  await page.getByRole('button', { name: 'Nachtragen: Hyrox' }).click();
  await minutes(page).fill('30');
  const warm = page.getByRole('radiogroup', { name: 'RPE Warm-up · AMRAP 20:00' });
  await warm.getByRole('radio', { name: 'RPE 4' }).click();
  await page.getByRole('radiogroup', { name: 'Gesamt-RPE' }).getByRole('radio', { name: 'RPE 8' }).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await save(page);
  // 15 × 4 + 15 × 8.
  await expect(page.locator('dl > div').filter({ hasText: 'Belastung' }).locator('.value')).toHaveText('180');
  await expect(page.locator('dl > div').filter({ hasText: 'Minuten' }).locator('.value')).toHaveText('30');

  // Nachgetragen, bevor es die eigene RPE gab: Der Anteil fehlt, bewerten geht trotzdem (B-256).
  await page.evaluate(
    () =>
      new Promise<void>((res, rej) => {
        const r = indexedDB.open('workout-builder');
        r.onerror = () => rej(r.error);
        r.onsuccess = () => {
          const tx = r.result.transaction('history', 'readwrite');
          const store = tx.objectStore('history');
          store.getAll().onsuccess = (ev) => {
            for (const e of (ev.target as IDBRequest).result) {
              for (const x of e.results) delete x.share;
              delete e.review.easyRpe;
              store.put(e);
            }
          };
          tx.oncomplete = () => res();
          tx.onerror = () => rej(tx.error);
        };
      }),
  );
  await page.reload();
  await expect(page.locator('dl > div').filter({ hasText: 'Belastung' }).locator('.value')).toHaveText('240');
  await page.getByRole('button', { name: /^Hyrox/ }).click();
  await page.getByRole('button', { name: 'Bearbeiten' }).click();
  await warm.getByRole('radio', { name: 'RPE 4' }).click();
  await save(page);
  await expect(page.locator('dl > div').filter({ hasText: 'Belastung' })).toContainText('180');
});
