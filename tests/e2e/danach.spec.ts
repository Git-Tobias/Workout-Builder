import { expect, test } from '@playwright/test';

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
          g.onsuccess = () => ex.put({ ...g.result, withWeights: true, oneRm: { kg: 70, date: '2026-01-01' }, weights: { heavy: 60 } });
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
