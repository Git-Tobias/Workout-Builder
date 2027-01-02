import { expect, type Page, test } from './test';

/** Start-Seite → Briefing → Starten (E-103). Eine Zeile der Liste öffnet das Briefing (E-141). */
async function startWorkout(page: Page, name: string) {
  await page.getByText(name, { exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Ablauf' })).toBeVisible();
  await page.getByRole('button', { name: 'Starten', exact: true }).click();
}

test.beforeEach(async ({ page }) => {
  await page.clock.install();
  await page.goto('./#/start');
});

test('führt 21-15-9 mit Schema-Leiste und Restzeit-AMRAP', async ({ page }) => {
  await startWorkout(page, '21-15-9 & Swing-Finisher');
  await expect(page.getByText('Gleich geht’s los')).toBeVisible();
  await page.clock.fastForward(11_000);
  await expect(page.getByRole('list', { name: 'Übungen dieser Runde' })).toContainText('42 Double Under');
  await page.clock.fastForward(60_000);
  await page.getByRole('button', { name: 'Runde fertig → 15' }).click();
  await expect(page.getByRole('list', { name: 'Übungen dieser Runde' })).toContainText('30 Double Under');
  // Versehentlich getippt und zurückgenommen (E-123); dazwischen vergeht Zeit, ein Doppeltipp zählte nicht (E-344).
  await page.clock.fastForward(30_000);
  await page.getByRole('button', { name: 'Runde fertig → 9' }).click();
  await page.getByRole('button', { name: 'Runde zurück' }).click();
  await expect(page.getByRole('list', { name: 'Übungen dieser Runde' })).toContainText('30 Double Under');
  await page.getByRole('button', { name: 'Runde fertig → 9' }).click();
  await page.clock.fastForward(30_000);
  await page.getByRole('button', { name: 'Runde fertig', exact: true }).click();
  await expect(page.getByText('Finisher · AMRAP in der Restzeit')).toBeVisible();
  await page.clock.fastForward(5_000);
  await page.getByRole('button', { name: 'Runde +1' }).click();
  await expect(page.getByText('Runde 2', { exact: true })).toBeVisible();
});

test('übersteht ein Neuladen und setzt fort (Autosave)', async ({ page }) => {
  await startWorkout(page, 'KB Hinge & Push');
  await page.clock.fastForward(15_000);
  await page.reload();
  await expect(page.getByText('Workout läuft noch')).toBeVisible();
  await page.getByRole('button', { name: 'Fortsetzen' }).click();
  await expect(page.getByText('Buy-in · Tabata 8 × 20/10')).toBeVisible();
});

test('pausiert mit Taste P und beendet über das Menü', async ({ page }) => {
  await startWorkout(page, 'E3MOM Pull & Core');
  await page.clock.fastForward(12_000);
  await page.keyboard.press('p');
  await expect(page.getByText('Pausiert')).toBeVisible();
  // „Weiter“ überspringt Abschnitte; nach einer Pause geht es eindeutig mit „Fortsetzen“ weiter,
  // auch für Vorleser an der runden Pause-Taste (B-037).
  await expect(page.getByRole('button', { name: 'Fortsetzen' })).toHaveCount(2);
  await expect(page.getByRole('button', { name: 'Weiter' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Mehr' }).click();
  await page.getByRole('button', { name: 'Workout beenden' }).click();
  await expect(page.getByRole('heading', { name: 'Geschafft' })).toBeVisible();
  await expect(page.getByText('vorzeitig beendet')).toBeVisible();
  // Danach (E-085, E-145): Speichern erst mit Sternen.
  await expect(page.getByRole('button', { name: 'Speichern' })).toBeDisabled();
  await page.getByRole('radiogroup', { name: 'Sterne' }).getByRole('radio', { name: '4 von 5' }).click();
  await page.getByRole('radiogroup', { name: 'Gesamt-RPE' }).getByRole('radio', { name: 'RPE 8' }).click();
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByRole('heading', { name: 'Start', level: 1 })).toBeVisible();
  // Im Verlauf (E-141): die Liste zeigt, wie oft und wann zuletzt.
  await expect(page.getByRole('listitem').filter({ hasText: 'E3MOM Pull & Core' })).toContainText('1× · heute');
});

test('verwirft ein im Vorlauf abgebrochenes Workout direkt (E-124)', async ({ page }) => {
  await startWorkout(page, 'E3MOM Pull & Core');
  await page.clock.fastForward(3_000);
  await page.getByRole('button', { name: 'Mehr' }).click();
  await page.getByRole('button', { name: 'Workout beenden' }).click();
  await expect(page.getByRole('heading', { name: 'Start', level: 1 })).toBeVisible();
  await expect(page.getByText('Workout läuft noch')).toHaveCount(0);
});

test('zeigt bei Timern ohne Übungen die Schritte, springt per Antippen und überspringt Pausen (E-124, E-127, E-131)', async ({ page }) => {
  await startWorkout(page, 'Nur Timer: Tabata');
  const steps = page.getByRole('list', { name: 'Schritte' });
  await expect(steps).toContainText('Vorlauf');
  await expect(steps).toContainText('Work 8');
  await page.clock.fastForward(11_000 + 60_000);
  await expect(page.getByText('Runde 3 von 8')).toBeVisible();
  // Auch mit nur einem Modul: Die große Uhr zeigt nur den Abschnitt, daher die Gesamtzeit (E-129).
  await expect(page.getByText('Gesamt noch 2:49')).toBeVisible();
  await steps.getByRole('button', { name: /Work 1/ }).click();
  await expect(page.getByText('Runde 1 von 8')).toBeVisible();
  await steps.getByRole('button', { name: /Work 5/ }).click();
  await expect(page.getByText('Runde 5 von 8')).toBeVisible();
  // „Weiter“ in der Pause überspringt nur die Pause, nicht das Workout (Tobis Test 17.12., E-131).
  await page.clock.fastForward(21_000);
  await expect(page.getByText('Pause · Gleich: Runde 6 von 8')).toBeVisible();
  await page.getByRole('button', { name: 'Weiter' }).click();
  await expect(page.getByText('Runde 6 von 8', { exact: true })).toBeVisible();
  // Bei nur einem Modul wäre „Modul beenden“ dasselbe wie „Workout beenden“.
  await page.getByRole('button', { name: 'Mehr' }).click();
  await expect(page.getByRole('button', { name: 'Modul beenden' })).toHaveCount(0);
});

test('wählt Übungen per Antippen und geht nach der Zeit-Übung von selbst weiter (E-127)', async ({ page }) => {
  await startWorkout(page, 'Einseitig & Double KB');
  await page.clock.fastForward(11_000);
  const list = page.getByRole('list', { name: 'Übungen dieser Runde' });
  await expect(list).toContainText('2 × 16 kg');
  // „Nacheinander“ steht als zwei Zeilen da (E-128).
  await expect(list.getByRole('button', { name: /Single Arm KB Swing/ })).toHaveCount(2);
  await list.getByRole('button', { name: /Side Plank.*Links/ }).click();
  await page.clock.fastForward(4_000);
  await expect(list.locator('li.focus')).toContainText('Links');
  await page.clock.fastForward(23_000);
  await expect(list.locator('li.focus')).toContainText('Rechts');
  await page.clock.fastForward(23_000);
  await expect(page.getByText('Runde 2 von 3')).toBeVisible();
});

/** Legt ein Workout mit diesen Modulen an und startet es; der Vorlauf (10 s) läuft dann. */
async function startModules(page: Page, modules: readonly object[]) {
  await expect(page.getByRole('heading', { name: 'Start', level: 1 })).toBeVisible();
  await page.evaluate(
    (modules) =>
      new Promise<void>((res, rej) => {
        const r = indexedDB.open('workout-builder');
        r.onerror = () => rej(r.error);
        r.onsuccess = () => {
          const tx = r.result.transaction('workouts', 'readwrite');
          tx.objectStore('workouts').put({ id: 'e2e-ablauf', name: 'Ablauf Test', status: 'saved', updatedAt: 1, v: 1, modules });
          tx.oncomplete = () => res();
          tx.onerror = () => rej(tx.error);
        };
      }),
    modules,
  );
  await page.goto('./#/start/e2e-ablauf');
  await page.reload();
  await page.getByRole('button', { name: 'Starten', exact: true }).click();
}

const reps = (id: string, name: string, dose: object = { mode: 'fixed', value: 10 }) => ({ id, name, measure: 'reps', dose });
const direct = { transition: { kind: 'direct' }, title: '' };
const sprint = {
  ...direct,
  id: 'm1',
  role: 'Buy-in',
  title: 'Sprint',
  format: { kind: 'intervals', workSec: 20, restSec: 10, rounds: 2, skipLastRest: true },
  entries: [reps('a', 'Push-up', { mode: 'max' }), reps('b', 'Air Squat', { mode: 'max' })],
};
const amrap = { ...direct, id: 'm2', role: 'Hauptteil', format: { kind: 'amrap', durationSec: 60 }, entries: [reps('c', 'Burpee')] };
const forTime = {
  ...direct,
  id: 'm3',
  role: 'Finisher',
  format: { kind: 'forTime', rounds: 3 },
  schema: [21, 15, 9],
  entries: [reps('d', 'Sit-up', { mode: 'schema', factor: 1 }), reps('e', 'Lunge')],
};

/** Füllung der Balken je Modul, 0 bis 1. */
const bars = (page: Page) =>
  page.locator('.parts i').evaluateAll((all) => all.map((x) => Number(/scaleX\((.+)\)/.exec((x as HTMLElement).style.transform)?.[1])));

test('Ab zwei Modulen: Balken je Modul füllen sich, der Modulname öffnet den Ablauf (E-210)', async ({ page }) => {
  await startModules(page, [sprint, amrap, forTime]);
  await expect(page.getByText('Gleich geht’s los')).toBeVisible();
  expect(await bars(page)).toEqual([0, 0, 0]);
  // Intervalle: 50 s ohne die letzte Pause, danach das AMRAP.
  await page.clock.runFor(35_000);
  await expect(page.getByRole('button', { name: 'Buy-in · Sprint, Modul 1 von 3, Ablauf' })).toBeVisible();
  expect((await bars(page))[0]).toBeCloseTo(0.5, 1);
  await page.clock.runFor(55_000);
  const name = page.getByRole('button', { name: 'Hauptteil, Modul 2 von 3, Ablauf' });
  const half = await bars(page);
  expect([half[0], half[2]]).toEqual([1, 0]);
  expect(half[1]).toBeCloseTo(0.5, 1);

  await name.click();
  const flow = page.getByRole('dialog', { name: 'Ablauf' });
  const items = flow.getByRole('listitem');
  await expect(items).toHaveCount(3);
  await expect(items.nth(0).getByRole('img', { name: 'Fertig' })).toBeVisible();
  await expect(items.nth(0)).toContainText('Max Push-up · Max Air Squat');
  await expect(items.nth(1)).toContainText('Jetzt');
  await expect(items.nth(2)).toContainText('Finisher · For Time · 21-15-9');
  await expect(items.nth(2)).toContainText('Sit-up · 10 Lunge');
  // Die Uhr läuft weiter; auch das Blatt rückt mit.
  await page.clock.runFor(31_000);
  await expect(items.nth(2)).toContainText('Jetzt');
  await page.goBack();
  await expect(flow).toHaveCount(0);

  await page.getByRole('button', { name: 'Runde fertig → 15' }).click();
  expect((await bars(page))[2]).toBeCloseTo(1 / 3, 2);
  await page.getByRole('button', { name: 'Runde zurück' }).click();
  expect((await bars(page))[2]).toBe(0);
});

test('Nur eine Runde: Die Statuszeile nennt keine Runde, nur das Cap, und die Taste heißt „Fertig“ (E-281, E-301)', async ({ page }) => {
  const once = {
    ...direct,
    id: 'm3',
    role: 'Finisher',
    format: { kind: 'forTime', rounds: 1, capSec: 60 },
    entries: [reps('d', 'Sit-up')],
  };
  const status = page.locator('.status');
  await startModules(page, [once, { ...once, id: 'm4', format: { kind: 'forTime', rounds: 1 } }]);
  await page.clock.runFor(15_000);
  await expect(status).toHaveText(/^Cap noch 0:5\d$/);
  await page.getByRole('button', { name: 'Fertig', exact: true }).click();
  await expect(page.getByRole('button', { name: /Modul 2 von 2/ })).toBeVisible();
  await expect(status).toHaveText('');
});

test('Ein einziges Modul: weder Balken noch Pfeil; Intervalle zeigen alle Übungen, in der Pause die nächste (E-210)', async ({ page }) => {
  await startModules(page, [sprint]);
  await page.clock.runFor(15_000);
  await expect(page.getByText('Buy-in · Sprint')).toBeVisible();
  await expect(page.getByRole('button', { name: /Ablauf/ })).toHaveCount(0);
  await expect(page.locator('.parts')).toHaveCount(0);

  const rows = page.getByRole('list', { name: 'Übungen dieser Runde' }).getByRole('listitem');
  await expect(rows).toHaveCount(2);
  await expect(page.locator('li.focus')).toContainText('Push-up');
  await page.clock.runFor(18_000);
  await expect(page.getByText('Pause · Gleich: Runde 2 von 2')).toBeVisible();
  await expect(page.locator('li.focus')).toContainText('Air Squat');
});

test('EMOM im Wechsel: je Fenster eine Übung, im Rest ist schon die nächste markiert (E-255)', async ({ page }) => {
  const format = { kind: 'everyX', intervalSec: 60, rounds: 3, turns: true };
  await startModules(page, [{ ...direct, id: 'm', role: 'Hauptteil', format, entries: [reps('a', 'Wall Ball'), reps('b', 'Pull-up')] }]);
  await page.clock.runFor(11_000);
  const rows = page.getByRole('list', { name: 'Übungen dieser Runde' }).getByRole('listitem');
  await expect(rows).toHaveCount(2);
  await expect(page.locator('li.focus')).toContainText('Wall Ball');
  // Der Timer gibt die Übung vor, antippen geht nicht.
  await expect(rows.getByRole('button', { name: /Pull-up/ })).toBeDisabled();
  await page.getByRole('button', { name: 'Runde fertig' }).click();
  await expect(page.getByText('Pause · Gleich: Runde 2 von 3')).toBeVisible();
  // Auch neben „Runde zurück“ steht der Name des Moduls ganz da; „im Wechsel“ sagt schon die markierte Zeile.
  await page.setViewportSize({ width: 360, height: 740 });
  await expect(page.getByText('EMOM × 3', { exact: true })).toBeVisible();
  expect(await page.getByText('Hauptteil', { exact: true }).evaluate((t) => t.scrollWidth <= t.clientWidth)).toBe(true);
  await expect(page.locator('li.focus')).toContainText('Pull-up');
  await page.clock.runFor(60_000);
  await expect(page.getByText('Runde 2 von 3', { exact: true })).toBeVisible();
  await expect(page.locator('li.focus')).toContainText('Pull-up');
  await page.clock.runFor(60_000);
  await expect(page.locator('li.focus')).toContainText('Wall Ball');
  // Nach dem letzten Fenster kommt nichts mehr.
  await page.getByRole('button', { name: 'Runde fertig' }).click();
  await expect(page.locator('li.focus')).toHaveCount(0);
});

test('Die große Uhr passt auch auf schmale Handys, bis über 100 Minuten (B-163, P-12)', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await startModules(page, [{ ...amrap, format: { kind: 'amrap', durationSec: 7200 } }]);
  await page.clock.runFor(11_000);
  const clock = page.getByRole('region', { name: 'Uhr' }).locator('.big');
  await expect(clock).toHaveText('119:59');
  for (const text of [/^1\d\d:/, /^\d\d:/]) {
    await expect(clock).toHaveText(text);
    for (const width of [320, 360, 412]) {
      await page.setViewportSize({ width, height: 700 });
      const [left, right] = await clock.evaluate((el) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        const box = range.getBoundingClientRect();
        return [box.left, box.right];
      });
      expect(left, `links bei ${width}`).toBeGreaterThanOrEqual(20);
      expect(right, `rechts bei ${width}`).toBeLessThanOrEqual(width - 20);
    }
    await page.clock.fastForward(25 * 60_000);
  }
});

test('Viele Übungen: Die Liste scrollt in ihrer Karte, jede Zeile bleibt ganz lesbar, die laufende im Bild (B-209, P-12)', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 740 });
  const names = ['Run', 'SkiErg', 'Sled Push', 'Burpee Broad Jump', 'Row', 'Farmer Carry', 'Walking Lunge', 'Wall Ball', 'Sit-up', 'Plank'];
  const entries = names.map((name, i) => ({ ...reps(`e${i}`, name), load: { kg: 20, range: 'Moderate' }, cue: 'Ruhig atmen' }));
  await startModules(page, [{ ...direct, id: 'm', role: 'Hauptteil', format: { kind: 'forTime', rounds: 1 }, entries }]);
  await page.clock.runFor(11_000);
  const list = page.getByRole('list', { name: 'Übungen dieser Runde' });
  const cut = () => list.getByRole('listitem').evaluateAll((rows) => rows.filter((r) => r.scrollHeight > r.clientHeight).length);
  expect(await cut()).toBe(0);
  expect(await list.evaluate((l) => l.scrollHeight > l.clientHeight)).toBe(true);
  // Auch die letzte lässt sich wählen und steht dann ganz in der Karte.
  await list.getByRole('button', { name: /Plank/ }).click();
  const row = list.locator('li.focus');
  await expect(row).toContainText('Plank');
  await expect(row).toBeInViewport({ ratio: 1 });
  expect(await cut()).toBe(0);
});

