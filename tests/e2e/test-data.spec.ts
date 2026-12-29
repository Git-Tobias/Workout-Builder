import { expect, type Page, test } from './test';

// Testdaten (E-241), Sätze aus docs/spezifikation/profil.md. Heute ist Fr 25. Dezember 2026, Woche 52.
test.beforeEach(async ({ page }) => page.clock.setFixedTime(new Date('2026-12-25T10:00:00')));

async function load(page: Page) {
  await page.goto('./#/profil');
  await page.getByRole('button', { name: 'Testdaten laden' }).click();
  await expect(page.getByText('Geladen am 25. Dez.')).toBeVisible();
}

test('Laden füllt alle Tabs, Entfernen fragt nach und nimmt alles wieder weg', async ({ page }) => {
  await load(page);
  await page.goto('./#/heute');
  await expect(page.getByRole('main')).toContainText('Kettlebell-Karussell');
  await page.goto('./#/bibliothek/workouts');
  await expect(page.getByText('Montagsmotor')).toBeVisible();
  await page.goto('./#/kalender/2026-12-25');
  await expect(page.getByText('Base 2 · W4 · Peak')).toBeVisible();
  await page.goto('./#/kalender/2026-12-25/verlauf');
  await expect(page.getByText('Drei Gänge').first()).toBeVisible();
  await page.goto('./#/profil/orte');
  await expect(page.getByText('CrossFit Box')).toBeVisible();

  await page.goto('./#/profil');
  await page.getByRole('button', { name: 'Testdaten entfernen' }).click();
  const sheet = page.getByRole('dialog', { name: 'Testdaten entfernen?' });
  await sheet.getByRole('button', { name: 'Abbrechen' }).click();
  await expect(page.getByText('Geladen am 25. Dez.')).toBeVisible();
  await page.getByRole('button', { name: 'Testdaten entfernen' }).click();
  await sheet.getByRole('button', { name: 'Entfernen' }).click();
  await expect(page.getByRole('button', { name: 'Testdaten laden' })).toBeVisible();
  await page.goto('./#/bibliothek/workouts');
  await expect(page.getByText('Fran', { exact: true })).toBeVisible();
  await expect(page.getByText('Montagsmotor')).toHaveCount(0);
  await page.goto('./#/kalender/2026-12-25/verlauf');
  await expect(page.getByText('Drei Gänge')).toHaveCount(0);
});

test('Lassen sie sich nicht speichern, steht der Grund in der Karte und nichts ist da (P-19)', async ({ page }) => {
  await page.goto('./#/profil');
  await expect(page.getByRole('button', { name: 'Testdaten laden' })).toBeEnabled();
  await page.evaluate(() => {
    IDBObjectStore.prototype.put = () => {
      throw new DOMException('voll', 'QuotaExceededError');
    };
  });
  await page.getByRole('button', { name: 'Testdaten laden' }).click();
  await expect(page.getByRole('alert')).toContainText('Laden ging nicht:');
  await page.reload();
  await expect(page.getByRole('button', { name: 'Testdaten laden' })).toBeVisible();
  await page.goto('./#/profil/orte');
  await expect(page.getByText('CrossFit Box')).toHaveCount(0);
});

test('Verpasstes heißt überall verpasst und zählt nie als geplant (B-184); der Monat hat „Zu heute“ (E-242)', async ({ page }) => {
  await load(page);
  await page.goto('./#/heute');
  await expect(page.getByText('3 gemacht · 3 geplant · 1 verpasst')).toBeVisible();
  await page.goto('./#/kalender/2026-12-25');
  const missed = page.getByRole('button', { name: /^(Mi 23 )?Annie/ });
  await expect(missed).toContainText('verpasst · Jump · Core');
  await expect(missed).not.toContainText('geplant');
  await expect(page.getByRole('button', { name: /Kurz und giftig/ })).not.toContainText('verpasst');
  await expect(page.getByText('+3 geplant')).toBeVisible();
  await page.goto('./#/kalender/2026-12-25/monat');
  await expect(page.getByText('2026 · 15 gemacht · 4 geplant')).toBeVisible();
  await expect(page.getByRole('button', { name: /^KW 52 Base 2 · W4 · Peak 3\/5 Einheiten · .* · 3 geplant$/ })).toBeVisible();
  const back = page.getByRole('button', { name: 'Zu heute' });
  await expect(back).toHaveCount(0);
  await page.getByRole('button', { name: 'Voriger Monat' }).click();
  await expect(page.getByRole('heading', { name: 'November' })).toBeVisible();
  await back.click();
  await expect(page.getByRole('heading', { name: 'Dezember' })).toBeVisible();
  await expect(back).toHaveCount(0);
});

