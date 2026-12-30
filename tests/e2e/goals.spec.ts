import { expect, type Page, test } from './test';

// Wochenziele als Tabelle (E-325), Sätze aus docs/spezifikation/kalender.md „Wochenziele“. Heute ist Mi 23. Dezember 2026, Woche 52.
test.beforeEach(async ({ page }) => {
  // Vier Wochen wie am Handy; am PC sind es acht, siehe pc.spec.ts.
  await page.setViewportSize({ width: 390, height: 844 });
  await page.clock.install({ time: new Date('2026-12-23T12:00:00+01:00') });
});

const open = async (page: Page, day = '2026-12-23') => {
  await page.goto(`./#/kalender/${day}/ziele`);
  await expect(row(page, 'Einheiten')).toBeVisible();
};
const row = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const head = (page: Page, kw: number) => page.getByRole('button', { name: new RegExp(`^KW ${kw} `) });
const cell = (page: Page, name: string, week: number) => page.getByRole('button', { name: new RegExp(`^${name}, Woche ${week}: `) });
const entry = (page: Page) => page.getByRole('region', { name: 'Eingabe' });
const tap = (page: Page, name: string) => entry(page).getByRole('button', { name, exact: true }).click();
/** Was in einer Zeile steht, über Wochen: „5“, „–“ oder „2 · 200 Wdh“. */
const line = async (page: Page, name: string, weeks = [52, 53, 1, 2]) =>
  Promise.all(weeks.map(async (w) => (await cell(page, name, w).innerText()).replace('\n', ' · ')));

