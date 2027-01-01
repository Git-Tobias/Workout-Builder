import { expect, type Page, test } from './test';

// Workouts nur aus Warm-up und Cool-down (E-338), Sätze aus docs/spezifikation/kalender.md. Heute ist Mi 23. Dezember 2026.
const NOTE = 'Nur Warm-up und Cool-down: zählt nicht für Woche und Fortschritt.';

/** Legt das Workout an, auf Wunsch auch als Plan für diese Tage. */
async function prepare(page: Page, days: readonly string[] = []): Promise<void> {
  await page.clock.install({ time: new Date('2026-12-23T12:00:00') });
  await page.goto('./#/start');
  await expect(page.getByRole('heading', { name: 'Start', level: 1 })).toBeVisible();
  await page.evaluate(
    (days) =>
      new Promise<void>((res, rej) => {
        const r = indexedDB.open('workout-builder');
        r.onerror = () => rej(r.error);
        r.onsuccess = () => {
          const tx = r.result.transaction(['workouts', 'plans'], 'readwrite');
          const entries = [{ id: 'a', exerciseId: 'air-squat', name: 'Air Squat', measure: 'reps', dose: { mode: 'fixed', value: 10 } }];
          const module = { title: '', format: { kind: 'amrap', durationSec: 120 }, entries, transition: { kind: 'direct' } };
          const modules = ['Warm-up', 'Cool-down'].map((role) => ({ ...module, id: role, role }));
          const workout = { id: 'e2e-prep', name: 'Vor dem Laufen', modules };
          tx.objectStore('workouts').put({ ...workout, status: 'saved', updatedAt: 1, v: 1 });
          for (const date of days) tx.objectStore('plans').put({ id: `p-${date}`, date, workout, createdAt: 1, v: 1 });
          tx.oncomplete = () => res();
          tx.onerror = () => rej(tx.error);
        };
      }),
    days,
  );
  await page.reload();
}

/** Das Fragezeichen sagt, was zählt (E-339). */
async function explained(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Erklärung: Warm-up und Cool-down' }).click();
  const help = page.getByRole('dialog', { name: 'Warm-up und Cool-down' });
  await expect(help.getByRole('row')).toHaveText([
    /^\s*Im Workout\s*Allein\s*$/,
    /^Einheit und Minuten\s*zählt\s*–\s*zählt nicht$/,
    /^Belastung\s*zählt\s*–\s*zählt nicht$/,
    /^Muster und Sätze\s*–\s*zählt nicht\s*–\s*zählt nicht$/,
    /^Verlauf\s*zählt\s*zählt$/,
  ]);
  await page.keyboard.press('Escape');
  await expect(help).toHaveCount(0);
}

