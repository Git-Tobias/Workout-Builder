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

const pull = (page: Page) => page.getByRole('button', { name: /^Pull \d/ });
async function choose(page: Page, span: string): Promise<void> {
  await page.getByRole('button', { name: /^Zeitraum: / }).click();
  await page.getByRole('radio', { name: span, exact: true }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
}

test('Zeitraum, Ziel nur mit Zielen in jeder Woche, Pfeile und „Zu heute“', async ({ page }) => {
  await expect(page.getByText('Woche 49 bis 52')).toBeVisible();
  // Woche 49 hat keine Ziele: über vier Wochen steht nur Gemachtes.
  await expect(pull(page)).toHaveAccessibleName(/^Pull 4 \+1 geplant 130 Wdh$/);
  await expect(page.getByRole('button', { name: /^Gait/ })).toHaveAccessibleName('Gait 1 5.000 m');
  await expect(page.getByRole('button', { name: /^Squat/ })).toHaveAccessibleName('Squat 0 noch nie');

  await choose(page, '1 Woche');
  await expect(page.getByText('Woche 52 · 21.–27. Dez')).toBeVisible();
  await expect(pull(page)).toHaveAccessibleName(/^Pull 1\/2 \+1 geplant 35 Wdh$/);
  await page.getByRole('button', { name: 'Früher' }).click();
  await expect(page.getByText('Woche 51 · 14.–20. Dez')).toBeVisible();
  await expect(pull(page)).toHaveAccessibleName(/^Pull 1\/2 25 Wdh$/);
  await expect(page.getByRole('button', { name: /^Gait/ })).toHaveAccessibleName('Gait 0 zuletzt gestern');
  await page.getByRole('button', { name: 'Zu heute' }).click();
  await expect(page.getByText('Woche 52 · 21.–27. Dez')).toBeVisible();
});

test('Muster aufklappen: Wdh je Woche, Richtung, Workouts; Zurück behält die Stelle', async ({ page }) => {
  await pull(page).click();
  await expect(page.getByRole('heading', { name: 'Wdh je Woche' })).toBeVisible();
  const chart = page.getByRole('list').filter({ hasText: 'Woche 52: 35' });
  await expect(chart.getByRole('listitem')).toHaveCount(8);
  await expect(chart).toContainText('Woche 45: 0');
  await expect(page.getByRole('listitem').filter({ hasText: 'Pull H' })).toContainText('2 Einheiten, +1 geplant');
  await expect(page.getByRole('listitem').filter({ hasText: 'Pull H' })).toContainText('70 Wdh');
  await expect(page.getByRole('listitem').filter({ hasText: 'Pull V' })).toContainText('60 Wdh');

  // Neueste zuerst, erst drei.
  const rows = page.getByRole('button', { name: /^(Rudern|Klimmzug)/ });
  await expect(rows).toHaveCount(3);
  await expect(rows.first()).toHaveAccessibleName('Rudern C 25. Dez geplant');
  await page.getByRole('button', { name: 'Alle 5 zeigen' }).click();
  await expect(rows).toHaveCount(5);

  await choose(page, '12 Wochen');
  await expect(chart.getByRole('listitem')).toHaveCount(12);
  await page.getByRole('button', { name: /^Klimmzug B/ }).click();
  await expect(page).toHaveURL(/\/ergebnis\/h-2026-12-21$/);
  await page.goBack();
  await expect(page.getByText('Woche 41 bis 52')).toBeVisible();
  await expect(pull(page)).toHaveAttribute('aria-expanded', 'true');
  // Auch die ganze Liste bleibt offen, sonst fehlte die Zeile, aus der man kommt (B-135).
  await page.getByRole('button', { name: /^Rudern A/ }).click();
  await expect(page).toHaveURL(/\/ergebnis\/h-2026-12-01$/);
  await page.goBack();
  await expect(rows).toHaveCount(5);

  // Immer nur eins offen; ein Lauf misst in Kilometern.
  await page.getByRole('button', { name: /^Gait/ }).click();
  await expect(pull(page)).toHaveAttribute('aria-expanded', 'false');
  await expect(page.getByRole('heading', { name: 'Kilometer je Woche' })).toBeVisible();
  await page.getByRole('button', { name: /^Gait/ }).click();
  await expect(page.getByRole('heading', { name: 'Kilometer je Woche' })).toHaveCount(0);
  await page.getByRole('button', { name: /^Squat/ }).click();
  await expect(page.getByText('In diesen 12 Wochen nichts gemacht.')).toBeVisible();
});

test('Einheiten, Minuten und Belastung: Ziel, Geplantes, fehlende Gesamt-RPE, je Woche (E-208)', async ({ page }) => {
  const facts = page.locator('dl > div');
  const week = [/^2\/3 Einheiten \+1 geplant$/, /^75\/60 Ziel erreicht Minuten ≈ \d+ geplant$/, /^240 Belastung ≈ \d+ geplant 1 ohne RPE$/];
  const read = () =>
    facts.evaluateAll((els) => els.map((e) => [...e.children].map((c) => c.textContent?.trim().replace(/\s+/g, ' ')).join(' ')));
  const shows = async (want: RegExp[]) => {
    await expect(facts).toHaveCount(3);
    const got = await read();
    for (const [i, w] of want.entries()) expect(got[i]).toMatch(w);
  };
  // Über vier Wochen fehlt in einer das Ziel: nur Gemachtes.
  await shows([/^5 Einheiten/, /^78 Minuten/, /^240 Belastung ≈ \d+ geplant 4 ohne RPE$/]);
  await expect(page.getByRole('list').filter({ hasText: 'Woche 52: 75' })).toContainText('Woche 50: 1');
  await page.getByRole('radio', { name: 'Belastung' }).click();
  await expect(page.getByRole('list').filter({ hasText: 'Woche 52: 240' })).toContainText('Woche 50: 0');
  await expect(page.getByRole('button', { name: 'Erklärung: Belastung' })).toBeVisible();
  await choose(page, '1 Woche');
  await shows(week);

  // Woche und Planen zeigen dasselbe, das Ergebnis seinen Teil.
  for (const view of ['', '/planen']) {
    await page.goto(`./#/kalender/2026-12-23${view}`);
    await expect(page.getByRole('heading', { level: 1, name: /Woche 52/ })).toBeVisible();
    await shows(week);
  }
  await page.goto('./#/kalender/ergebnis/h-2026-12-21');
  await shows([/^30:00 Brutto$/, /^8 Gesamt-RPE$/, /^240 Belastung$/]);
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

test('Fortschritt: Kartentitel und Umschalter passen bei 360 px nebeneinander (P-12)', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('./#/kalender/2026-12-23/fortschritt');
  for (const name of ['Je Woche', 'Bewegungsmuster']) {
    const card = page.locator('section', { has: page.getByRole('heading', { name, exact: true }) });
    const inside = await card.evaluate((el) => el.getBoundingClientRect().right - Number.parseFloat(getComputedStyle(el).paddingRight));
    const tabs = await card.getByRole('radiogroup').boundingBox();
    expect(tabs).not.toBeNull();
    expect((tabs?.x ?? 0) + (tabs?.width ?? 0)).toBeLessThanOrEqual(inside + 0.5);
  }
});

for (const width of [360, 390]) {
  test(`Umschalter und Zeilen passen bei ${width} px (P-12)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 });
    await choose(page, '1 Woche');
    await pull(page).click();
    // Kein sichtbarer Text ist breiter als sein Kasten; die größeren Tippflächen zählen nicht mit.
    await page.locator('.sr').evaluateAll((els) => {
      for (const e of els) e.remove();
    });
    const cut = await page.locator('main button, main span, main b, main small, main strong').evaluateAll((els) =>
      els
        .filter((e) => {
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
