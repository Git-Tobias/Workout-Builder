import { expect, type Page, test } from './test';

// Reiter „Fortschritt“ (E-203), Sätze aus docs/spezifikation/kalender.md. Heute ist Mi 23. Dezember 2026, Woche 52.
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-23T12:00:00+01:00'));
  await page.goto('./#/heute');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await seed(page);
});

/** Je Woche ein Workout mit Ring Rows, dazu zwei Pull-up-Workouts, ein Lauf, ein Plan für Freitag und Ziele für drei Wochen. */
async function seed(page: Page): Promise<void> {
  await page.evaluate(
    () =>
      new Promise<void>((res, rej) => {
        const r = indexedDB.open('workout-builder');
        r.onerror = () => rej(r.error);
        r.onsuccess = () => {
          const tx = r.result.transaction(['history', 'plans', 'goals'], 'readwrite');
          const workout = (name: string, exerciseId: string, value: number, measure = 'reps') => ({
            id: exerciseId,
            name,
            modules: [
              {
                id: 'm',
                role: 'Hauptteil',
                title: '',
                format: { kind: 'forTime', rounds: 1 },
                entries: [{ id: 'e', exerciseId, name: exerciseId, measure, dose: { mode: 'fixed', value } }],
                transition: { kind: 'direct' },
              },
            ],
          });
          const done = (date: string, w: ReturnType<typeof workout>, minutes = 1, sessionRpe?: number) =>
            tx.objectStore('history').put({
              id: `h-${date}`,
              workoutId: w.id,
              date,
              endedAt: 1,
              grossMs: minutes * 60_000,
              results: [{ moduleIndex: 0, startMs: 0, endMs: 60_000, splitsMs: [60_000], rounds: 0, capped: false, skipped: false }],
              workout: w,
              ...(sessionRpe ? { review: { stars: 4, scale: 'rx', rpe: {}, extraReps: {}, sessionRpe } } : {}),
              v: 1,
            });
          done('2026-12-01', workout('Rudern A', 'ring-row', 30));
          done('2026-12-08', workout('Rudern B', 'ring-row', 40));
          done('2026-12-15', workout('Klimmzug A', 'pull-up', 25));
          done('2026-12-21', workout('Klimmzug B', 'pull-up', 35), 30, 8);
          done('2026-12-22', workout('Lauf', 'run', 5000, 'meters'), 45);
          tx.objectStore('plans').put({ id: 'p', date: '2026-12-25', workout: workout('Rudern C', 'ring-row', 50), createdAt: 1, v: 1 });
          for (const week of ['2026-12-07', '2026-12-14', '2026-12-21'])
            tx.objectStore('goals').put({ week, units: 3, minutes: 60, patterns: { pull: { units: 2 } }, v: 1 });
          tx.oncomplete = () => res();
          tx.onerror = () => rej(tx.error);
        };
      }),
  );
  await page.goto('./#/kalender/2026-12-23/fortschritt');
  await page.reload();
}

const row = (page: Page, family: string) => page.getByRole('button', { name: new RegExp(`^${family} `) });
const pull = (page: Page) => row(page, 'Pull');
const period = (page: Page) => page.locator('.page-sub');
/** Die vier Zahlen des Zeitraums, zugleich die Wahl des Diagramms. */
const totals = (page: Page) => page.getByRole('radiogroup', { name: 'Diagramm' }).getByRole('radio');
const total = (page: Page, name: RegExp) => page.getByRole('radiogroup', { name: 'Diagramm' }).getByRole('radio', { name });
const weeks = (page: Page, group = 'Woche wählen') => page.getByRole('radiogroup', { name: group, exact: true }).getByRole('radio');
const week = (page: Page, says: string, group = 'Woche wählen') =>
  page.getByRole('radiogroup', { name: group, exact: true }).getByRole('radio', { name: says, exact: true });
const show = (page: Page, view: 'Einheiten' | 'Bereiche' | 'Figur') =>
  page.getByRole('radiogroup', { name: 'Ansicht' }).getByRole('radio', { name: view }).click();