test('Vier Wochen ohne ATP-Name: eine Zeile gilt für alle, eine Zahl für ihre Woche; gespeichert wird zusammen', async ({ page }) => {
  await page.goto('./#/kalender/2026-12-23');
  await page.getByRole('button', { name: 'Ziele eintragen' }).click();
  await expect(page.getByRole('heading', { name: 'Woche 52 bis 2', exact: true })).toBeVisible();
  await expect(page.getByText('21. Dez – 17. Jan')).toBeVisible();
  // „Einheiten“ ist gewählt, ohne Namen steht das Datum des Montags da, und kein Band.
  await expect(row(page, 'Einheiten')).toHaveAttribute('aria-pressed', 'true');
  await expect(entry(page)).toContainText('Woche 52 bis 2');
  await expect(head(page, 53)).toHaveText(/KW 53\s*28\. Dez/);
  await expect(head(page, 52)).toHaveAttribute('aria-current', 'date');
  await tap(page, '5');
  await expect(entry(page).getByRole('button', { name: '5', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await cell(page, 'Einheiten', 2).click();
  await tap(page, '3');
  expect(await line(page, 'Einheiten')).toEqual(['5', '5', '5', '3']);
  // Verschiedenes: − und + ändern jedes um einen Schritt, eine Zahl setzt alle gleich.
  await row(page, 'Einheiten').click();
  await expect(entry(page).getByPlaceholder('3–5')).toBeVisible();
  await tap(page, 'Einheiten mehr');
  expect(await line(page, 'Einheiten')).toEqual(['6', '6', '6', '4']);
  await row(page, 'Minuten').click();
  await tap(page, '120');
  await tap(page, 'Minuten weniger');
  expect(await line(page, 'Minuten')).toEqual(['115', '115', '115', '115']);

  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByText('4 Wochen gespeichert')).toBeVisible();
  await expect(page.locator('dl > div').first()).toHaveText(/^0\/6\s*Einheiten\s*$/);
  await open(page);
  expect(await line(page, 'Einheiten')).toEqual(['6', '6', '6', '4']);
  await page.getByRole('button', { name: 'Rückgängig' }).click();
  await expect(cell(page, 'Einheiten', 52)).toHaveText('–');
  expect(await line(page, 'Einheiten')).toEqual(['–', '–', '–', '–']);
});

test('Ein zweiter Tipp nimmt die Wahl zurück, die Eingabe verschwindet', async ({ page }) => {
  await open(page);
  await row(page, 'Einheiten').click();
  await expect(entry(page)).toHaveCount(0);
  await cell(page, 'Squat', 53).click();
  await expect(entry(page)).toContainText('Woche 53');
  await cell(page, 'Squat', 53).click();
  await expect(entry(page)).toHaveCount(0);
  await head(page, 53).click();
  await expect(entry(page).getByRole('heading', { name: 'Woche 53' })).toBeVisible();
  await head(page, 53).click();
  await expect(entry(page)).toHaveCount(0);
});

test('Muster: alle auf einmal, Wdh-Ziel, eins für alle; 0 nimmt das Ziel weg', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Bewegungsmuster alle wählen' }).click();
  await expect(entry(page).getByRole('heading', { name: /^Alle Muster/ })).toBeVisible();
  await expect(entry(page).getByText('Wdh-Ziel')).toHaveCount(0);
  await tap(page, '1');
  expect(await line(page, 'Jump')).toEqual(['1', '1', '1', '1']);
  await tap(page, '0');
  expect(await line(page, 'Squat')).toEqual(['–', '–', '–', '–']);

  // Ein Wdh-Ziel ohne Einheiten macht daraus eine (B-331).
  await cell(page, 'Squat', 53).click();
  const reps = entry(page).getByRole('textbox', { name: 'Wdh-Ziel' });
  await reps.fill('200');
  await reps.press('Enter');
  expect(await line(page, 'Squat')).toEqual(['–', '1 · 200 Wdh', '–', '–']);
  // Unlesbares gilt nicht, das Feld zeigt wieder den Wert: Nichts sperrt Speichern (B-330).
  await reps.fill('abc');
  await reps.press('Enter');
  await expect(reps).toHaveValue('200');
  await tap(page, '2');
  await tap(page, 'Für alle Muster');
  expect(await line(page, 'Carry')).toEqual(['–', '2 · 200 Wdh', '–', '–']);
  await row(page, 'Carry').click();
  await expect(reps).toHaveAttribute('placeholder', 'gemischt');
  await cell(page, 'Carry', 53).click();
  // Leer heißt keins.
  await reps.fill('');
  await reps.press('Enter');
  expect(await line(page, 'Carry')).toEqual(['–', '2', '–', '–']);
  await cell(page, 'Squat', 53).click();
  await tap(page, '0');
  expect(await line(page, 'Squat')).toEqual(['–', '–', '–', '–']);
});

test('Eine getippte Zahl gilt für das, was gewählt war, auch wenn man gleich weitertippt oder speichert (P-42)', async ({ page }) => {
  await open(page);
  await cell(page, 'Squat', 53).click();
  await entry(page).getByRole('textbox', { name: 'Wdh-Ziel' }).fill('200');
  await cell(page, 'Hinge', 1).click();
  expect(await line(page, 'Squat')).toEqual(['–', '1 · 200 Wdh', '–', '–']);
  expect(await line(page, 'Hinge')).toEqual(['–', '–', '–', '–']);
  await entry(page).getByRole('textbox', { name: 'Hinge' }).fill('7');
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByText('2 Wochen gespeichert')).toBeVisible();
  await open(page);
  expect(await line(page, 'Hinge')).toEqual(['–', '–', '7', '–']);
});

