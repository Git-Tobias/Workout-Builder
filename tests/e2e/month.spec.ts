import { expect, type Page, test } from './test';

// Monat (E-309), Sätze aus docs/spezifikation/kalender.md. Heute ist Mi 23. Dezember 2026, Woche 52.
const LONG = 'Base 3 · W1 · Schwerpunkt Klimmzüge, Laufen und lange Beine';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-23T12:00:00+01:00'));
  await page.goto('./#/heute');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.evaluate(
    (long) =>
      new Promise<void>((res, rej) => {
        const r = indexedDB.open('workout-builder');
        r.onerror = () => rej(r.error);
        r.onsuccess = () => {
          const tx = r.result.transaction(['history', 'plans', 'goals'], 'readwrite');
          const entries = [{ id: 'e', exerciseId: 'pull-up', name: 'Pull-up', measure: 'reps', dose: { mode: 'fixed', value: 10 } }];
          const format = { kind: 'forTime', rounds: 1 };
          const workout = {
            id: 'w',
            name: 'Test',
            modules: [{ id: 'm', role: 'Hauptteil', title: '', format, entries, transition: { kind: 'direct' } }],
          };
          const results = [{ moduleIndex: 0, startMs: 0, endMs: 60_000, splitsMs: [60_000], rounds: 0, capped: false, skipped: false }];
          for (const date of ['2026-11-30', '2026-12-04', '2026-12-15'])
            tx.objectStore('history').put({ id: date, workoutId: 'w', date, endedAt: 1, grossMs: 30 * 60_000, results, workout, v: 1 });
          for (const date of ['2026-12-10', '2026-12-25', '2027-01-02'])
            tx.objectStore('plans').put({ id: date, date, workout, createdAt: 1, v: 1 });
          const goal = (week: string, atp: string, units: number, minutes: number) =>
            tx.objectStore('goals').put({ week, atp, units, minutes, patterns: {}, v: 1 });
          goal('2026-11-30', 'Base 2 · W1 · Build', 2, 100);
          goal('2026-12-07', 'Base 2 · W2 · Deload', 3, 60);
          goal('2026-12-21', long, 5, 120);
          goal('2026-12-28', 'Base 3 · W2 · Build', 4, 110);
          // Nur Ziele für Muster (B-332).
          tx.objectStore('goals').put({ week: '2027-01-18', patterns: { pull: { units: 2 }, squat: { units: 0, reps: 80 } }, v: 1 });
          tx.oncomplete = () => res();
          tx.onerror = () => rej(tx.error);
        };
      }),
    LONG,
  );
  await page.goto('./#/kalender/2026-12-23/monat');
  await page.reload();
});

const week = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

test('Jede Woche nennt ATP-Name, Einheiten und Minuten; sie gelten für die ganze Woche, die Summe für den Monat', async ({ page }) => {
  await expect(page.getByText('2026 · 2 gemacht · 1 geplant')).toBeVisible();
  // Der 30. November zählt mit: 2 Einheiten, 60 Minuten.
  await expect(week(page, 'KW 49 Base 2 · W1 · Build 2/2 Einheiten Ziel erreicht · 60/100 min')).toBeVisible();
  // Verpasstes ist nicht geplant.
  await expect(week(page, 'KW 50 Base 2 · W2 · Deload 0/3 Einheiten · 0/60 min')).toBeVisible();
  // Ohne Ziel und ohne Namen.
  await expect(week(page, 'KW 51 1 Einheit · 30 min')).toBeVisible();
  await expect(week(page, `KW 52 ${LONG} 0/5 Einheiten · 0/120 min · 1 geplant`)).toHaveAttribute('aria-current', 'date');
  await expect(week(page, 'KW 53 Base 3 · W2 · Build Ziel 4 Einheiten · 110 min · 1 geplant')).toBeVisible();
  // Im November steht dieselbe Woche mit denselben Zahlen.
  await page.getByRole('button', { name: 'Voriger Monat' }).click();
  await expect(week(page, 'KW 49 Base 2 · W1 · Build 2/2 Einheiten Ziel erreicht · 60/100 min')).toBeVisible();
  // Weder Ziel noch Gemachtes noch Geplantes.
  await expect(week(page, 'KW 45')).toBeVisible();
});

test('Bei 360 px kürzt ein langer Name, nichts ragt hinaus', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  const name = page.getByText(LONG);
  await expect(name).toBeVisible();
  expect(await name.evaluate((e) => e.scrollWidth > e.clientWidth)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('Eine Woche nur mit Zielen für Muster nennt sie (B-332); „Ziele planen“ beginnt in dieser Woche, sonst im Monat vorn (E-325)', async ({
  page,
}) => {
  const plan = page.getByRole('button', { name: 'Ziele planen' });
  await plan.click();
  await expect(page.getByRole('heading', { name: /^Woche 52 bis/, exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Abbrechen' }).click();
  await page.getByRole('button', { name: 'Nächster Monat' }).click();
  await expect(week(page, 'KW 3 Ziel für 2 Muster')).toBeVisible();
  await plan.click();
  await expect(page.getByRole('heading', { name: /^Woche 53 bis/, exact: true })).toBeVisible();
});
