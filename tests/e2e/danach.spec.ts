import { expect, test } from './test';

// Danach (E-145, E-146): bewerten, Steigern annehmen, 1RM annehmen; übernommen wird erst beim Speichern.
// Testwerte allgemein (E-007). Daten werden direkt in die Datenbank gelegt und dann neu geladen.
test('bewertet ein Workout, steigert die Stange und nimmt das 1RM an', async ({ page }) => {
  await page.clock.install();
  await page.goto('./#/start');
  await expect(page.getByRole('heading', { name: 'Start', level: 1 })).toBeVisible();
  await page.evaluate(
    () =>
      new Promise<void>((res, rej) => {
        const r = indexedDB.open('workout-builder');
        r.onerror = () => rej(r.error);
        r.onsuccess = () => {
          const tx = r.result.transaction(['exercises', 'workouts'], 'readwrite');
          const ex = tx.objectStore('exercises');
          const g = ex.get('front-squat');
          g.onsuccess = () => ex.put({ ...g.result, oneRm: { kg: 70, date: '2026-01-01' }, weights: { heavy: 60 } });
          const entry = { id: 'c', exerciseId: 'front-squat', name: 'Front Squat', measure: 'reps', dose: { mode: 'fixed', value: 5 } };
          tx.objectStore('workouts').put({
            id: 'e2e-danach',
            name: 'Squat Test',
            status: 'saved',
            updatedAt: 1,
            v: 1,
            modules: [
              {
                id: 'm',
                role: 'Hauptteil',
                title: 'AMRAP',
                format: { kind: 'amrap', durationSec: 60 },
                entries: [{ ...entry, load: { range: 'Heavy', kg: 60 } }],
                transition: { kind: 'direct' },
              },
            ],
          });
          tx.oncomplete = () => res();
          tx.onerror = () => rej(tx.error);
        };
      }),
  );
  await page.goto('./#/start/e2e-danach');
  await page.reload();
  await page.getByRole('button', { name: 'Starten', exact: true }).click();
  await page.clock.fastForward(12_000);
  await page.getByRole('button', { name: 'Runde +1' }).click();
  await page.getByRole('button', { name: 'Mehr' }).click();
  await page.getByRole('button', { name: 'Workout beenden' }).click();
  await expect(page.getByRole('heading', { name: 'Geschafft' })).toBeVisible();

  await page.getByRole('radiogroup', { name: 'Sterne' }).getByRole('radio', { name: '5 von 5' }).click();
  // Das Wort zur Wahl ersetzt den Hinweis „Pflicht“ (E-192).
  await expect(page.getByText('Top', { exact: true })).toBeVisible();
  await expect(page.getByText('nur die Sterne sind Pflicht')).toBeHidden();
  // Auch die kleinen Schienen bleiben gut zu treffen (E-097).
  await page.getByRole('button', { name: /^Mehr bewerten/ }).click();
  const small = await page.getByRole('radiogroup', { name: 'Spaß' }).getByRole('radio').first().boundingBox();
  expect(small?.width).toBeGreaterThanOrEqual(44);
  expect(small?.height).toBeGreaterThanOrEqual(48);
  const size = page.viewportSize();
  await page.setViewportSize({ width: 360, height: 740 });
  const last = await page.getByRole('radiogroup', { name: 'Stimulus' }).getByRole('radio').last().boundingBox();
  expect((last?.x ?? 999) + (last?.width ?? 0)).toBeLessThanOrEqual(360 - 36);
  if (size) await page.setViewportSize(size);
  // Ziel-RPE aus 1RM 70 kg und 60 kg × 5 ist @8; @7 ist „zu leicht“.
  await page.getByRole('radiogroup', { name: 'RPE Front Squat' }).getByRole('radio', { name: 'RPE 7', exact: true }).click();
  await expect(page.getByText('zu leicht')).toBeVisible();
  await expect(page.getByText('Heavy 60 kg → 62,5 kg')).toBeVisible();
  await page.getByRole('button', { name: 'Ja', exact: true }).click();
  await expect(page.getByText('72,5 kg')).toBeVisible();
  await page.getByRole('button', { name: 'Annehmen' }).click();
  await page.getByRole('button', { name: 'Speichern' }).click();

  await page.goto('./#/bibliothek/uebung/front-squat');
  await expect(page.getByText('62,5 kg').first()).toBeVisible();
  await expect(page.getByText('72,5 kg').first()).toBeVisible();
});

