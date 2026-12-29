import { expect, type Page, test } from './test';

// Gemachte Workouts ansehen (docs/spezifikation/verlauf.md, E-180). Testwerte allgemein (E-007).
const NOW = new Date('2026-12-22T12:00:00+01:00');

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
          const tx = r.result.transaction(['workouts', 'history', 'plans'], 'readwrite');
          const wod = (id: string, name: string) => ({
            id,
            name,
            modules: [
              {
                id: 'm',
                role: 'Hauptteil',
                title: '',
                format: { kind: 'amrap', durationSec: 720 },
                entries: [
                  {
                    id: 'e',
                    exerciseId: 'front-squat',
                    name: 'Front Squat',
                    measure: 'reps',
                    dose: { mode: 'fixed', value: 5 },
                    load: { range: 'Heavy', kg: 60 },
                  },
                ],
                transition: { kind: 'direct' },
              },
            ],
          });
          const a = wod('wa', 'Squat Test');
          const b = wod('wb', 'Zweites');
          for (const w of [a, b]) tx.objectStore('workouts').put({ ...w, status: 'saved', updatedAt: w === a ? 2 : 1, v: 1 });
          const key = 'front-squat|external|60';
          const done = (id: string, w: typeof a, date: string, rounds: number, reps: number) =>
            tx.objectStore('history').put({
              id,
              workoutId: w.id,
              date,
              endedAt: Date.parse(`${date}T10:00:00Z`),
              grossMs: 745_000,
              results: [{ moduleIndex: 0, startMs: 0, endMs: 720_000, splitsMs: [], rounds, capped: false, skipped: false }],
              workout: w,
              review: {
                stars: 4,
                scale: 'rx',
                rpe: { [key]: 9 },
                targets: { [key]: 8 },
                extraReps: { 0: reps },
                note: 'Ruhiger anfangen.',
              },
              v: 1,
            });
          done('h1', a, '2026-12-22', 6, 5);
          done('h2', a, '2026-12-10', 5, 12);
          done('h3', b, '2026-12-08', 7, 0);
          done('h4', a, '2025-11-20', 4, 0);
          tx.objectStore('plans').put({ id: 'p1', date: '2026-12-11', workout: b, createdAt: 1, v: 1 });
          tx.oncomplete = () => res();
          tx.onerror = () => rej(tx.error);
        };
      }),
  );
  await page.reload();
}

