import { expect, test } from './test';

test('Woche planen, aus dem Plan starten, gemacht in Heute und Kalender (E-142)', async ({ page }) => {
  await page.clock.install();
  await page.goto('./#/heute');
  await expect(page.getByText('Heute ist nichts geplant.')).toBeVisible();
  await page.getByRole('button', { name: 'Woche planen' }).click();
  await expect(page.getByRole('heading', { name: /^Woche \d+ planen$/ })).toBeVisible();

  // Heute ist markiert; + öffnet die Auswahl, ein Tipp legt eine Kopie auf den Tag.
  await page.getByRole('button', { name: /^Workout hinzufügen · .* · heute$/ }).click();
  const sheet = page.getByRole('dialog');
  // „Passt in die Woche“ zuerst; alle Workouts mit Suche daneben.
  await expect(sheet.getByText(/^offen: Squat, Lunge, Hinge/)).toBeVisible();
  await sheet.getByRole('radio', { name: 'Alle Workouts' }).click();
  await sheet.getByRole('searchbox', { name: 'Workout suchen' }).fill('fran');
  await sheet.getByText('Fran', { exact: true }).click();
  await expect(sheet).toBeHidden();
  await expect(page.getByRole('button', { name: 'Fran', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Fertig' }).click();

  // Zurück auf Heute: der Plan steht dort, Start über das Briefing.
  await expect(page.getByRole('heading', { name: 'Fran', level: 2 })).toBeVisible();
  await expect(page.getByText(/^1 geplant$/)).toBeVisible();
  await page.getByRole('button', { name: 'Briefing und Start' }).click();
  await expect(page.getByRole('button', { name: 'Umplanen' })).toBeVisible();
  await page.getByRole('button', { name: 'Starten', exact: true }).click();
  await page.clock.fastForward(12_000);
  await page.getByRole('button', { name: 'Mehr' }).click();
  await page.getByRole('button', { name: 'Workout beenden' }).click();
  await page.getByRole('radiogroup', { name: 'Sterne' }).getByRole('radio', { name: '3 von 5' }).click();
  await page.getByRole('button', { name: 'Speichern' }).click();

  // Zurück dorthin, wo das Briefing geöffnet wurde (E-148): Heute zeigt es als gemacht,
  // der Kalender im Tag und im Muster-Raster.
  await expect(page).toHaveURL(/#\/heute$/);
  await expect(page.getByText('gemacht', { exact: true })).toBeVisible();
  await expect(page.getByText(/^1 gemacht$/)).toBeVisible();
  await page.getByRole('button', { name: /^Woche \d+/ }).click();
  await expect(page).toHaveURL(/#\/kalender$/);
  await expect(page.getByRole('button', { name: 'Fran öffnen' })).toContainText('Brutto');
  const pull = page.getByRole('row', { name: /^Pull/ });
  await expect(pull.getByRole('img', { name: 'gemacht' })).toHaveCount(1);
  await expect(pull).toContainText('heute');

  // Andere Woche: Tag in der Adresse, Zurück zur aktuellen Woche.
  await page.getByRole('button', { name: 'Nächste Woche' }).click();
  await expect(page.getByText('Nichts geplant.')).toBeVisible();
  await page.getByRole('button', { name: 'Diese Woche' }).click();
  await expect(page.getByRole('button', { name: 'Fran öffnen' })).toBeVisible();
});

test('Vorschlag einplanen, verschieben, entfernen; Monat führt in die Woche (E-143)', async ({ page }) => {
  // Feste Uhr: Die aktuelle Woche öffnet auf heute, jede andere auf Montag (B-083).
  await page.clock.setFixedTime(new Date(2026, 11, 17, 12));
  await page.goto('./#/kalender/2026-12-17/planen');
  await page.getByRole('button', { name: /^Workout hinzufügen · Mo 14/ }).click();
  const sheet = page.getByRole('dialog');
  // Leere Woche: alles ist offen, Vorschläge decken die meisten Muster ab.
  const first = sheet.locator('.sug').first();
  const name = (await first.locator('b').textContent()) ?? '';
  await first.click();
  const chip = page.getByRole('button', { name, exact: true });
  await expect(chip).toBeVisible();

  await chip.click();
  await page.getByRole('button', { name: /^Auf Mi 16/ }).click();
  await expect(page.locator('li', { hasText: 'Mi' }).filter({ has: page.getByRole('button', { name, exact: true }) })).toHaveCount(1);
  await page.getByRole('button', { name, exact: true }).click();
  await page.getByRole('button', { name: `${name} aus dem Plan nehmen` }).click();
  await expect(page.getByRole('button', { name, exact: true })).toHaveCount(0);

  await page.goto('./#/kalender/2026-12-17/monat');
  await expect(page.getByRole('heading', { name: 'Dezember', level: 1 })).toBeVisible();
  await page.getByRole('button', { name: /^Woche 52:/ }).click();
  await expect(page).toHaveURL(/#\/kalender\/2026-12-21$/);
  await expect(page.getByRole('heading', { name: 'Woche 52', level: 1 })).toBeVisible();
  await page.getByRole('radio', { name: 'Monat' }).click();
  await expect(page).toHaveURL(/#\/kalender\/2026-12-21\/monat$/);
});

test('Wochenziele eintragen, Soll im Raster, Vorwoche kopieren, offene Muster beim Planen (E-144)', async ({ page }) => {
  await page.goto('./#/kalender/2026-12-17');
  await page.getByRole('button', { name: 'Ziele eintragen' }).click();
  await expect(page.getByRole('heading', { name: 'Woche 51' })).toBeVisible();
  await page.getByRole('textbox', { name: 'ATP-Woche' }).fill('Base 2 · W3 · Build');
  await page.getByRole('button', { name: 'Einheiten mehr' }).click();
  await page.getByRole('button', { name: 'Einheiten mehr' }).click();
  await page.getByRole('button', { name: 'Pull mehr' }).click();
  await page.getByRole('button', { name: 'Pull mehr' }).click();
  // Ungültiges bleibt nicht still liegen (P-01): Hinweis, und Speichern wartet.
  await page.getByRole('textbox', { name: 'Pull: Wdh-Ziel' }).fill('abc');
  await page.getByRole('textbox', { name: 'Pull: Wdh-Ziel' }).blur();
  await expect(page.getByText('Ganze Zahl von 1 bis 5000')).toBeVisible();
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByRole('textbox', { name: 'ATP-Woche' })).toBeVisible();
  await page.getByRole('textbox', { name: 'Pull: Wdh-Ziel' }).fill('50');
  await page.getByRole('textbox', { name: 'Pull: Wdh-Ziel' }).blur();
  await expect(page.getByText('Ganze Zahl von 1 bis 5000')).toHaveCount(0);
  await page.getByRole('button', { name: 'Speichern' }).click();

  await expect(page.getByText(/Base 2 · W3 · Build · 0\/2 Einheiten/)).toBeVisible();
  const pull = page.getByRole('row', { name: /^Pull/ });
  await expect(pull).toContainText('0/2');
  await expect(pull).toContainText('0/50 Wdh');

  // Mit Soll ist nur offen, was das Soll nicht deckt.
  await page.getByRole('button', { name: 'Planen' }).click();
  await page.getByRole('button', { name: /^Workout hinzufügen · Fr 18/ }).click();
  await expect(page.getByRole('dialog').getByText('offen: Pull', { exact: true })).toBeVisible();
  await page.keyboard.press('Escape');

  // Nächste Woche: Vorwoche kopieren übernimmt alles.
  await page.goto('./#/kalender/2026-12-24/ziele');
  await page.getByRole('button', { name: 'Vorwoche kopieren' }).click();
  await expect(page.getByRole('textbox', { name: 'ATP-Woche' })).toHaveValue('Base 2 · W3 · Build');
  await expect(page.getByRole('textbox', { name: 'Pull', exact: true })).toHaveValue('2');
});

test('Planen: „+“ vor dem Laden der Bibliothek zeigt trotzdem die Vorschläge (B-084)', async ({ page }) => {
  // Tippt im selben Moment, in dem die Taste erscheint, also bevor die Übungen aus der Datenbank da sind.
  await page.addInitScript(() => {
    const seen = new MutationObserver(() => {
      const add = document.querySelector<HTMLButtonElement>('button[aria-label^="Workout hinzufügen"]');
      if (!add) return;
      seen.disconnect();
      add.click();
    });
    seen.observe(document, { childList: true, subtree: true });
  });
  await page.goto('./#/kalender/2026-12-17/planen');
  const sheet = page.getByRole('dialog');
  await expect(sheet.getByRole('radio', { name: 'Passt in die Woche' })).toBeChecked();
  await expect(sheet.locator('.sug').first()).toBeVisible();
});

test('Muster der Woche: erreichtes Ziel mit Geplantem bleibt in seiner Spalte (B-095)', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-22T12:00:00+01:00'));
  await page.goto('./#/kalender');
  await expect(page.getByRole('heading', { name: 'Woche 52', level: 1 })).toBeVisible();
  await page.evaluate(
    () =>
      new Promise<void>((res, rej) => {
        const r = indexedDB.open('workout-builder');
        r.onerror = () => rej(r.error);
        r.onsuccess = () => {
          const tx = r.result.transaction(['history', 'plans', 'goals'], 'readwrite');
          const entry = { id: 'e', exerciseId: 'push-up', name: 'Push-up', measure: 'reps', dose: { mode: 'fixed', value: 10 } };
          const module = {
            id: 'm',
            role: 'Hauptteil',
            title: '',
            format: { kind: 'amrap', durationSec: 60 },
            entries: [entry],
            transition: { kind: 'direct' },
          };
          const workout = { id: 'w', name: 'Push Test', modules: [module] };
          const result = { moduleIndex: 0, startMs: 0, endMs: 60_000, splitsMs: [], rounds: 1, capped: false, skipped: false };
          tx.objectStore('history').put({
            id: 'h',
            workoutId: 'w',
            date: '2026-12-21',
            endedAt: 1,
            grossMs: 60_000,
            results: [result],
            workout,
            v: 1,
          });
          for (const day of ['23', '24'])
            tx.objectStore('plans').put({ id: `p${day}`, date: `2026-12-${day}`, workout, createdAt: 1, v: 1 });
          tx.objectStore('goals').put({ week: '2026-12-21', patterns: { push: { units: 1 } }, v: 1 });
          tx.oncomplete = () => res();
          tx.onerror = () => rej(tx.error);
        };
      }),
  );
  await page.reload();
  const cells = page.getByRole('row', { name: /^Push/ }).getByRole('cell');
  const count = cells.filter({ hasText: '1/1' });
  await expect(count).toContainText('+2');
  await expect(count).toContainText('erreicht');
  await expect(count.locator('svg')).toBeVisible();
  await expect(cells.last()).toHaveText('gestern');
  expect(await count.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
});

for (const width of [360, 390]) {
  test(`Wochenziele: Zähler stehen untereinander und frei vom Wdh-Ziel bei ${width} px (B-128, P-12)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 });
    await page.goto('./#/kalender/2026-12-24/ziele');
    const left = new Set<number>();
    for (const name of ['Squat', 'Lunge', 'Hinge', 'Carry']) {
      const more = await page.getByRole('button', { name: `${name} mehr` }).boundingBox();
      const reps = await page.getByRole('textbox', { name: `${name}: Wdh-Ziel` }).boundingBox();
      if (!more || !reps) throw new Error(`${name} fehlt`);
      expect(more.x + more.width).toBeLessThan(reps.x - 4);
      left.add(Math.round(more.x));
    }
    expect(left.size).toBe(1);
  });
}
