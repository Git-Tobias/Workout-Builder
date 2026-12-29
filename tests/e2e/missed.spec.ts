import { expect, type Page, test } from './test';

// Verpasstes nachtragen oder nachholen (E-313), „1 ohne RPE“ je Tag (B-315), Sätze aus docs/spezifikation/kalender.md.
// Heute ist Mi 23. Dezember 2026; am Montag sind zwei Workouts verpasst, am Dienstag ist eines gemacht, ohne Gesamt-RPE.
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-23T12:00:00+01:00'));
  await page.goto('./#/kalender/2026-12-21');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.evaluate(
    () =>
      new Promise<void>((res, rej) => {
        const r = indexedDB.open('workout-builder');
        r.onerror = () => rej(r.error);
        r.onsuccess = () => {
          const tx = r.result.transaction(['plans', 'history'], 'readwrite');
          const entries = [{ id: 'a', exerciseId: 'air-squat', name: 'Air Squat', measure: 'reps', dose: { mode: 'fixed', value: 20 } }];
          const module = {
            id: 'm',
            role: 'Hauptteil',
            title: '',
            format: { kind: 'amrap', durationSec: 600 },
            entries,
            transition: { kind: 'direct' },
          };
          const w = (id: string, name: string) => ({ id, name, modules: [module] });
          for (const [id, name] of [
            ['a', 'Alpha'],
            ['b', 'Beta'],
          ] as const)
            tx.objectStore('plans').put({ id: `p-${id}`, date: '2026-12-21', workout: w(id, name), createdAt: 1, v: 1 });
          tx.objectStore('history').put({
            id: 'h',
            workoutId: 'c',
            date: '2026-12-22',
            endedAt: Date.parse('2026-12-22'),
            grossMs: 600_000,
            results: [{ moduleIndex: 0, startMs: 0, endMs: 600_000, splitsMs: [], rounds: 5, capped: false, skipped: false }],
            workout: w('c', 'Gamma'),
            v: 1,
          });
          tx.oncomplete = () => res();
          tx.onerror = () => rej(tx.error);
        };
      }),
  );
  await page.reload();
});

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: true });

test('Nachtragen unter einem verpassten Workout wählt genau dieses; „Anderes nachtragen“ wählt nichts', async ({ page }) => {
  await button(page, 'Nachtragen: Beta').click();
  await expect(button(page, 'Workout: Beta')).toBeVisible();
  await page.reload();
  await expect(button(page, 'Workout: Beta')).toBeVisible();
  await page.getByRole('textbox', { name: 'Minuten' }).fill('12');
  await page.getByRole('radio', { name: 'RPE 8' }).click();
  await button(page, 'Speichern').click();
  // Der Plan ist damit gemacht, nur Alpha bleibt verpasst.
  await expect(page.getByRole('button', { name: /^Beta Brutto 12:00/ })).toBeVisible();
  await expect(page.getByText(/^verpasst/)).toHaveCount(1);

  // Auch wenn nur noch eines verpasst ist, meint „Anderes“ ein anderes.
  await button(page, 'Anderes nachtragen').click();
  await expect(button(page, 'Workout: Workout wählen')).toBeVisible();
});

test('Auf heute legen: bleibt in der Woche, zählt als geplant, mit Rückgängig', async ({ page }) => {
  // Auch aus „Außerdem in dieser Woche“, von heute aus.
  await page.goto('./#/kalender/2026-12-23');
  await expect(page.getByRole('heading', { name: /23\. Dez/ })).toBeVisible();
  await button(page, 'Auf heute legen: Alpha').click();
  await expect(page.getByText('Auf Mi 23. Dez verschoben')).toBeVisible();
  await expect(page).toHaveURL(/#\/kalender\/2026-12-23$/);
  await expect(button(page, 'Auf heute legen: Alpha')).toHaveCount(0);
  await expect(page.getByText('+1 geplant').first()).toBeVisible();
  await button(page, 'Rückgängig').click();
  await expect(button(page, 'Auf heute legen: Alpha')).toBeVisible();
});

test('Nur unter Verpasstem: Gemachtes und Geplantes hat die Tasten nicht, der Tag heißt „Nachtragen“', async ({ page }) => {
  await page.goto('./#/kalender/2026-12-22');
  await expect(button(page, 'Nachtragen')).toBeVisible();
  await expect(page.getByRole('button', { name: /: Gamma$/ })).toHaveCount(0);
});

test('Planen und Umplanen: ein Tag sagt, dass eine Gesamt-RPE fehlt (B-315)', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('./#/kalender/2026-12-23/planen');
  await expect(page.locator('li.day').nth(1)).toContainText('1 ohne RPE');
  await expect(page.locator('li.day').nth(0)).not.toContainText('ohne RPE');
  await button(page, 'Alpha · verpasst').click();
  await expect(page.getByRole('dialog').getByRole('listitem').nth(1)).toContainText('1 ohne RPE');
});

test('Auf heute legen: Lässt es sich nicht speichern, steht der Grund unter diesem Workout (P-19)', async ({ page }) => {
  await expect(button(page, 'Auf heute legen: Beta')).toBeVisible();
  await page.evaluate(() => {
    IDBObjectStore.prototype.put = () => {
      throw new DOMException('voll', 'QuotaExceededError');
    };
  });
  await button(page, 'Auf heute legen: Beta').click();
  const entry = page.locator('.entry', { has: button(page, 'Auf heute legen: Beta') });
  await expect(entry.getByRole('alert')).toContainText('Der Plan ließ sich nicht speichern:');
  await expect(page.getByRole('alert')).toHaveCount(1);
});