test('Heute: gemachtes Workout öffnet das Ergebnis; bearbeiten ändert Runden und Sterne, Zurück führt nach Heute', async ({ page }) => {
  await seed(page);
  await page.getByRole('button', { name: /^gemacht Squat Test/ }).click();
  await expect(page).toHaveURL(/#\/kalender\/ergebnis\/h1$/);
  await expect(page.getByRole('heading', { name: 'Squat Test', level: 1 })).toBeVisible();
  await expect(page.getByText('Di 22. Dez 2026', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Bestes Ergebnis bisher')).toBeVisible();
  await expect(page.getByText('zu schwer')).toBeVisible();
  await expect(page.getByText('Ruhiger anfangen.')).toBeVisible();
  await expect(page.getByText('3× gemacht, zuletzt heute')).toBeVisible();

  // Ohne Änderung führt Abbrechen gleich zurück, mit einer fragt es erst nach (E-249).
  await page.getByRole('button', { name: 'Bearbeiten' }).click();
  await page.getByRole('button', { name: 'Abbrechen' }).click();
  await page.getByRole('button', { name: 'Bearbeiten' }).click();
  await page.getByRole('radiogroup', { name: 'Sterne' }).getByRole('radio', { name: '1 von 5' }).click();
  await page.getByRole('button', { name: 'Abbrechen' }).click();
  await page.getByRole('dialog', { name: 'Änderungen verwerfen?' }).getByRole('button', { name: 'Verwerfen' }).click();
  await expect(page.getByRole('img', { name: '1 von 5' })).toHaveCount(0);

  await page.getByRole('button', { name: 'Bearbeiten' }).click();
  await page.getByRole('radiogroup', { name: 'Sterne' }).getByRole('radio', { name: '2 von 5' }).click();
  for (let i = 0; i < 2; i++) await page.getByRole('button', { name: 'Runden weniger' }).click();
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(page).toHaveURL(/#\/kalender\/ergebnis\/h1$/);
  await expect(page.locator('.big').first()).toHaveText('4 Runden + 5');
  await expect(page.getByText('Bestes Ergebnis bisher')).toHaveCount(0);
  await expect(page.getByRole('img', { name: '2 von 5' }).first()).toBeVisible();
  // Was nicht angefasst wurde, bleibt, auch das Urteil von damals.
  await expect(page.getByText('zu schwer')).toBeVisible();
  await expect(page.getByText('Ruhiger anfangen.')).toBeVisible();
  await page.getByRole('button', { name: 'Zurück' }).click();
  await expect(page).toHaveURL(/#\/heute$/);
});

test('Kalender „Verlauf“: alle Male je Monat, Eintrag löschen führt zurück zur Liste', async ({ page }) => {
  await seed(page);
  await page.goto('./#/kalender');
  await page.getByRole('radio', { name: 'Verlauf' }).click();
  await expect(page).toHaveURL(/#\/kalender\/2026-12-22\/verlauf$/);
  await expect(page.getByText('4 Workouts gemacht')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Dezember · 3' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'November 2025 · 1' })).toBeVisible();

  await page.getByRole('button', { name: /Zweites.*7 Runden/ }).click();
  await page.getByRole('button', { name: 'Bearbeiten' }).click();
  await page.getByRole('button', { name: 'Aus dem Verlauf löschen' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Löschen' }).click();
  await expect(page).toHaveURL(/#\/kalender\/2026-12-22\/verlauf$/);
  await expect(page.getByText('3 Workouts gemacht')).toBeVisible();
  await expect(page.getByRole('button', { name: /Zweites/ })).toHaveCount(0);
});

test('Verlauf durchsuchen: Name, Übung und Notiz; Zurück behält die Suche, neu geöffnet ist sie leer (E-302)', async ({ page }) => {
  await seed(page);
  await page.goto('./#/kalender/2026-12-22/verlauf');
  const field = page.getByRole('searchbox', { name: 'Workout, Übung oder Notiz' });
  const rows = page.locator('.list button');
  await expect(rows).toHaveCount(4);
  await field.fill('ruhiger frontsquat');
  await expect(page.getByText('4 von 4 Workouts')).toBeVisible();
  await field.fill('zweites');
  await expect(page.getByText('1 von 4 Workouts')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Dezember · 1' })).toBeVisible();
  await expect(rows).toHaveCount(1);

  await rows.first().click();
  await expect(page).toHaveURL(/#\/kalender\/ergebnis\/h3$/);
  await page.getByRole('button', { name: 'Zurück' }).click();
  await expect(field).toHaveValue('zweites');
  await expect(rows).toHaveCount(1);

  await field.fill('thruster');
  await expect(page.getByText('Kein Workout passt. Anders suchen.')).toBeVisible();
  await page.getByRole('button', { name: 'Suche zurücksetzen' }).click();
  await expect(rows).toHaveCount(4);

  await field.fill('zweites');
  await page.getByRole('radio', { name: 'Monat' }).click();
  await page.getByRole('radio', { name: 'Verlauf' }).click();
  await expect(field).toHaveValue('');
  await expect(rows).toHaveCount(4);
});

test('Kalender: Der Umschalter bleibt beim Wechseln unter dem Finger, auch im leeren Verlauf (B-303)', async ({ page }) => {
  for (const filled of [false, true]) {
    if (filled) await seed(page);
    const tops: number[] = [];
    for (const name of ['Woche', 'Monat', 'Fortschritt', 'Verlauf']) {
      await page.goto('./#/kalender/2026-12-22');
      await page.getByRole('radio', { name }).click();
      await expect(page.getByRole('radio', { name })).toBeChecked();
      tops.push((await page.getByRole('radiogroup', { name: 'Ansicht' }).first().boundingBox())?.y ?? 0);
    }
    expect(tops[0]).toBeGreaterThan(40);
    expect(new Set(tops.map(Math.round)).size, tops.join(' ')).toBe(1);
  }
});

test('Workout: „Verlauf“ ganz unten mit allen Malen; „Nochmal machen“ führt zurück ins Briefing', async ({ page }) => {
  await seed(page);
  await page.goto('./#/start/wa');
  const last = page.locator('main section').last();
  await expect(last.getByRole('heading', { name: 'Verlauf' })).toBeVisible();
  await expect(last).toContainText('3× gemacht, zuletzt heute');
  await expect(last.getByRole('button')).toHaveCount(3);
  await expect(last.getByRole('button', { name: /22\. Dez 2026/ })).toContainText('Bestes');
  await last.getByRole('button', { name: /10\. Dez 2026.*5 Runden \+ 12/ }).click();
  await expect(page).toHaveURL(/#\/kalender\/ergebnis\/h2$/);
  await expect(page.locator('[aria-current="true"]')).toContainText('Do 10. Dez 2026');
  await page.getByRole('button', { name: 'Nochmal machen' }).click();
  await expect(page).toHaveURL(/#\/start\/wa$/);
});

test('Vergangene Woche aus dem Monat: erster Tag mit Workout, darunter die übrigen Tage, gemacht und geplant', async ({ page }) => {
  await seed(page);
  await page.goto('./#/kalender/2026-12-22/monat');
  await page.getByRole('button', { name: /^KW 50/ }).click();
  await expect(page).toHaveURL(/#\/kalender\/2026-12-08$/);
  await expect(page.getByRole('button', { name: /^Zweites .*gemacht$/ })).toContainText('Brutto 12:25');
  const others = page.locator('section', { has: page.getByRole('heading', { name: 'Außerdem in dieser Woche' }) });
  // Je Workout eine Zeile; das verpasste hat darunter zwei Tasten (E-313).
  await expect(others.locator('.entry')).toHaveCount(2);
  await expect(others.locator('.entry').getByRole('button')).toHaveCount(4);
  await expect(others.getByRole('button', { name: /^Fr 11 Zweites/ })).toBeVisible();
  await others.getByRole('button', { name: /^Do 10 Squat Test/ }).click();
  await expect(page).toHaveURL(/#\/kalender\/ergebnis\/h2$/);
});

test('Steckbrief: „Verlauf“ der Übung ganz unten mit Workout, Last und RPE je Mal; Tipp öffnet das Ergebnis', async ({ page }) => {
  await seed(page);
  await page.goto('./#/bibliothek/uebung/front-squat');
  const last = page.locator('main section').last();
  await expect(last.getByRole('heading', { name: 'Verlauf' })).toBeVisible();
  await expect(last).toContainText('4× gemacht, zuletzt heute');
  await expect(last.getByRole('button')).toHaveCount(4);
  await last.getByRole('button', { name: /8\. Dez 2026.*Zweites.*60 kg.*Heavy · RPE 9/ }).click();
  await expect(page).toHaveURL(/#\/kalender\/ergebnis\/h3$/);
  await page.getByRole('button', { name: 'Zurück' }).click();
  await expect(page).toHaveURL(/#\/bibliothek\/uebung\/front-squat$/);

  await page.goto('./#/bibliothek/uebung/back-squat');
  await expect(page.getByRole('heading', { name: 'Back Squat', level: 1 })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Verlauf' })).toHaveCount(0);
});

test('Steckbrief: „In … Workouts“ zeigt eigene zuerst; fertige öffnen das Briefing, Zurück führt in den Steckbrief', async ({ page }) => {
  await seed(page);
  await page.goto('./#/bibliothek/uebung/front-squat');
  const card = page.locator('section', { has: page.getByRole('heading', { name: /^In \d+ Workouts$/ }) });
  await expect(card.getByRole('button').nth(0)).toContainText('Squat Test');
  await expect(card.getByRole('button').nth(0)).toContainText('3× · heute');
  await expect(card.getByRole('button').nth(1)).toContainText('Zweites');
  await card.getByRole('button', { name: /Squat Test/ }).click();
  await expect(page).toHaveURL(/#\/start\/wa$/);
  await page.getByRole('button', { name: 'Zurück' }).click();
  await expect(page).toHaveURL(/#\/bibliothek\/uebung\/front-squat$/);
});
