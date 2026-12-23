import { expect, test } from './test';

test('Steckbrief: ansehen, bearbeiten, zurücksetzen (M2.2)', async ({ page }) => {
  await page.goto('./#/bibliothek/uebungen');
  await page.getByRole('button', { name: /^KB Swing/ }).click();
  await expect(page.getByRole('heading', { name: 'KB Swing', level: 1 })).toBeVisible();
  // Details: je Angabe eine Zeile, oben nicht noch einmal (E-170).
  const row = (text: string) => page.getByRole('listitem').filter({ hasText: text });
  await expect(row('Equipment Kettlebell')).toBeVisible();
  await expect(row('Einheiten Wdh oder Zeit')).toBeVisible();
  // „Beidseitig“ sagt nichts, nur „Einseitig“ steht da (E-174).
  await expect(page.getByText('beidseitig')).toHaveCount(0);
  await expect(page.getByText('Core × 0,5')).toBeVisible();

  await page.getByRole('button', { name: 'Bearbeiten' }).click();
  await expect(page.getByRole('navigation', { name: 'Hauptnavigation' })).toHaveCount(0);
  await expect(page.getByText('Mit Arbeitsgewichten')).toHaveCount(0);
  await page.getByLabel(/^Hinweis/).fill('Glocke auf Brusthöhe');
  await page.getByRole('button', { name: 'Speichern' }).first().click();

  await expect(page.getByRole('heading', { name: 'KB Swing', level: 1 })).toBeVisible();
  await expect(page.getByText('Glocke auf Brusthöhe')).toBeVisible();
  // Dass die Übung vom Startbestand abweicht, steht nicht im Steckbrief (E-172).
  await expect(page.getByText('geändert')).toHaveCount(0);

  // Bleibt nach Neuladen, lässt sich auf Standard zurücksetzen.
  await page.reload();
  await expect(page.getByText('Glocke auf Brusthöhe')).toBeVisible();
  await page.getByRole('button', { name: 'Bearbeiten' }).click();
  await page.getByRole('button', { name: 'Auf Standard zurücksetzen' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Zurücksetzen' }).click();
  await page.getByRole('button', { name: 'Speichern' }).first().click();
  await expect(page.getByText('Glocke auf Brusthöhe')).toHaveCount(0);
  await page.getByRole('button', { name: 'Bearbeiten' }).click();
  await expect(page.getByLabel(/^Hinweis/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Auf Standard zurücksetzen' })).toHaveCount(0);
});

test('Einheiten und Tempo: je Einheit höchstens eins, das erste ist im Editor vorgewählt (E-160, E-169)', async ({ page }) => {
  await page.goto('./#/bibliothek/uebung/row');
  await expect(page.getByText('Kalorien, Meter oder Zeit')).toBeVisible();
  await page.getByRole('button', { name: 'Bearbeiten' }).click();
  await page.getByRole('radio', { name: 'Meter' }).click();
  await page.getByRole('button', { name: 'Speichern' }).first().click();
  await expect(page.getByText('Meter, Kalorien oder Zeit')).toBeVisible();
  // Tempo bleibt je Einheit erhalten, auch wenn die Schreibweise wechselt: 18 cal/min = 1080 cal/h.
  await expect(page.getByRole('button', { name: 'Meter 2:23 min/500 m' })).toBeVisible();
  await page.getByRole('button', { name: 'Bearbeiten' }).click();
  await page.getByRole('button', { name: 'cal/h' }).click();
  await expect(page.getByRole('button', { name: 'cal/min' })).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('button', { name: 'min/km' }).click();
  await expect(page.getByRole('button', { name: 'min/500 m' })).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('button', { name: 'Speichern' }).first().click();
  await expect(page.getByRole('button', { name: 'Kalorien 1.080 cal/h' })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Meter 4:46 min\/km/ })).toBeVisible();
});

test('Tags: oben im Steckbrief, Body Focus änderbar, Filter in Übungen und Workouts (E-169)', async ({ page }) => {
  await page.goto('./#/bibliothek/uebung/kb-swing');
  const tags = page.getByRole('list', { name: 'Tags' });
  await expect(tags.getByRole('listitem')).toHaveText(['Hinge', 'Core × 0,5', 'Lower', 'Kettlebell']);
  await page.getByRole('button', { name: 'Bearbeiten' }).click();
  await page.getByRole('group', { name: 'Body Focus' }).getByRole('button', { name: 'Full' }).click();
  await page.getByRole('button', { name: 'Speichern' }).first().click();
  await expect(tags.getByRole('listitem')).toHaveText(['Hinge', 'Core × 0,5', 'Full', 'Kettlebell']);

  // Mehrere, einer davon ist der Hauptfokus (E-193).
  await page.getByRole('button', { name: 'Bearbeiten' }).click();
  const focus = page.getByRole('group', { name: 'Body Focus' });
  await focus.getByRole('button', { name: 'Upper' }).click();
  await expect(focus.getByRole('button', { name: 'Full' })).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByRole('radiogroup', { name: 'Hauptfokus' })).toHaveCount(0);
  await focus.getByRole('button', { name: 'Lower' }).click();
  const main = page.getByRole('radiogroup', { name: 'Hauptfokus' });
  await expect(main.getByRole('radio', { name: 'Upper' })).toBeChecked();
  await main.getByRole('radio', { name: 'Lower' }).click();
  await page.getByRole('button', { name: 'Speichern' }).first().click();
  await expect(tags.getByRole('listitem')).toHaveText(['Hinge', 'Core × 0,5', 'Lower', 'Upper', 'Kettlebell']);

  await page.goto('./#/bibliothek/uebungen');
  const pick = async (category: string, tag: string) => {
    await page.getByRole('button', { name: category, exact: true }).click();
    const sheet = page.getByRole('dialog', { name: category });
    await sheet.getByRole('button', { name: tag }).click();
    await sheet.getByRole('button', { name: 'Fertig' }).click();
  };
  await pick('Body Focus', 'Upper');
  await page.getByRole('button', { name: 'Body Focus: Upper' }).click();
  await page.getByRole('dialog', { name: 'Body Focus' }).getByRole('button', { name: 'Lower' }).click();
  await page.getByRole('dialog', { name: 'Body Focus' }).getByRole('button', { name: 'Fertig' }).click();
  await pick('Equipment', 'Kettlebell');
  const list = page.getByRole('list', { name: 'Übungen' });
  await expect(list).toContainText('KB Swing');
  await expect(list).not.toContainText('Goblet Squat');
  await expect(page.getByRole('button', { name: 'Body Focus: Upper + Lower' })).toHaveAttribute('aria-pressed', 'true');

  await page.goto('./#/bibliothek/workouts');
  await pick('Equipment', 'Barbell');
  const hits = page.getByRole('list', { name: 'Workout suchen' });
  await expect(hits).toContainText('Fran');
  await expect(hits).not.toContainText('Cindy');
});

test('Einseitig: im Steckbrief ohne Ablauf, im Editor je Eintrag wählbar (E-169)', async ({ page }, info) => {
  test.skip(info.project.name === 'pc', 'Handy-Ablauf mit Blatt Eintrag');
  await page.goto('./#/bibliothek/uebung/goblet-squat/bearbeiten');
  await page.getByRole('switch', { name: 'Einseitig' }).click();
  await expect(page.getByText('nacheinander')).toHaveCount(0);
  await page.getByRole('button', { name: 'Speichern' }).first().click();
  await expect(page.getByRole('listitem').filter({ hasText: 'Seiten Einseitig' })).toBeVisible();

  await page.goto('./#/bibliothek/workouts');
  await page.getByRole('button', { name: 'Neues Workout' }).click();
  await page.getByRole('button', { name: 'Als Text' }).click();
  const text = page.getByRole('dialog', { name: 'Workout als Text' });
  await text.getByRole('textbox').fill(['# Seiten', 'For Time:', '- 10 Goblet Squat'].join('\n'));
  await text.getByRole('button', { name: 'Übernehmen' }).click();
  await page.locator('[data-entry]').first().click();
  const entry = page.getByRole('dialog', { name: 'Goblet Squat' });
  await expect(entry.getByRole('button', { name: 'nacheinander' })).toHaveAttribute('aria-pressed', 'true');
  await entry.getByRole('button', { name: 'abwechselnd' }).click();
  await expect(entry.getByRole('button', { name: 'abwechselnd' })).toHaveAttribute('aria-pressed', 'true');
});

test('Eigene Übung anlegen, in der Liste finden und löschen (M2.2)', async ({ page }) => {
  await page.goto('./#/bibliothek/uebungen');
  await page.getByRole('button', { name: 'Neue Übung' }).click();
  // Ohne Namen speichert nichts, und es steht da, warum.
  await page.getByRole('button', { name: 'Übung anlegen' }).click();
  await expect(page.getByText('Name fehlt.')).toBeVisible();
  await page.getByLabel(/^Name/).fill('KB Swing');
  await page.getByRole('button', { name: 'Übung anlegen' }).click();
  await expect(page.getByText('Diesen Namen gibt es schon.')).toBeVisible();

  await page.getByLabel(/^Name/).fill('Sandbag Clean');
  await page.getByRole('button', { name: 'Hauptmuster: Keins' }).click();
  await page
    .getByRole('dialog', { name: 'Hauptmuster' })
    .getByRole('radio', { name: /^Hinge/ })
    .click();
  await page.getByRole('button', { name: /^Equipment:/ }).click();
  await page.getByRole('dialog', { name: 'Equipment' }).getByRole('radio', { name: 'Sandbag' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Equipment: Sandbag' })).toBeVisible();
  await page.getByRole('button', { name: 'Übung anlegen' }).click();
  await expect(page.getByRole('heading', { name: 'Sandbag Clean', level: 1 })).toBeVisible();
  await expect(page.getByText('eigene Übung')).toBeVisible();

  await page.getByRole('button', { name: 'Zurück' }).click();
  await expect(page.getByRole('list', { name: 'Übungen' })).toContainText('Sandbag Clean');

  await page.getByRole('button', { name: /^Sandbag Clean/ }).click();
  await page.getByRole('button', { name: 'Bearbeiten' }).click();
  await page.getByRole('button', { name: 'Übung löschen' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Löschen' }).click();
  await expect(page.getByRole('list', { name: 'Übungen' })).not.toContainText('Sandbag Clean');
});

test('Muster: Hauptmuster als Auswahlfeld, Nebenmuster mit Balken (E-170, E-173)', async ({ page }) => {
  await page.goto('./#/bibliothek/uebung/kb-swing/bearbeiten');
  const core = page.getByRole('slider', { name: 'Faktor Core' });
  await expect(core).toHaveValue('0.5');
  // Tippen trifft genau das Feld unter dem Finger, auch am Rand des Feldes.
  const box = await core.boundingBox();
  if (!box) throw new Error('Balken fehlt');
  for (const [x, value] of [
    [0.72, '0.75'],
    [0.05, '0.25'],
    [0.97, '1'],
    [0.28, '0.5'],
    [0.53, '0.75'],
  ] as const) {
    await page.mouse.click(box.x + box.width * x, box.y + box.height / 2);
    await expect(core).toHaveValue(value);
  }

  // Ein neues Nebenmuster wird direkt gewählt; vergebene stehen nicht zur Wahl.
  await page.getByRole('button', { name: 'Nebenmuster hinzufügen' }).click();
  const sheet = page.getByRole('dialog', { name: 'Nebenmuster' });
  await expect(sheet.getByRole('radio', { name: /^(Core|Hinge)/ })).toHaveCount(0);
  await sheet.getByRole('radio', { name: /^Carry/ }).click();
  await expect(page.getByRole('slider', { name: 'Faktor Carry' })).toHaveValue('0.5');
  await page.getByRole('button', { name: 'Entfernen: Core' }).click();
  await page.getByRole('button', { name: 'Speichern' }).first().click();
  await expect(page.getByText('Carry × 0,5')).toBeVisible();
  await expect(page.getByText(/^Core ×/)).toHaveCount(0);

  // Wird ein Nebenmuster zum Hauptmuster, fällt es als Nebenmuster weg; das Hauptmuster hat keinen Balken.
  await page.getByRole('button', { name: 'Bearbeiten' }).click();
  await page.getByRole('button', { name: 'Hauptmuster: Hinge' }).click();
  await page
    .getByRole('dialog', { name: 'Hauptmuster' })
    .getByRole('radio', { name: /^Carry/ })
    .click();
  await expect(page.getByRole('button', { name: 'Hauptmuster: Carry' })).toBeVisible();
  await expect(page.getByRole('slider')).toHaveCount(0);
});

test('Ausdauer: weder Einseitig noch Anzahl, Details ohne Seiten (E-173)', async ({ page }) => {
  await page.goto('./#/bibliothek/uebung/row');
  await expect(page.getByRole('listitem').filter({ hasText: 'Equipment Rower' })).toBeVisible();
  await expect(page.getByText('Beidseitig')).toHaveCount(0);
  await page.getByRole('button', { name: 'Bearbeiten' }).click();
  await expect(page.getByRole('button', { name: 'Equipment: Rower' })).toBeVisible();
  await expect(page.getByRole('switch', { name: 'Einseitig' })).toHaveCount(0);
  await expect(page.getByRole('group', { name: 'Anzahl gleichzeitig' })).toHaveCount(0);
  // Mit anderem Equipment sind beide da.
  await page.getByRole('button', { name: 'Equipment: Rower' }).click();
  await page.getByRole('dialog', { name: 'Equipment' }).getByRole('radio', { name: 'Kettlebell' }).click();
  await expect(page.getByRole('switch', { name: 'Einseitig' })).toBeVisible();
  await expect(page.getByRole('group', { name: 'Anzahl gleichzeitig' })).toBeVisible();
});

test('Ausdauer: ein früher gespeicherter Seitenablauf lässt sich entfernen (B-086)', async ({ page }, info) => {
  test.skip(info.project.name === 'pc', 'Handy-Ablauf mit Blatt Eintrag');
  await page.goto('./#/bibliothek/uebungen');
  await expect(page.getByRole('list', { name: 'Übungen' })).toContainText('Row');
  // Stand vor E-173: Row als einseitig gespeichert, ein Eintrag mit Ablauf.
  await page.evaluate(
    () =>
      new Promise<void>((res, rej) => {
        const r = indexedDB.open('workout-builder');
        r.onerror = () => rej(r.error);
        r.onsuccess = () => {
          const tx = r.result.transaction(['exercises', 'workouts'], 'readwrite');
          const ex = tx.objectStore('exercises');
          const g = ex.get('row');
          g.onsuccess = () => ex.put({ ...g.result, unilateral: true, sides: 'sequential' });
          const entry = {
            id: 'c',
            exerciseId: 'row',
            name: 'Row',
            measure: 'meters',
            dose: { mode: 'fixed', value: 500 },
            sides: 'sequential',
          };
          const format = { kind: 'amrap', durationSec: 60 };
          const module = { id: 'm', role: 'Hauptteil', title: '', format, entries: [entry], transition: { kind: 'direct' } };
          tx.objectStore('workouts').put({ id: 'e2e-row', name: 'Row Test', status: 'saved', updatedAt: 1, v: 1, modules: [module] });
          tx.oncomplete = () => {
            r.result.close();
            res();
          };
          tx.onerror = () => rej(tx.error);
        };
      }),
  );
  await page.goto('./#/bibliothek/workout/e2e-row');
  await page.reload();
  await page.locator('[data-entry]').first().click();
  const sheet = page.getByRole('dialog', { name: 'Row' });
  await sheet.getByRole('button', { name: 'beidseitig' }).click();
  await expect(sheet.getByRole('group', { name: 'Seiten' })).toHaveCount(0);
});
