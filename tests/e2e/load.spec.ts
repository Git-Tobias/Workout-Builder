import { expect, type Page, test } from './test';

// Belastung steuern (E-214), Sätze aus docs/spezifikation/kalender.md. Heute ist Mi 23. Dezember 2026, Woche 52.
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-23T12:00:00+01:00'));
  await page.goto('./#/heute');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await seed(page);
});

/** Drei Wochen je ein Workout mit Air Squats (240, 160, 200), diese Woche gestern Hyrox (720), am Freitag dasselbe geplant (AMRAP 20). */
async function seed(page: Page): Promise<void> {
  await page.evaluate(
    () =>
      new Promise<void>((res, rej) => {
        const r = indexedDB.open('workout-builder');
        r.onerror = () => rej(r.error);
        r.onsuccess = () => {
          const tx = r.result.transaction(['history', 'plans', 'workouts'], 'readwrite');
          const w = {
            id: 'hyrox',
            name: 'Hyrox',
            modules: [
              {
                id: 'm',
                role: 'Hauptteil',
                title: '',
                format: { kind: 'amrap', durationSec: 1200 },
                entries: [
                  { id: 'a', exerciseId: 'air-squat', name: 'Air Squat', measure: 'reps', dose: { mode: 'fixed', value: 20 } },
                  { id: 'b', exerciseId: 'push-up', name: 'Push-up', measure: 'reps', dose: { mode: 'fixed', value: 5 } },
                ],
                transition: { kind: 'direct' },
              },
            ],
          };
          const done = (date: string, minutes: number, sessionRpe: number) =>
            tx.objectStore('history').put({
              id: `h-${date}`,
              workoutId: w.id,
              date,
              endedAt: Date.parse(date),
              grossMs: minutes * 60_000,
              results: [{ moduleIndex: 0, startMs: 0, endMs: 60_000, splitsMs: [], rounds: 9, capped: false, skipped: false }],
              workout: w,
              review: { stars: 4, rpe: {}, extraReps: {}, sessionRpe },
              v: 1,
            });
          done('2026-12-01', 30, 8);
          done('2026-12-08', 20, 8);
          done('2026-12-15', 25, 8);
          done('2026-12-22', 90, 8);
          tx.objectStore('workouts').put({ ...w, status: 'saved', updatedAt: 1, v: 1 });
          tx.objectStore('plans').put({ id: 'p', date: '2026-12-25', workout: w, createdAt: 1, v: 1 });
          tx.oncomplete = () => res();
          tx.onerror = () => rej(tx.error);
        };
      }),
  );
  await page.goto('./#/kalender/2026-12-23');
  await page.reload();
}

test('Woche und Planen: geschätzte Belastung, eigener Schnitt, Belastung je Tag, Nachbartage', async ({ page }) => {
  await expect(page.locator('dl')).toContainText('≈ 160 geplant');
  await expect(page.getByText('Schnitt aus 3 der 4 Wochen davor: 200')).toBeVisible();

  await page.getByRole('button', { name: 'Planen', exact: true }).click();
  await expect(page.getByText('Schnitt aus 3 der 4 Wochen davor: 200')).toBeVisible();
  const day = (d: number) => page.locator('li.day').nth(d - 21);
  await expect(day(22)).toContainText('Belastung 720');
  await expect(day(25)).toContainText('Belastung ≈ 160');
  await expect(day(24).locator('.load')).toHaveCount(0);

  // Zwischen Hyrox gestern und dem Plan am Freitag.
  await page.getByRole('button', { name: 'Workout hinzufügen · Mi 23. Dez · heute' }).click();
  const sheet = page.getByRole('dialog');
  await expect(sheet.getByText('Am Tag davor: Squat 180 Wdh · Push 45 Wdh · Belastung 720')).toBeVisible();
  await expect(sheet.getByText('Am Tag danach')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Workout hinzufügen · Do 24. Dez' }).click();
  await expect(sheet.getByText(/^Am Tag danach: Squat\s≈\s\d+\sWdh · Push\s≈\s\d+\sWdh · Belastung\s≈\s160$/)).toBeVisible();
  await expect(sheet.getByText(/^≈\s\d+\smin · Belastung\s≈\s\d+$/).first()).toBeVisible();
});

test('Fortschritt: Schnitt und Geplantes im Diagramm, Belastung je Muster', async ({ page }) => {
  await page.goto('./#/kalender/2026-12-23/fortschritt');
  await page.getByRole('radio', { name: '1.320 Belastung' }).click();
  // Der Schnitt nennt seine Wochen: „davor“ läse sich hier wie vor dem Zeitraum (B-326).
  await expect(page.getByText('Schnitt aus 3 der Wochen 48 bis 51: 200')).toBeVisible();
  await expect(page.getByText('Woche 49 bis 52 ≈ 160 geplant')).toBeVisible();
  await expect(page.getByRole('radio', { name: 'Woche 52: Belastung 720 · 1 Einheit · ≈ 160 geplant' })).toBeVisible();

  await page.getByRole('button', { name: /^Squat/ }).click();
  await expect(page.getByRole('heading', { name: 'Je Woche' })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Hyrox 22\. Dez · Belastung 720 180 Wdh$/ })).toBeVisible();
  await page.getByRole('radiogroup', { name: 'Squat je Woche' }).getByRole('radio', { name: 'Belastung' }).click();
  await expect(page.getByText('Belastung aller Workouts mit Squat, nicht nur von Squat')).toBeVisible();
  // Die Wahl gilt auch für das nächste Muster.
  await page.getByRole('button', { name: /^Push/ }).click();
  await expect(page.getByText('Belastung aller Workouts mit Push, nicht nur von Push')).toBeVisible();
  await expect(page.getByRole('radio', { name: 'Woche 52: Belastung 720 · 1 Einheit', exact: true })).toBeVisible();
});

test('Alles passt bei 360 px, auch vierstellige Zahlen (P-12)', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  for (const view of ['', '/planen', '/fortschritt']) {
    await page.goto(`./#/kalender/2026-12-23${view}`);
    if (view === '/fortschritt') await page.getByRole('radio', { name: '1.320 Belastung' }).click();
    await expect(page.getByText(/^Schnitt aus 3 der (4 Wochen davor|Wochen 48 bis 51): 200$/)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  }
});