test('Ganze Woche: wie davor, minus 40 %, nach rechts übertragen, leeren; Namen bleiben; Schritt zurück', async ({ page }) => {
  await open(page);
  const undo = page.getByRole('button', { name: 'Schritt zurück' });
  await expect(undo).toHaveCount(0);
  await head(page, 52).click();
  // Die Woche davor hat nichts, diese auch nicht: kein Übertragen, kein Leeren.
  await expect(entry(page).getByRole('button')).toHaveText(['Mesozyklus anlegen']);
  await page.getByRole('textbox', { name: 'ATP-Woche' }).fill('Base 3 · W1 · Build');
  await expect(head(page, 52)).toHaveText(/KW 52\s*Build/);
  await cell(page, 'Einheiten', 52).click();
  await tap(page, '5');
  await cell(page, 'Minuten', 52).click();
  await tap(page, '120');
  await cell(page, 'Hinge', 52).click();
  await tap(page, '3');
  await head(page, 52).click();
  await tap(page, 'Auf Woche 53 bis 2 übertragen');
  expect(await line(page, 'Einheiten')).toEqual(['5', '5', '5', '5']);
  expect(await line(page, 'Hinge')).toEqual(['3', '3', '3', '3']);
  await expect(head(page, 53)).toHaveText(/KW 53\s*28\. Dez/);
  await head(page, 2).click();
  await tap(page, 'Woche 1 minus 40 %');
  expect(await line(page, 'Einheiten')).toEqual(['5', '5', '5', '3']);
  expect(await line(page, 'Minuten')).toEqual(['120', '120', '120', '70']);
  await tap(page, 'Leeren');
  expect(await line(page, 'Minuten')).toEqual(['120', '120', '120', '–']);
  await tap(page, 'Wie Woche 1');
  expect(await line(page, 'Minuten')).toEqual(['120', '120', '120', '120']);

  // Jede Änderung einzeln zurück, ein getippter Name ist eine; danach ist nichts mehr zu speichern.
  for (const minutes of ['–', '70', '120', '–']) {
    await undo.click();
    expect((await line(page, 'Minuten'))[3]).toBe(minutes);
  }
  for (let i = 0; i < 4; i++) await undo.click();
  await expect(undo).toHaveCount(0);
  await expect(head(page, 52)).toHaveText(/KW 52\s*21\. Dez/);
  await page.getByRole('button', { name: 'Abbrechen' }).click();
  await expect(page.getByRole('heading', { name: 'Woche 52', level: 1 })).toBeVisible();
});

test('Mesozyklus: sein Band begrenzt die Zeile auf seine Wochen; ein freier Name steht im Kopf', async ({ page }) => {
  await open(page);
  await head(page, 53).click();
  await page.getByRole('textbox', { name: 'ATP-Woche' }).fill('Urlaub');
  await expect(head(page, 53)).toHaveText(/KW 53\s*Urlaub/);
  await head(page, 1).click();
  await page.getByRole('textbox', { name: 'ATP-Woche' }).fill('Base 3 · W1 · Build');
  await head(page, 2).click();
  await page.getByRole('textbox', { name: 'ATP-Woche' }).fill('Base 3 · W2 · Deload');
  const band = page.getByRole('button', { name: 'Base 3', exact: true });
  await band.click();
  await expect(entry(page)).toContainText('EinheitenWoche 1 bis 2');
  await tap(page, '4');
  expect(await line(page, 'Einheiten')).toEqual(['–', '–', '4', '4']);
  await band.click();
  await tap(page, '2');
  expect(await line(page, 'Einheiten')).toEqual(['2', '2', '2', '2']);
});

test('Geht ein Ziel nicht auf, steht es unter der Tabelle; speichern geht trotzdem', async ({ page }) => {
  await open(page);
  await tap(page, '4');
  const hint = page.getByText('Woche 53 hat nur 4 Einheiten, aber 5× Lunge.');
  await cell(page, 'Lunge', 53).click();
  await tap(page, '4');
  await expect(hint).toHaveCount(0);
  await tap(page, '5');
  await expect(hint).toBeVisible();
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByText('4 Wochen gespeichert')).toBeVisible();
});

