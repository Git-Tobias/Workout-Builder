import type { Locator, Page } from '@playwright/test';
import { expect, test } from './test';

/** Kopf des Steckbriefs (E-307): Figuren der Muster, darunter eine Zeile Text. */
const patternsOf = (page: Page) => page.getByRole('list', { name: 'Bewegungsmuster' }).getByRole('listitem');
const factsOf = (page: Page) => page.locator('.facts p');

test('Kopf zeigt das ganze Equipment, weiteres mit „+“, und nichts doppelt (E-307, B-305)', async ({ page }) => {
  for (const [id, facts] of [
    ['bar-facing-burpee', 'Körpergewicht + Barbell · Full'],
    ['db-step-up', '2 × Dumbbell + Plyo Box · Lower'],
    ['plank', 'Körpergewicht · Warm-up'],
  ] as const) {
    await page.goto(`./#/bibliothek/uebung/${id}`);
    await expect(factsOf(page)).toHaveText(facts);
  }
  await expect(page.getByRole('listitem').filter({ hasText: 'Equipment Körpergewicht' })).toBeVisible();
  // Heißt die Übung wie ihr Equipment, steht es nur in den Details.
  await page.goto('./#/bibliothek/uebung/airbike');
  await expect(page.getByRole('heading', { name: 'Airbike', level: 1 })).toBeVisible();
  await expect(factsOf(page).filter({ hasText: 'Airbike' })).toHaveCount(0);
  await expect(patternsOf(page)).toHaveCount(0);
  await expect(page.getByRole('listitem').filter({ hasText: 'Equipment Airbike' })).toBeVisible();
});