test('Verpasstes sieht nirgends wie Geplantes aus, an vergangenen Tagen plant man nichts (B-311, B-312)', async ({ page }) => {
  await load(page);
  // Mo, Di, Do gemacht, Mi verpasst, heute eins und am Sonntag zwei geplant: ein Zeichen je Workout.
  const marks = [1, 1, 0, 1, 1, 0, 2];
  await page.goto('./#/kalender/2026-12-25');
  const days = page.getByRole('group', { name: 'Tage der Woche' }).getByRole('button');
  for (const [i, n] of marks.entries()) await expect(days.nth(i).locator('i')).toHaveCount(n);
  await expect(days.nth(6)).toHaveAccessibleName('So 27. Dez · geplant · geplant');
  await page.goto('./#/kalender/2026-12-25/monat');
  const cells = page.getByRole('button', { name: /^KW 52 / }).locator('.cell');
  for (const [i, n] of marks.entries()) await expect(cells.nth(i).locator('i')).toHaveCount(n);

  await page.goto('./#/kalender/2026-12-25/planen');
  await page.getByRole('button', { name: 'Annie · verpasst' }).click();
  await expect(page.getByRole('dialog').getByRole('listitem').filter({ hasText: 'Annie' })).toContainText('Annie · verpasst');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: /^Workout hinzufügen · Fr 25/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Workout hinzufügen · (Mo|Di|Mi|Do)/ })).toHaveCount(0);
  // Eine Woche, die vorbei ist, lässt sich nicht mehr planen.
  await page.goto('./#/kalender/2026-12-16');
  await expect(page.getByRole('heading', { name: 'Woche 51' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Planen', exact: true })).toHaveCount(0);
});

test('Vorbei heißt „gemacht“, nicht „geplant“ oder „zuletzt gestern“; der Schnitt nennt seine Wochen (B-313, B-314)', async ({ page }) => {
  await load(page);
  await page.goto('./#/kalender/2026-11-10');
  await expect(page.getByRole('heading', { name: 'Woche 46' })).toBeVisible();
  await expect(page.getByText(/geplant/)).toHaveCount(0);
  await expect(page.getByText(/^Nichts gemacht\.$/)).not.toHaveCount(0);
  await page.goto('./#/kalender/2026-09-10/fortschritt');
  await expect(page.getByRole('button', { name: /^Squat/ })).toHaveAccessibleName('Squat nichts gemacht 0 Einheiten');
  await page.goto('./#/kalender/2027-01-06');
  await expect(page.getByText(/^Schnitt (der|aus \d der) 4 Wochen davor: /)).toBeVisible();
});

test('Briefing und Editor: Seite je Runde, feste Zeiten ohne „≈“, Umbruch nur am Punkt (B-187, B-188, B-190)', async ({ page }) => {
  await load(page);
  await page.goto('./#/start/test-w-seiten');
  const press = page.getByRole('main').locator('.wb', { hasText: 'Clean & Press' });
  await expect(press).toContainText('Seite je Runde');
  await expect(press).not.toContainText('je Seite');
  await page.goto('./#/bibliothek/workout/test-w-seiten');
  await expect(page.getByRole('main')).toContainText('8 Wdh · je Seite · 20 kg');
  await expect(page.getByRole('main')).toContainText('5 Wdh · Seite je Runde · 20 kg');
  await page.goto('./#/start/test-w-uhr');
  await expect(page.getByText('Timer 19 min', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Erklärung: So schätzt die App' })).toHaveCount(0);

  await page.setViewportSize({ width: 360, height: 740 });
  for (const [path, part] of [
    ['start/test-w-karussell', '2 × 20 kg'],
    ['bibliothek/workout/test-w-gaenge', '3 Runden'],
    ['bibliothek/workout/test-w-karussell', '2 × Kettlebell'],
    ['kalender/2026-12-25/nachtragen', '2 × 20 kg'],
  ] as const) {
    await page.goto(`./#/${path}`);
    const one = page.getByRole('main').getByText(part, { exact: true }).first();
    // Eine Zeile hoch, egal wo die Angabe steht.
    const lines = await one.evaluate((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size;
    });
    expect(lines, part).toBe(1);
  }
});

test('Einseitige Übungen stehen im Ergebnis mit der Menge je Seite (E-031, B-223)', async ({ page }) => {
  await load(page);
  await page.goto('./#/kalender/2026-12-25/verlauf');
  // AMRAP mit 3 Runden + 16: 8 je Seite nacheinander, 5 mit der Seite je Runde, 12 abwechselnd, 20 m je Seite.
  await page
    .getByRole('button', { name: /Links, rechts, links/ })
    .filter({ hasText: '3 Runden + 16' })
    .click();
  const main = page.getByRole('main');
  for (const line of [
    '32 Single Arm KB Swing · L',
    '32 Single Arm KB Swing · R',
    '8 Single Arm KB Clean & Press · je Seite',
    '36 KB Front Rack Lunge · je Seite',
    '60 m Suitcase Carry · L',
    '60 m Suitcase Carry · R',
  ])
    await expect(main).toContainText(line);
});