test('Blättern: um so viele Wochen, wie dastehen; Geändertes davor bleibt und wird mitgespeichert', async ({ page }) => {
  await open(page);
  await tap(page, '5');
  await page.getByRole('button', { name: '4 Wochen später' }).click();
  await expect(page.getByRole('heading', { name: 'Woche 3 bis 6', exact: true })).toBeVisible();
  await tap(page, '3');
  await head(page, 3).click();
  await expect(entry(page).getByRole('button', { name: 'Wie Woche 2' })).toBeVisible();
  // Eine einzelne Woche bleibt beim Blättern nicht gewählt, denn sie steht nicht mehr da.
  await page.getByRole('button', { name: '4 Wochen früher' }).click();
  await expect(entry(page)).toHaveCount(0);
  expect(await line(page, 'Einheiten')).toEqual(['5', '5', '5', '5']);
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByText('8 Wochen gespeichert')).toBeVisible();
  await page.goto('./#/kalender/2027-02-10');
  await expect(page.locator('dl > div').first()).toHaveText(/^0\/3\s*Einheiten\s*$/);
});

for (const [width, height] of [
  [360, 640],
  [390, 844],
] as const)
  test(`Die Eingabe verdeckt die gewählte Zeile nie, der Kopf der Wochen bleibt zu sehen (${width} px, P-12)`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width, height });
    await open(page);
    for (const name of ['Minuten', 'Squat', 'Core', 'Jump', 'Lunge']) {
      await row(page, name).click();
      await expect(async () => {
        const [cells, dock, week] = await Promise.all([
          cell(page, name, 52).boundingBox(),
          entry(page).boundingBox(),
          head(page, 52).boundingBox(),
        ]);
        if (!cells || !dock || !week) throw new Error(`${name} fehlt`);
        expect(cells.y + cells.height).toBeLessThanOrEqual(dock.y);
        expect(cells.y).toBeGreaterThanOrEqual(week.y + week.height - 1);
        expect(week.y).toBeGreaterThanOrEqual(0);
        expect(dock.y + dock.height).toBeLessThanOrEqual(height + 1);
      }).toPass({ timeout: 2000 });
    }
    // Alles steht genau unter seiner Woche (B-128), nichts ragt hinaus.
    const spots = await page
      .locator('main button[aria-label*=", Woche 1: "]')
      .evaluateAll((all) => all.map((e) => e.getBoundingClientRect().x));
    expect(spots).toHaveLength(11);
    expect(new Set(spots).size).toBe(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });

/** Woche 51: für den 17. geplant und verpasst. Woche 52: am 22. gemacht (30 min), für den 25. geplant. Woche 53: zweimal geplant. Alles ist Pull. */
const seed = async (page: Page) => {
  await page.goto('./#/heute');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.evaluate(
    () =>
      new Promise<void>((res, rej) => {
        const r = indexedDB.open('workout-builder');
        r.onerror = () => rej(r.error);
        r.onsuccess = () => {
          const tx = r.result.transaction(['history', 'plans', 'goals'], 'readwrite');
          const entries = [{ id: 'e', exerciseId: 'pull-up', name: 'Pull-up', measure: 'reps', dose: { mode: 'fixed', value: 10 } }];
          const format = { kind: 'amrap', durationSec: 1200 };
          const modules = [{ id: 'm', role: 'Hauptteil', title: '', format, entries, transition: { kind: 'direct' } }];
          const workout = { id: 'w', name: 'Test', modules };
          const results = [{ moduleIndex: 0, startMs: 0, endMs: 60_000, splitsMs: [60_000], rounds: 1, capped: false, skipped: false }];
          const done = { id: 'h', workoutId: 'w', date: '2026-12-22', endedAt: 1, grossMs: 30 * 60_000, results, workout, v: 1 };
          tx.objectStore('history').put(done);
          for (const date of ['2026-12-17', '2026-12-25', '2026-12-28', '2026-12-30'])
            tx.objectStore('plans').put({ id: date, date, workout, createdAt: 1, v: 1 });
          for (const [week, units] of [
            ['2026-12-14', 2],
            ['2026-12-21', 3],
            ['2026-12-28', 1],
          ] as const)
            tx.objectStore('goals').put({ week, units: 3, minutes: 60, patterns: { pull: { units } }, v: 1 });
          tx.oncomplete = () => res();
          tx.onerror = () => rej(tx.error);
        };
      }),
  );
  await page.reload();
};