test('Starten, ohne RPE bewerten, im Verlauf sehen: Die Woche zählt es nicht', async ({ page }) => {
  await prepare(page);
  await page.goto('./#/start/e2e-prep');
  await explained(page);
  await page.getByRole('button', { name: 'Starten', exact: true }).click();
  await page.clock.fastForward(300_000);
  await expect(page.getByRole('heading', { name: 'Geschafft' })).toBeVisible();
  await expect(page.getByText(NOTE)).toBeVisible();
  await expect(page.getByRole('radiogroup', { name: /RPE/ })).toHaveCount(0);
  await explained(page);
  await page.getByRole('radiogroup', { name: 'Sterne' }).getByRole('radio', { name: '4 von 5' }).click();
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByRole('heading', { name: 'Geschafft' })).toHaveCount(0);

  await page.goto('./#/heute');
  await expect(page.getByRole('button', { name: /^gemacht Vor dem Laufen/i })).toContainText('zählt nicht mit');
  await expect(page.getByRole('button', { name: /^Woche 52/ })).toContainText('noch nichts, was zählt');
  // Die Vorschläge bleiben stehen (E-339).
  await expect(page.getByRole('heading', { name: 'Was passt heute?' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Noch ein Workout?' })).toHaveCount(0);

  await page.goto('./#/kalender/2026-12-23');
  await expect(page.getByRole('button', { name: /^Vor dem Laufen/ })).toContainText('Brutto 4:00 · zählt nicht mit');
  await expect(page.getByRole('button', { name: 'Mi 23. Dez · heute', exact: true })).toBeVisible();
  await expect(page.locator('dl')).toHaveCount(0);

  await page.goto('./#/kalender/2026-12-23/verlauf');
  const row = page.getByRole('button', { name: /Vor dem Laufen/ });
  await expect(row).toContainText('zählt nicht mit');
  await row.click();
  await expect(page.getByText('Mi 23. Dez 2026 · zählt nicht mit')).toBeVisible();
  await explained(page);
  // Über dem ersten Modul steht nichts, also auch keine Linie (B-336).
  await expect(page.locator('.module').first()).toHaveCSS('border-top-width', '0px');
  await expect(page.locator('dl')).toHaveCount(1);
  await expect(page.locator('dl')).toHaveText(/^\s*4:00\s*Brutto\s*$/);
  await page.getByRole('button', { name: 'Bearbeiten' }).click();
  await expect(page.getByText(NOTE)).toBeVisible();
});

test('Einplanen und Verpasstes nachtragen: nur die Minuten sind Pflicht', async ({ page }) => {
  await prepare(page, ['2026-12-22', '2026-12-24']);
  await page.goto('./#/kalender/2026-12-22');
  await expect(page.getByRole('button', { name: /^Vor dem Laufen/ })).toContainText('verpasst · zählt nicht mit');
  await expect(page.getByRole('button', { name: /Do.*24.*Vor dem Laufen/ })).toContainText('zählt nicht mit');
  await expect(page.locator('dl')).toHaveCount(0);
  await page.getByRole('button', { name: 'Nachtragen: Vor dem Laufen' }).click();
  await expect(page.getByText(NOTE)).toBeVisible();
  await expect(page.getByRole('radiogroup', { name: /RPE/ })).toHaveCount(0);
  await page.getByRole('button', { name: 'Speichern', exact: true }).click();
  await expect(page.getByRole('alert')).toHaveText('Es fehlt noch: Minuten');
  await page.getByRole('textbox', { name: 'Minuten' }).fill('10');
  await page.getByRole('button', { name: 'Speichern', exact: true }).click();
  await expect(page.getByRole('button', { name: /^Vor dem Laufen/ })).toContainText('Brutto 10:00 · zählt nicht mit');
  await expect(page.locator('dl')).toHaveCount(0);
});

test('Planen schlägt am Tag eines Warm-ups etwas vor, darunter (E-339)', async ({ page }) => {
  await prepare(page, ['2026-12-23', '2026-12-24']);
  await page.goto('./#/heute');
  await expect(page.getByRole('button', { name: 'Briefing und Start' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Was passt heute?' })).toBeVisible();
  await page.goto('./#/kalender/2026-12-23/planen');
  const day = page.locator('li.day').nth(2);
  await expect(day.getByText('Vorschlag', { exact: true })).toBeVisible();
  const [warm, proposal] = [
    await day.getByRole('button', { name: 'Vor dem Laufen' }).boundingBox(),
    await day.locator('.proposal').boundingBox(),
  ];
  if (!warm || !proposal) throw new Error('Tag unvollständig');
  expect(proposal.y).toBeGreaterThan(warm.y + warm.height);
});

test('Nachtragen: Eine RPE von vor dem Wechsel zu einem Warm-up wird nicht mitgespeichert (B-335)', async ({ page }) => {
  await prepare(page);
  await page.goto('./#/kalender/2026-12-23/nachtragen');
  const pick = page.getByRole('button', { name: /wählen|Vor dem Laufen|Workout/ });
  await page.getByRole('radio', { name: 'RPE 8' }).click();
  await pick.first().click();
  await page.getByRole('dialog').getByText('Vor dem Laufen', { exact: true }).click();
  await expect(page.getByText(NOTE)).toBeVisible();
  await page.getByRole('textbox', { name: 'Minuten' }).fill('10');
  await page.getByRole('button', { name: 'Speichern', exact: true }).click();
  await expect(page.getByRole('button', { name: /^Vor dem Laufen/ })).toContainText('Brutto 10:00');
  const reviews = await page.evaluate(
    () =>
      new Promise<unknown[]>((res, rej) => {
        const r = indexedDB.open('workout-builder');
        r.onerror = () => rej(r.error);
        r.onsuccess = () => {
          const all = r.result.transaction('history').objectStore('history').getAll();
          all.onsuccess = () => res(all.result.map((e: { review: unknown }) => e.review));
          all.onerror = () => rej(all.error);
        };
      }),
  );
  expect(reviews).toHaveLength(1);
  expect(reviews[0]).not.toHaveProperty('sessionRpe');
});
