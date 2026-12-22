import { expect, type Page, test } from '@playwright/test';

// Geplantes Workout nur für einen Tag anpassen (docs/spezifikation/start.md, E-183). Testwerte allgemein (E-007).
const NOW = new Date('2026-12-22T12:00:00+01:00');

/** Ein eigenes Workout „Squat Test“ (AMRAP 12), geplant für Do 24. und Sa 26. Dezember; dazu Cindy am Freitag. */
async function seed(page: Page) {
  await page.clock.setFixedTime(NOW);
  await page.goto('./#/heute');
  await expect(page.getByRole('heading', { name: 'Heute', level: 1 })).toBeVisible();
  await page.evaluate(
    () =>
      new Promise<void>((res, rej) => {
        const r = indexedDB.open('workout-builder');
        r.onerror = () => rej(r.error);
        r.onsuccess = () => {
          const tx = r.result.transaction(['workouts', 'plans'], 'readwrite');
          const entry = {
            id: 'e',
            exerciseId: 'front-squat',
            name: 'Front Squat',
            measure: 'reps',
            dose: { mode: 'fixed', value: 5 },
            load: { range: 'Heavy', kg: 60 },
          };
          const format = { kind: 'amrap', durationSec: 720 };
          const modules = [{ id: 'm', role: 'Hauptteil', title: '', format, entries: [entry], transition: { kind: 'direct' } }];
          const w = { id: 'wa', name: 'Squat Test', modules };
          tx.objectStore('workouts').put({ ...w, status: 'saved', updatedAt: 1, v: 1 });
          tx.objectStore('plans').put({ id: 'p1', date: '2026-12-24', workout: w, createdAt: 1, v: 1 });
          tx.objectStore('plans').put({ id: 'p2', date: '2026-12-26', workout: w, createdAt: 1, v: 1 });
          tx.oncomplete = () => res();
          tx.onerror = () => rej(tx.error);
        };
      }),
  );
  await page.reload();
}

const shorten = async (page: Page) => {
  await page.getByRole('button', { name: /^Hauptteil/ }).click();
  const sheet = page.getByRole('dialog');
  for (let i = 0; i < 8; i++) await sheet.getByRole('button', { name: 'Dauer in Minuten weniger' }).click();
  await sheet.getByRole('button', { name: 'Fertig' }).click();
};

test('Anpassen gilt nur für den Tag; Original und andere Tage bleiben', async ({ page }) => {
  await seed(page);
  await page.goto('./#/kalender/2026-12-24');
  await page.getByRole('button', { name: 'Squat Test öffnen', exact: true }).click();
  await expect(page).toHaveURL(/#\/start\/p1$/);
  await expect(page.getByRole('button', { name: 'Umplanen' })).toBeVisible();
  await expect(page.getByText(/weicht vom Original ab/)).toHaveCount(0);

  await page.getByRole('button', { name: 'Anpassen' }).click();
  await expect(page).toHaveURL(/#\/start\/p1\/anpassen$/);
  await expect(page.getByText('Für Do 24. Dez', { exact: true })).toBeVisible();
  await expect(page.getByText('1 Modul · wie das Original')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Workout löschen' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Ins Original übernehmen' })).toHaveCount(0);
  await shorten(page);
  await expect(page.getByText('1 Modul · weicht vom Original ab')).toBeVisible();
  await page.getByRole('button', { name: 'Speichern' }).click();

  await expect(page).toHaveURL(/#\/start\/p1$/);
  await expect(page.getByText('Für Do 24. Dez · weicht vom Original ab')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Hauptteil · AMRAP 8:00' })).toBeVisible();
  await page.goto('./#/start/p2');
  await expect(page.getByRole('heading', { name: 'Hauptteil · AMRAP 12:00' })).toBeVisible();
  await page.goto('./#/start/wa');
  await expect(page.getByRole('heading', { name: 'Hauptteil · AMRAP 12:00' })).toBeVisible();
});

test('„Ins Original übernehmen“ fragt nach und ändert nur das Original', async ({ page }) => {
  await seed(page);
  await page.goto('./#/start/p1/anpassen');
  await shorten(page);
  await page.getByRole('button', { name: 'Ins Original übernehmen' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Abbrechen' }).click();
  await expect(page.getByText('1 Modul · weicht vom Original ab')).toBeVisible();
  await page.getByRole('button', { name: 'Ins Original übernehmen' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Übernehmen' }).click();
  await expect(page.getByText('1 Modul · wie das Original')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Ins Original übernehmen' })).toHaveCount(0);
  await page.goto('./#/start/wa');
  await expect(page.getByRole('heading', { name: 'Hauptteil · AMRAP 8:00' })).toBeVisible();
  await page.goto('./#/start/p2');
  await expect(page.getByRole('heading', { name: 'Hauptteil · AMRAP 12:00' })).toBeVisible();
});

test('Unvollständiger Plan startet nicht, sondern öffnet seinen Editor; Klassiker ohne „Ins Original übernehmen“', async ({ page }) => {
  await seed(page);
  await page.goto('./#/start/p1/anpassen');
  await page.getByRole('textbox', { name: 'Name des Workouts' }).fill('');
  await page.getByRole('button', { name: 'Ins Original übernehmen' }).click();
  await expect(page.getByRole('alert')).toContainText('Zum Starten fehlt noch');
  await page.getByRole('button', { name: 'Zurück' }).click();
  await expect(page).toHaveURL(/#\/start\/p1$/);
  await page.getByRole('button', { name: 'Starten', exact: true }).click();
  await expect(page).toHaveURL(/#\/start\/p1\/anpassen$/);
  await expect(page.getByRole('alert')).toContainText('Zum Starten fehlt noch');

  // Ohne abgewiesenen Start drängt der Editor nicht; ein eigenes Workout verhält sich gleich (B-102).
  await page.getByRole('button', { name: 'Zurück' }).click();
  await page.getByRole('button', { name: 'Anpassen' }).click();
  await expect(page.getByText('1 Modul · weicht vom Original ab')).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
  await page.goto('./#/bibliothek/workout/wa');
  await page.getByRole('textbox', { name: 'Name des Workouts' }).fill('');
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(page).toHaveURL(/#\/bibliothek\/workouts$/);
  await page.goto('./#/start/wa');
  await page.getByRole('button', { name: 'Starten', exact: true }).click();
  await expect(page).toHaveURL(/#\/bibliothek\/workout\/wa$/);
  await expect(page.getByRole('alert')).toContainText('Zum Starten fehlt noch');

  await page.goto('./#/kalender/2026-12-25/planen');
  await page.getByRole('button', { name: /^Workout hinzufügen · Fr 25/ }).click();
  const sheet = page.getByRole('dialog');
  await sheet.getByRole('radio', { name: 'Alle Workouts' }).click();
  await sheet.getByRole('searchbox', { name: 'Workout suchen' }).fill('cindy');
  await sheet.getByText('Cindy', { exact: true }).click();
  await page.goto('./#/kalender/2026-12-25');
  await page.getByRole('button', { name: 'Cindy öffnen', exact: true }).click();
  await page.getByRole('button', { name: 'Anpassen' }).click();
  await expect(page.getByText('1 Modul · wie das Original')).toBeVisible();
  await page.getByRole('textbox', { name: 'Name des Workouts' }).fill('Cindy kurz');
  await expect(page.getByText('1 Modul · weicht vom Original ab')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Ins Original übernehmen' })).toHaveCount(0);
});