test('Unter jeder Zahl steht, was gemacht und geplant ist; der Balken endet beim Ziel und folgt ihm sofort (E-326)', async ({ page }) => {
  await seed(page);
  await open(page, '2026-12-14');
  /** Felder des Balkens: gemacht, geplant, offen. */
  const bar = (name: string, week: number) =>
    Promise.all(['.done', '.planned', '.open'].map((kind) => cell(page, name, week).locator(kind).count()));
  const label = (name: string, week: number) => cell(page, name, week).getAttribute('aria-label');

  // Verpasstes zählt nicht. Ohne Ziel gibt es keinen Balken.
  expect(await bar('Pull', 51)).toEqual([0, 0, 2]);
  expect(await label('Pull', 51)).toBe('Pull, Woche 51: 2');
  expect(await bar('Pull', 52)).toEqual([1, 1, 1]);
  expect(await label('Pull', 52)).toBe('Pull, Woche 52: 3, 1 gemacht, 1 geplant');
  // Mehr geplant als nötig: Der Balken ist voll, der Vorleser hört beides.
  expect(await bar('Pull', 53)).toEqual([0, 1, 0]);
  expect(await label('Pull', 53)).toBe('Pull, Woche 53: 1, 2 geplant');
  expect(await bar('Pull', 1)).toEqual([0, 0, 0]);
  expect(await bar('Squat', 52)).toEqual([0, 0, 0]);
  expect(await bar('Einheiten', 52)).toEqual([1, 1, 1]);
  expect(await label('Minuten', 52)).toMatch(/^Minuten, Woche 52: 60, 30 gemacht, ≈ 2\d geplant$/);
  expect(await bar('Minuten', 52)).toEqual([1, 1, 1]);

  // Ein neues Ziel ändert ihn sofort; ab fünf ist er in der ganzen Zeile durchgehend.
  await cell(page, 'Pull', 52).click();
  await tap(page, '4');
  expect(await bar('Pull', 52)).toEqual([1, 1, 2]);
  await tap(page, '1');
  expect(await bar('Pull', 52)).toEqual([1, 0, 0]);
  await tap(page, '5');
  expect(await bar('Pull', 52)).toEqual([1, 1, 1]);
  expect(await bar('Pull', 51)).toEqual([0, 0, 1]);
  await tap(page, '0');
  expect(await bar('Pull', 52)).toEqual([0, 0, 0]);

  // Der Balken der Minuten ist so hoch wie sein Ziel im Vergleich der Wochen.
  const height = async (week: number) => (await cell(page, 'Minuten', week).locator('.column').boundingBox())?.height ?? 0;
  expect(await height(51)).toBe(await height(52));
  await cell(page, 'Minuten', 52).click();
  await tap(page, '120');
  expect(await height(52)).toBe(2 * (await height(51)));
  // Auch neben einem viel höheren Ziel bleibt zu sehen, was offen ist: Voll sieht nur aus, was erreicht ist (B-334).
  await tap(page, '60');
  await cell(page, 'Minuten', 53).click();
  await entry(page).getByRole('textbox', { name: 'Minuten' }).fill('1500');
  await entry(page).getByRole('textbox', { name: 'Minuten' }).press('Enter');
  const parts = await cell(page, 'Minuten', 52)
    .locator('.column > :is(.done, .planned)')
    .evaluateAll((all) => all.map((e) => e.getBoundingClientRect().height));
  expect(parts).toHaveLength(2);
  expect(Math.min(...parts)).toBeGreaterThanOrEqual(3);
  expect((await height(52)) - parts.reduce((a, b) => a + b, 0)).toBeGreaterThanOrEqual(3);
});