test('Kopfzeile: Der Name des Moduls steht ganz da, auch schmal neben Cap und Runde (B-215, P-12)', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  const format = { kind: 'forTime', rounds: 4, capSec: 45 * 60 };
  const entries = [reps('a', 'Push-up')];
  await startModules(page, [
    { ...direct, id: 'm1', role: 'Hauptteil', title: 'For Time', format, entries },
    { ...direct, id: 'm2', role: 'Finisher', format: { kind: 'amrap', durationSec: 60 }, entries },
  ]);
  await page.clock.runFor(11_000);
  const title = page.getByRole('button', { name: 'Hauptteil · For Time, Modul 1 von 2, Ablauf' }).locator('span').first();
  await expect(title).toHaveText('Hauptteil · For Time');
  const uhr = page.getByRole('region', { name: 'Uhr' });
  const top = (await uhr.boundingBox())?.y;
  expect(await title.evaluate((t) => t.scrollWidth <= t.clientWidth && t.scrollHeight <= t.clientHeight)).toBe(true);
  // Zwei Zeilen passen in die Höhe der Tasten daneben: Die Uhr steht so hoch wie bei einem kurzen Namen.
  await title.evaluate((t) => (t.textContent = 'AMRAP'));
  expect((await uhr.boundingBox())?.y).toBe(top);
});