async function choose(page: Page, span: string): Promise<void> {
  await page.getByRole('button', { name: /^Zeitraum: / }).click();
  await page.getByRole('radio', { name: span, exact: true }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
}

test('Zeitraum, Ziel nur mit Zielen in jeder Woche, Pfeile und „Zu heute“', async ({ page }) => {
  await expect(period(page)).toHaveText(/^Woche 49 bis 52 · 4 Wochen\s*30\. Nov – 27\. Dez$/);
  // Zuerst „Einheiten“ (E-328). Woche 49 hat keine Ziele: über vier Wochen steht nur Gemachtes.
  await expect(pull(page)).toHaveAccessibleName('Pull 4 +1 geplant 130 Wdh');
  await expect(row(page, 'Gait')).toHaveAccessibleName('Gait 1 5.000 m');
  await expect(row(page, 'Squat')).toHaveAccessibleName('Squat 0 noch nie');
  // Ring Rows und Klimmzüge ohne Zusatz haben keinen Bereich, die Einheiten stehen darunter.
  await show(page, 'Bereiche');
  await expect(pull(page)).toHaveAccessibleName('Pull ohne Gewicht 4 Einheiten · 130 Wdh');
  await expect(row(page, 'Squat')).toHaveAccessibleName('Squat noch nie 0 Einheiten');
  await show(page, 'Einheiten');

  await choose(page, '1 Woche');
  await expect(period(page)).toHaveText(/^Woche 52\s*21\.–27\. Dez$/);
  await expect(pull(page)).toHaveAccessibleName('Pull 1/2 +1 geplant 35 Wdh');
  await show(page, 'Bereiche');
  await expect(pull(page)).toHaveAccessibleName('Pull ohne Gewicht 1/2 Einheiten · 35 Wdh');
  await page.getByRole('button', { name: 'Früher' }).click();
  await expect(period(page)).toHaveText(/^Woche 51\s*14\.–20\. Dez$/);
  await expect(pull(page)).toHaveAccessibleName('Pull ohne Gewicht 1/2 Einheiten · 25 Wdh');
  await expect(row(page, 'Gait')).toHaveAccessibleName('Gait nichts gemacht 0 Einheiten');
  await page.getByRole('button', { name: 'Zu heute' }).click();
  await expect(period(page)).toHaveText(/^Woche 52\s*21\.–27\. Dez$/);
});

test('Muster aufklappen: je Woche, Richtung, Workouts; Zurück behält die Stelle', async ({ page }) => {
  const chart = 'Pull: Woche wählen';
  await pull(page).click();
  await expect(page.getByRole('heading', { name: 'Je Woche' })).toBeVisible();
  // Nur, was es gibt: keine Sätze, keine Strecke, keine Zeit.
  await expect(page.getByRole('radiogroup', { name: 'Pull je Woche' }).getByRole('radio')).toHaveText(['Wdh', 'Belastung']);
  await expect(weeks(page, chart)).toHaveCount(8);
  await expect(week(page, 'Woche 52: 35 Wdh · 1 Einheit', chart)).toBeVisible();
  await expect(week(page, 'Woche 45: nichts gemacht', chart)).toBeVisible();
  await expect(page.getByRole('listitem').filter({ hasText: 'Pull H' })).toContainText('in 2 Einheiten, +1 geplant');
  await expect(page.getByRole('listitem').filter({ hasText: 'Pull H' })).toContainText('70 Wdh');
  await expect(page.getByRole('listitem').filter({ hasText: 'Pull V' })).toContainText('60 Wdh');

  // Neueste zuerst, erst drei.
  const rows = page.getByRole('button', { name: /^(Rudern|Klimmzug)/ });
  await expect(rows).toHaveCount(3);
  await expect(rows.first()).toHaveAccessibleName('Rudern C 25. Dez geplant');
  await page.getByRole('button', { name: 'Alle 5 zeigen' }).click();
  await expect(rows).toHaveCount(5);

  await choose(page, '12 Wochen');
  await expect(weeks(page, chart)).toHaveCount(12);
  // Auch die gewählten Wochen bleiben.
  await total(page, /Einheiten$/).click();
  await week(page, 'Woche 51: 1 Einheit').click();
  await week(page, 'Woche 50: 40 Wdh · 1 Einheit', chart).click();
  await page.getByRole('button', { name: /^Klimmzug B/ }).click();
  await expect(page).toHaveURL(/\/ergebnis\/h-2026-12-21$/);
  await page.goBack();
  await expect(period(page)).toContainText('Woche 41 bis 52 · 12 Wochen');
  await expect(pull(page)).toHaveAttribute('aria-expanded', 'true');
  await expect(week(page, 'Woche 51: 1 Einheit')).toBeChecked();
  await expect(week(page, 'Woche 50: 40 Wdh · 1 Einheit', chart)).toBeChecked();
  // Auch die ganze Liste bleibt offen, sonst fehlte die Zeile, aus der man kommt (B-135).
  await page.getByRole('button', { name: /^Rudern A/ }).click();
  await expect(page).toHaveURL(/\/ergebnis\/h-2026-12-01$/);
  await page.goBack();
  await expect(rows).toHaveCount(5);

  // Immer nur eins offen; ein Lauf misst in Kilometern, ohne Gesamt-RPE gibt es nur sie.
  await row(page, 'Gait').click();
  await expect(pull(page)).toHaveAttribute('aria-expanded', 'false');
  await expect(page.getByRole('heading', { name: 'km je Woche' })).toBeVisible();
  await expect(weeks(page, 'Gait: Woche wählen').last()).toHaveAccessibleName('Woche 52: 5.000 m · 1 Einheit');
  await row(page, 'Gait').click();
  await expect(page.getByRole('heading', { name: 'km je Woche' })).toHaveCount(0);
  await row(page, 'Squat').click();
  await expect(page.getByText('In diesen 12 Wochen nichts gemacht.')).toBeVisible();
});

test('Einheiten, Minuten und Belastung: Ziel, Geplantes, fehlende Gesamt-RPE, je Woche (E-208, E-324)', async ({ page }) => {
  const names = (want: string[]) => Promise.all(want.map((name, i) => expect(totals(page).nth(i)).toHaveAccessibleName(name)));
  // Über vier Wochen fehlt in einer das Ziel: nur Gemachtes. Die Minuten stehen zuerst da (E-328).
  await names(['5 Einheiten', '78 Minuten', '240 Belastung', '0 Sätze']);
  await expect(totals(page).nth(1)).toBeChecked();
  await expect(weeks(page)).toHaveCount(8);
  await expect(weeks(page).last()).toHaveAccessibleName(/^Woche 52: 75 Minuten · 2 Einheiten · ≈ \d+ geplant$/);
  await expect(week(page, 'Woche 50: 1 Minute · 1 Einheit')).toBeVisible();
  await expect(week(page, 'Woche 48: nichts gemacht')).toBeVisible();
  await totals(page).nth(3).click();
  await expect(page.getByText('Keine Sätze mit Gewicht in diesen 8 Wochen.')).toBeVisible();
  await totals(page).nth(2).click();
  await expect(weeks(page).last()).toHaveAccessibleName(/^Woche 52: Belastung 240 · 2 Einheiten · ≈ \d+ geplant · 1 ohne RPE$/);
  // Ohne jede RPE ist die Belastung unbekannt, nicht 0: ein Punkt statt nichts (B-327).
  await expect(week(page, 'Woche 50: 1 Einheit · 1 ohne RPE')).toBeVisible();
  await expect(page.getByText('mit Workout ohne RPE')).toBeVisible();
  await expect(page.locator('.weeks em')).toHaveCount(4);
  await expect(page.locator('.line')).toContainText(/≈ \d+ geplant · 4 ohne RPE/);
  await expect(page.getByRole('button', { name: 'Erklärung: Belastung' })).toBeVisible();
  await totals(page).nth(0).click();
  await expect(weeks(page).last()).toHaveAccessibleName('Woche 52: 2 Einheiten · +1 geplant');
  await expect(page.locator('.weeks em')).toHaveCount(0);

  await choose(page, '1 Woche');
  await names(['2/3 Einheiten', '75/60 Ziel erreicht Minuten', '240 Belastung', '0 Sätze']);

  // Woche und Planen zeigen dasselbe, das Ergebnis seinen Teil.
  const facts = page.locator('dl > div');
  const shows = async (want: RegExp[]) => {
    await expect(facts).toHaveCount(3);
    const got = await facts.evaluateAll((els) =>
      els.map((e) => [...e.children].map((c) => c.textContent?.trim().replace(/\s+/g, ' ')).join(' ')),
    );
    for (const [i, w] of want.entries()) expect(got[i]).toMatch(w);
  };
  for (const view of ['', '/planen']) {
    await page.goto(`./#/kalender/2026-12-23${view}`);
    await expect(page.getByRole('heading', { level: 1, name: /Woche 52/ })).toBeVisible();
    await shows([
      /^2\/3 Einheiten \+1 geplant$/,
      /^75\/60 Ziel erreicht Minuten ≈ \d+ geplant$/,
      /^240 Belastung ≈ \d+ geplant 1 ohne RPE$/,
    ]);
  }
  await page.goto('./#/kalender/ergebnis/h-2026-12-21');
  await shows([/^30:00 Brutto$/, /^8 Gesamt-RPE$/, /^240 Belastung$/]);
});

test('Woche antippen: ihre Werte, noch einmal oder × zeigt wieder den Zeitraum, ein anderer Zeitraum auch (E-324)', async ({ page }) => {
  await total(page, /Einheiten$/).click();
  const line = page.locator('.line');
  await expect(line).toHaveText('Woche 49 bis 52 +1 geplant');
  const last = week(page, 'Woche 52: 2 Einheiten · +1 geplant');
  await last.click();
  await expect(line).toHaveText('Woche 52 2 Einheiten · +1 geplant');
  // Die Tasten oben gelten weiter für den Zeitraum.
  await expect(totals(page).first()).toHaveAccessibleName('5 Einheiten');
  // Dieselbe Woche in einer anderen Zahl.
  await total(page, /Minuten$/).click();
  await expect(line).toHaveText(/^Woche 52 75 Minuten · 2 Einheiten · ≈ \d+ geplant\s*$/);
  await total(page, /Einheiten$/).click();
  await last.click();
  await expect(last).not.toBeChecked();
  await expect(line).toHaveText('Woche 49 bis 52 +1 geplant');

  // Auch eine leere Woche vor dem Zeitraum, über die ganze Höhe der Spalte.
  const empty = week(page, 'Woche 46: nichts gemacht');
  const box = await empty.boundingBox();
  expect(box?.height).toBeGreaterThan(100);
  await empty.click({ position: { x: 4, y: 4 } });
  await expect(line).toHaveText('Woche 46 nichts gemacht');
  await page.getByRole('button', { name: 'Wieder den ganzen Zeitraum zeigen' }).click();
  await expect(line).toHaveText('Woche 49 bis 52 +1 geplant');
  // Das × ist weg, der Fokus bleibt im Diagramm.
  await expect(empty).toBeFocused();

  for (const leave of [
    () => choose(page, '12 Wochen'),
    async () => {
      await page.getByRole('button', { name: 'Später' }).click();
      await page.getByRole('button', { name: 'Zu heute' }).click();
    },
  ]) {
    await weeks(page).nth(-2).click();
    await expect(weeks(page).nth(-2)).toBeChecked();
    await leave();
    await expect(weeks(page)).toHaveCount(12);
    await expect(page.locator('.weeks [aria-checked="true"]')).toHaveCount(0);
  }
});

test('Der Zeitraum steht unter dem Titel, ist die Taste zum Wechseln und bleibt beim Scrollen oben (E-329, E-348)', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 500 });
  const span = page.getByRole('button', { name: /^Zeitraum: / });
  await expect(span).toHaveAccessibleName('Zeitraum: Woche 49 bis 52 · 4 Wochen');
  await expect(pull(page)).toBeVisible();
  const bottom = () => page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await bottom();
  await expect.poll(async () => (await span.boundingBox())?.y).toBeLessThan(40);
  await expect(span).toBeInViewport({ ratio: 1 });
  // Auch die Tage darunter stehen im Kopf, und er ist so hoch wie überall (E-349).
  const days = page.getByText('30. Nov – 27. Dez', { exact: true });
  await expect
    .poll(() =>
      page.locator('.phead').evaluate((bar) => {
        const lines = [...bar.querySelectorAll('h1, .span, .days')].map((e) => e.getBoundingClientRect());
        return [
          Math.round(bar.getBoundingClientRect().bottom),
          lines.every((r, i) => r.top >= (lines[i - 1]?.bottom ?? 0) - 1 && r.bottom <= 56),
        ];
      }),
    )
    .toEqual([56, true]);
  await expect(days).toBeInViewport({ ratio: 1 });

  const y = await page.evaluate(() => scrollY);
  await choose(page, '12 Wochen');
  await expect(span).toHaveText('Woche 41 bis 52 · 12 Wochen');
  await expect(span).toBeFocused();
  expect(Math.abs((await page.evaluate(() => scrollY)) - y)).toBeLessThanOrEqual(24);

  // Neben „Zu heute“ reicht der Platz am kleinen Handy nur für die Wochen; der Pfeil zum Wechseln bleibt.
  await page.getByRole('button', { name: 'Früher' }).click();
  const detail = span.getByText('· 12 Wochen');
  await expect(detail).toBeHidden();
  const today = await page.getByRole('button', { name: 'Zu heute' }).boundingBox();
  const arrow = await span.locator('svg').boundingBox();
  expect((arrow?.x ?? 0) + (arrow?.width ?? 0)).toBeLessThanOrEqual(today?.x ?? 0);
  await page.getByRole('button', { name: 'Zu heute' }).click();
  await expect(detail).toBeVisible();

  // Rückwärts mit der Tastatur: Der Fokus verschwindet nie unter dem Streifen.
  await bottom();
  await page.locator('.pattern button').last().focus();
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press('Shift+Tab');
    const focus = await page.evaluate(() => document.activeElement?.getBoundingClientRect().top ?? 0);
    expect(focus).toBeGreaterThanOrEqual(48);
  }
});