test('Steckbrief: ansehen, bearbeiten, zurücksetzen (M2.2)', async ({ page }) => {
  await page.goto('./#/bibliothek/uebungen');
  await page.getByRole('button', { name: /^KB Swing/ }).click();
  await expect(page.getByRole('heading', { name: 'KB Swing', level: 1 })).toBeVisible();
  // Details: je Angabe eine Zeile, auch was schon oben steht (E-170, E-307).
  const row = (text: string) => page.getByRole('listitem').filter({ hasText: text });
  await expect(row('Equipment Kettlebell')).toBeVisible();
  await expect(row('Bewegungsmuster Hinge')).toBeVisible();
  await expect(row('Body Focus Lower, Core')).toBeVisible();
  await expect(row('Kategorie Explosiv, Grip')).toBeVisible();
  await expect(row('Einheiten Wdh oder Zeit')).toBeVisible();
  await expect(row('Standardübung in der App enthalten')).toBeVisible();
  // „Beidseitig“ sagt nichts, nur „Einseitig“ steht da (E-174).
  await expect(page.getByText('Beidseitig')).toHaveCount(0);

  await page.getByRole('button', { name: 'Bearbeiten' }).click();
  await expect(page.getByRole('navigation', { name: 'Hauptnavigation' })).toHaveCount(0);
  await expect(page.getByText('Mit Arbeitsgewichten')).toHaveCount(0);
  await page.getByLabel(/^Hinweis/).fill('Glocke auf Brusthöhe');
  await page.getByRole('button', { name: 'Speichern' }).first().click();

  await expect(page.getByRole('heading', { name: 'KB Swing', level: 1 })).toBeVisible();
  const howTo = page.getByRole('main').getByRole('button', { name: /^Ausführung/ });
  await howTo.click();
  await expect(page.getByRole('dialog').getByText('Glocke auf Brusthöhe')).toBeVisible();
  await page.keyboard.press('Escape');
  // Dass die Übung vom Startbestand abweicht, steht nicht im Steckbrief (E-172).
  await expect(page.getByText('geändert')).toHaveCount(0);

  // Bleibt nach Neuladen, lässt sich auf Standard zurücksetzen.
  await page.reload();
  await howTo.click();
  await expect(page.getByRole('dialog').getByText('Glocke auf Brusthöhe')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Bearbeiten' }).click();
  await page.getByRole('button', { name: 'Auf Standard zurücksetzen' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Zurücksetzen' }).click();
  await page.getByRole('button', { name: 'Speichern' }).first().click();
  await howTo.click();
  await expect(page.getByRole('dialog').getByRole('heading', { name: 'Bewegungsstandard' })).toBeVisible();
  await expect(page.getByText('Glocke auf Brusthöhe')).toHaveCount(0);
  await page.keyboard.press('Escape');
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
  // Tempo bleibt je Einheit erhalten, auch wenn die Schreibweise wechselt: 15 cal/min = 900 cal/h.
  await expect(page.getByRole('button', { name: /^Meter .*2:05 min\/500 m$/ })).toBeVisible();
  await page.getByRole('button', { name: 'Bearbeiten' }).click();
  await page.getByRole('button', { name: 'cal/h' }).click();
  await expect(page.getByRole('button', { name: 'cal/min' })).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('button', { name: 'min/km' }).click();
  await expect(page.getByRole('button', { name: 'min/500 m' })).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('button', { name: 'Speichern' }).first().click();
  await expect(page.getByRole('button', { name: 'Kalorien 900 cal/h' })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Meter .*4:10 min\/km/ })).toBeVisible();
});

test('Angaben: oben im Steckbrief, Body Focus änderbar, Filter in Übungen und Workouts (E-169)', async ({ page }) => {
  await page.goto('./#/bibliothek/uebung/kb-swing');
  await expect(patternsOf(page)).toHaveText(['Hinge']);
  // Erst Equipment, dann Body Focus, dann der Rest (E-307).
  await expect(factsOf(page)).toHaveText('Kettlebell · Lower · Core · Explosiv · Grip');
  await page.getByRole('button', { name: 'Bearbeiten' }).click();
  await page.getByRole('group', { name: 'Body Focus' }).getByRole('button', { name: 'Full' }).click();
  await page.getByRole('button', { name: 'Speichern' }).first().click();
  await expect(factsOf(page)).toHaveText('Kettlebell · Full · Explosiv · Grip');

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
  await expect(factsOf(page)).toHaveText('Kettlebell · Lower · Upper · Explosiv · Grip');

  await page.goto('./#/bibliothek/uebungen');
  const pick = async (...tags: string[]) => {
    await page.getByRole('button', { name: 'Filter', exact: true }).click();
    const sheet = page.getByRole('dialog', { name: 'Filter' });
    for (const name of tags) await sheet.getByRole('button', { name, exact: true }).click();
    await sheet.getByRole('button', { name: /zeigen$/ }).click();
  };
  await pick('Upper', 'Lower', 'Kettlebell');
  const list = page.getByRole('list', { name: 'Übungen' });
  await expect(list).toContainText('KB Swing');
  await expect(list).not.toContainText('Goblet Squat');
  await expect(page.getByRole('button', { name: 'Filter · 3' })).toHaveAttribute('aria-pressed', 'true');

  await page.goto('./#/bibliothek/workouts');
  await pick('Barbell');
  const hits = page.getByRole('list', { name: 'Workout suchen' });
  await expect(hits).toContainText('Fran');
  await expect(hits).not.toContainText('Cindy');
});

test('Kategorien: im Steckbrief, beim Bearbeiten wählbar, im Filter mit „Ohne Sprünge“ (E-304)', async ({ page }) => {
  await page.goto('./#/bibliothek/uebung/back-squat');
  await expect(patternsOf(page)).toHaveText(['Squat']);
  await expect(factsOf(page)).toHaveText('Barbell + Squat Rack · Lower');
  await page.getByRole('button', { name: 'Bearbeiten' }).click();
  const choice = page.getByRole('group', { name: 'Kategorie' });
  await expect(choice.getByRole('button')).toHaveText(['Warm-up', 'Mobility', 'Skill', 'Explosiv', 'Grip']);
  await choice.getByRole('button', { name: 'Skill' }).click();
  await page.getByRole('button', { name: 'Speichern' }).first().click();
  await expect(factsOf(page)).toHaveText('Barbell + Squat Rack · Lower · Skill');

  await page.goto('./#/bibliothek/uebungen');
  await page.getByRole('button', { name: 'Filter', exact: true }).click();
  const sheet = page.getByRole('dialog', { name: 'Filter' });
  const group = sheet.getByRole('group', { name: 'Kategorie' });
  await group.getByRole('button', { name: 'Explosiv' }).click();
  await group.getByRole('button', { name: 'Ohne Sprünge' }).click();
  await expect(sheet.getByText('Ohne Sprünge: alles ohne das Muster Jump.')).toBeVisible();
  await sheet.getByRole('button', { name: /zeigen$/ }).click();
  const list = page.getByRole('list', { name: 'Übungen' });
  await expect(list).toContainText('KB Swing');
  await expect(list).not.toContainText('Box Jump');
  await page.getByRole('button', { name: 'Explosiv entfernen' }).click();
  await expect(list).toContainText('Back Squat');
});

test('Einseitig: im Steckbrief ohne Ablauf, im Editor je Eintrag wählbar (E-169)', async ({ page }, info) => {
  test.skip(info.project.name === 'pc', 'Handy-Ablauf mit Blatt Eintrag');
  await page.goto('./#/bibliothek/uebung/goblet-squat/bearbeiten');
  await page.getByRole('switch', { name: 'Einseitig' }).click();
  await expect(page.getByText('Nacheinander')).toHaveCount(0);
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
  await expect(entry.getByRole('button', { name: 'Nacheinander' })).toHaveAttribute('aria-pressed', 'true');
  await entry.getByRole('button', { name: 'Abwechselnd' }).click();
  await expect(entry.getByRole('button', { name: 'Abwechselnd' })).toHaveAttribute('aria-pressed', 'true');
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
  await page.getByRole('button', { name: 'Bewegungsmuster: Keins' }).click();
  const patterns = page.getByRole('dialog', { name: 'Bewegungsmuster' });
  await patterns.getByRole('checkbox', { name: 'Hinge' }).click();
  await patterns.getByRole('button', { name: 'Fertig' }).click();
  await page.getByRole('button', { name: /^Equipment:/ }).click();
  await page.getByRole('dialog', { name: 'Equipment' }).getByRole('radio', { name: 'Sandbag' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Equipment: Sandbag' })).toBeVisible();
  await page.getByRole('button', { name: 'Übung anlegen' }).click();
  await expect(page.getByRole('heading', { name: 'Sandbag Clean', level: 1 })).toBeVisible();
  await expect(factsOf(page)).toHaveText('Sandbag · Lower · Eigene');

  await page.getByRole('button', { name: 'Zurück' }).click();
  await expect(page.getByRole('list', { name: 'Übungen' })).toContainText('Sandbag Clean');

  // In der Liste steht „Eigene“ nur bei selbst angelegten (E-306).
  await expect(page.getByRole('button', { name: /^Sandbag Clean/ })).toContainText('Hinge · Sandbag · Eigene');
  await expect(page.getByRole('button', { name: /^KB Swing/ })).not.toContainText('Eigene');
  await page.getByRole('button', { name: /^Sandbag Clean/ }).click();
  await page.getByRole('button', { name: 'Bearbeiten' }).click();
  await page.getByRole('button', { name: 'Übung löschen' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Löschen' }).click();
  await expect(page.getByRole('list', { name: 'Übungen' })).not.toContainText('Sandbag Clean');
});

test('Haken und Punkte in Auswahllisten bleiben rund und klein (B-222)', async ({ page }) => {
  await page.goto('./#/bibliothek/uebungen');
  await page.getByRole('button', { name: 'Neue Übung' }).click();
  const markOf = (row: Locator) =>
    row
      .locator('span[aria-hidden="true"]')
      .last()
      .evaluate((el: HTMLElement) => [el.offsetWidth, el.offsetHeight]);
  await page.getByRole('button', { name: 'Bewegungsmuster: Keins' }).click();
  const patterns = page.getByRole('dialog', { name: 'Bewegungsmuster' });
  expect(await markOf(patterns.getByRole('checkbox', { name: 'Hinge' }))).toEqual([28, 28]);
  await patterns.getByRole('button', { name: 'Fertig' }).click();
  await page.getByRole('button', { name: /^Equipment:/ }).click();
  const gear = page.getByRole('dialog', { name: 'Equipment' });
  expect(await markOf(gear.getByRole('radio', { name: 'Sandbag' }))).toEqual([24, 24]);
});

test('Bewegungsmuster: mehrere im Blatt wählen, Feld und Tags zeigen sie gleichwertig (E-204)', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('./#/bibliothek/uebung/kb-swing/bearbeiten');
  await page.getByRole('button', { name: 'Bewegungsmuster: Hinge', exact: true }).click();
  const sheet = page.getByRole('dialog', { name: 'Bewegungsmuster' });
  await expect(sheet.getByRole('checkbox')).toHaveCount(11);
  await expect(sheet.getByRole('checkbox', { name: 'Hinge' })).toBeChecked();
  // Reihenfolge des Antippens egal: gespeichert und gezeigt wird immer gleich (P-29).
  await sheet.getByRole('checkbox', { name: 'Pull V' }).click();
  await sheet.getByRole('checkbox', { name: 'Squat' }).click();
  await sheet.getByRole('button', { name: 'Fertig' }).click();
  const field = page.getByRole('button', { name: 'Bewegungsmuster: Squat, Hinge, Pull V' });
  await expect(field).toBeVisible();
  expect(await field.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
  await page.getByRole('button', { name: 'Speichern' }).first().click();
  await expect(patternsOf(page)).toHaveText(['Squat', 'Hinge', 'Pull V']);

  // Ohne Muster steht „Keins“, wie bei den Ergometern.
  await page.getByRole('button', { name: 'Bearbeiten' }).click();
  await field.click();
  for (const name of ['Squat', 'Hinge', 'Pull V']) await sheet.getByRole('checkbox', { name }).click();
  await sheet.getByRole('button', { name: 'Fertig' }).click();
  await expect(page.getByRole('button', { name: 'Bewegungsmuster: Keins' })).toBeVisible();
});

test('Bewegungsmuster: Push V wählt Push H ab, Pull H bleibt (E-268)', async ({ page }) => {
  await page.goto('./#/bibliothek/uebung/push-up/bearbeiten');
  await page.getByRole('button', { name: 'Bewegungsmuster: Push H', exact: true }).click();
  const sheet = page.getByRole('dialog', { name: 'Bewegungsmuster' });
  const box = (name: string) => sheet.getByRole('checkbox', { name });
  await box('Pull H').click();
  await expect(box('Push V')).toBeEnabled();
  await box('Push V').click();
  await expect(box('Push V')).toBeChecked();
  await expect(box('Push H')).not.toBeChecked();
  await expect(box('Pull H')).toBeChecked();
  await sheet.getByRole('button', { name: 'Fertig' }).click();
  await expect(page.getByRole('button', { name: 'Bewegungsmuster: Push V, Pull H', exact: true })).toBeVisible();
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
  await sheet.getByRole('button', { name: 'Beidseitig' }).click();
  await expect(sheet.getByRole('group', { name: 'Seiten' })).toHaveCount(0);
});