test('PC: Nach einem Mausklick auf Pause oder „Mehr“ zählt die Leertaste weiter Runden; mit Tab löst sie die Taste aus (B-210)', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'pc', 'Tastatur');
  await startWorkout(page, 'Cindy');
  await page.clock.runFor(11_000);
  await page.getByRole('button', { name: 'Pause' }).click();
  await page.clock.runFor(1_000);
  await page.getByRole('button', { name: 'Fortsetzen' }).first().click();
  await page.clock.runFor(1_000);
  await page.keyboard.press('Space');
  await expect(page.getByText('Runde 2', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Mehr' }).click();
  await page.keyboard.press('Escape');
  await page.clock.runFor(1_000);
  await page.keyboard.press('Space');
  await expect(page.getByText('Runde 3', { exact: true })).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.keyboard.press('p');
  await expect(page.getByText('Pausiert')).toBeVisible();
  await page.clock.runFor(1_000);
  await page.keyboard.press('p');
  // Wer mit Tab hingeht, meint die Taste.
  await page.getByRole('button', { name: 'Runde +1' }).focus();
  await page.keyboard.press('Shift+Tab');
  await expect(page.getByRole('button', { name: 'Pause' })).toBeFocused();
  await page.clock.runFor(1_000);
  await page.keyboard.press('Space');
  await expect(page.getByText('Pausiert')).toBeVisible();
});