test('Diagramm mit der Tastatur: ein Halt, Pfeile gehen durch die Wochen, Leertaste wählt (P-38)', async ({ page }) => {
  await total(page, /Einheiten$/).focus();
  await page.keyboard.press('Space');
  await page.keyboard.press('Tab');
  await expect(weeks(page).first()).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(weeks(page).last()).toBeFocused();
  await page.keyboard.press('Space');
  await expect(weeks(page).last()).toBeChecked();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Wieder den ganzen Zeitraum zeigen' })).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(weeks(page).last()).toBeFocused();
});

test('Woche und Planen: ein offenes Wdh-Ziel passt bei 360 px in sein Feld (B-134)', async ({ page }) => {
  await page.evaluate(
    () =>
      new Promise<void>((res, rej) => {
        const r = indexedDB.open('workout-builder');
        r.onerror = () => rej(r.error);
        r.onsuccess = () => {
          const tx = r.result.transaction(['goals', 'history'], 'readwrite');
          tx.objectStore('goals').put({ week: '2026-12-21', patterns: { squat: { units: 1, reps: 5000 } }, v: 1 });
          const log = tx.objectStore('history');
          const done = log.get('h-2026-12-21');
          done.onsuccess = () => {
            const e = done.result;
            Object.assign(e.workout.modules[0].entries[0], { exerciseId: 'air-squat', dose: { mode: 'fixed', value: 1235 } });
            log.put(e);
          };
          tx.oncomplete = () => res();
          tx.onerror = () => rej(tx.error);
        };
      }),
  );
  await page.setViewportSize({ width: 360, height: 740 });
  for (const view of ['', '/planen']) {
    await page.goto(`./#/kalender/2026-12-23${view}`);
    await page.reload();
    const todo = page.getByText('1.235/5.000 Wdh');
    await expect(todo).toBeVisible();
    // Das Feld ist die kleinste Fläche um Symbol, Name, Zahl und Balken.
    const over = await todo.evaluate((el) => {
      const cell = el.closest('.cell')?.getBoundingClientRect();
      return el.getBoundingClientRect().right - (cell?.right ?? 0);
    });
    expect(over).toBeLessThanOrEqual(0.5);
  }
});

for (const width of [360, 390]) {
  test(`Umschalter und Zeilen passen bei ${width} px (P-12)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 });
    await total(page, /Minuten$/).click();
    await choose(page, '1 Woche');
    await pull(page).click();
    // Kein sichtbarer Text ist breiter als sein Kasten; die größeren Tippflächen zählen nicht mit.
    await page.locator('.sr').evaluateAll((els) => {
      for (const e of els) e.remove();
    });
    const cut = await page.locator('main button, main span, main b, main small, main strong').evaluateAll((els) =>
      els
        .filter((e) => {
          if (!e.textContent?.trim()) return false;
          const text = document.createRange();
          text.selectNodeContents(e);
          return text.getBoundingClientRect().width > e.getBoundingClientRect().width + 1;
        })
        .map((e) => e.textContent),
    );
    expect(cut).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
}