test('Zusatz bewerten: Steigern auf die nächste Weste, 1RM als Gesamtlast (E-177)', async ({ page }) => {
  await page.clock.install();
  await page.goto('./#/start');
  await expect(page.getByRole('heading', { name: 'Start', level: 1 })).toBeVisible();
  await page.evaluate(
    () =>
      new Promise<void>((res, rej) => {
        const r = indexedDB.open('workout-builder');
        r.onerror = () => rej(r.error);
        r.onsuccess = () => {
          const tx = r.result.transaction(['exercises', 'workouts', 'locations', 'bodyweights'], 'readwrite');
          const ex = tx.objectStore('exercises');
          const g = ex.get('pull-up');
          g.onsuccess = () => ex.put({ ...g.result, bwOneRm: { kg: 100, date: '2026-01-01' }, bwTotals: { heavy: 90 } });
          tx.objectStore('bodyweights').put({ date: '2026-01-01', kg: 80 });
          const gear = { count: 1, rounding: 'down' };
          const items = [10, 15].map((kg) => ({ kg, count: 1 }));
          tx.objectStore('locations').put({
            id: 'gym',
            name: 'Home Gym',
            sets: [],
            rules: [],
            v: 3,
            gear: [
              { ...gear, id: 'eq-pullupBar', type: 'pullupBar', icon: 'pullupBar', builtin: 'pullupBar', load: { kind: 'none' } },
              { ...gear, id: 'eq-vest', type: 'vest', icon: 'vest', builtin: 'vest', load: { kind: 'fixed', items } },
            ],
          });
          const entry = { id: 'c', exerciseId: 'pull-up', name: 'Pull-up', measure: 'reps', dose: { mode: 'fixed', value: 5 } };
          tx.objectStore('workouts').put({
            id: 'e2e-zusatz',
            name: 'Pull Test',
            status: 'saved',
            place: 'gym',
            updatedAt: 1,
            v: 1,
            modules: [
              {
                id: 'm',
                role: 'Hauptteil',
                title: 'AMRAP',
                format: { kind: 'amrap', durationSec: 60 },
                entries: [{ ...entry, load: { range: 'Heavy', kind: 'added', kg: 10, total: 90 } }],
                transition: { kind: 'direct' },
              },
            ],
          });
          tx.oncomplete = () => res();
          tx.onerror = () => rej(tx.error);
        };
      }),
  );
  await page.goto('./#/start/e2e-zusatz');
  await page.reload();
  await page.getByRole('button', { name: 'Starten', exact: true }).click();
  await page.clock.fastForward(12_000);
  await page.getByRole('button', { name: 'Runde +1' }).click();
  await page.getByRole('button', { name: 'Mehr' }).click();
  await page.getByRole('button', { name: 'Workout beenden' }).click();

  await page.getByRole('radiogroup', { name: 'Sterne' }).getByRole('radio', { name: '5 von 5' }).click();
  await page.getByRole('radiogroup', { name: 'RPE Pull-up' }).getByRole('radio', { name: 'RPE 8', exact: true }).click();
  await expect(page.getByText('Heavy BW + 10 kg → BW + 15 kg')).toBeVisible();
  await page.getByRole('button', { name: 'Ja', exact: true }).click();
  // 90 kg × 5 @8 → 105,9 kg, der Zusatz abgerundet: BW + 25 kg.
  await expect(page.getByText('BW + 25 kg · bisher 100 kg')).toBeVisible();
  await page.getByRole('button', { name: 'Annehmen' }).click();
  await page.getByRole('button', { name: 'Speichern' }).click();

  await page.goto('./#/bibliothek/uebung/pull-up');
  await expect(page.getByRole('button', { name: /^Heavy 95 kg, BW \+ 15 kg/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^1RM/ })).toContainText('105 kg');
});
