import { expect, type Page, test } from './test';

// „Was passt heute?“ und Vorschläge in Planen (E-217, E-218), Sätze aus docs/spezifikation/heute.md, kalender.md und profil.md.
// Welches Workout wo steht, prüfen die Tests im Kern; hier hängt nichts vom Katalog ab (P-09).
// Heute ist Mi 23. Dezember 2026, Woche 52. Gestern Squats; offen sind Push und Hinge je einmal, dazu eine Einheit Pull.
const module = (exerciseId: string, name: string, value: number, minutes: number, measure = 'reps') => ({
  id: `m-${exerciseId}`,
  role: 'Hauptteil',
  title: '',
  format: { kind: 'amrap', durationSec: minutes * 60 },
  entries: [{ id: `e-${exerciseId}`, exerciseId, name, measure, dose: { mode: 'fixed', value } }],
  transition: { kind: 'direct' },
});
const PUSH = { id: 'w-push', name: 'Push kurz', modules: [module('push-up', 'Push-up', 10, 10)] };
const LONG = { id: 'w-lang', name: 'Push lang', modules: [module('push-up', 'Push-up', 10, 40)] };
const PULL = { id: 'w-pull', name: 'Pull kurz', modules: [module('pull-up', 'Pull-up', 5, 10)] };
const BOTH = { id: 'w-beides', name: 'Push und Pull', modules: [module('push-up', 'Push-up', 10, 8), module('pull-up', 'Pull-up', 5, 8)] };
const SQUAT = {
  id: 'w-squat',
  name: 'Squat und Push',
  modules: [module('air-squat', 'Air Squat', 30, 10), module('push-up', 'Push-up', 5, 5)],
};
const ALL = {
  id: 'w-alles',
  name: 'Von allem etwas',
  modules: [
    module('push-up', 'Push-up', 10, 2),
    module('pull-up', 'Pull-up', 5, 2),
    module('kb-front-rack-lunge', 'KB Front Rack Lunge', 8, 2),
    module('farmer-carry', 'Farmer Carry', 40, 2, 'meters'),
  ],
};
const LEGS = { id: 'w-beine', name: 'Beine', modules: [module('air-squat', 'Air Squat', 20, 15)] };

type Row = readonly [store: 'history' | 'workouts' | 'goals' | 'plans', row: object];
/** Legt Zeilen direkt in die Datenbank und lädt neu, wie nach einem früheren Besuch. */
async function stored(page: Page, rows: readonly Row[]) {
  await page.evaluate(
    (list) =>
      new Promise<void>((res, rej) => {
        const r = indexedDB.open('workout-builder');
        r.onerror = () => rej(r.error);
        r.onsuccess = () => {
          const tx = r.result.transaction(['history', 'workouts', 'goals', 'plans'], 'readwrite');
          for (const [store, row] of list) tx.objectStore(store).put(row);
          tx.oncomplete = () => res();
          tx.onerror = () => rej(tx.error);
        };
      }),
    rows,
  );
  await page.reload();
}
const saved = (w: object): Row => ['workouts', { ...w, status: 'saved', updatedAt: 1, v: 1 }];
const goals = (patterns: object): Row => ['goals', { week: '2026-12-21', units: 3, patterns, v: 1 }];
const done = (id: string, workout: { id: string; modules: readonly unknown[] }, date: string): Row => [
  'history',
  {
    id,
    workoutId: workout.id,
    date,
    endedAt: Date.parse(date),
    grossMs: 900_000,
    results: workout.modules.map((_, moduleIndex) => ({
      moduleIndex,
      startMs: 0,
      endMs: 60_000,
      splitsMs: [],
      rounds: 9,
      capped: false,
      skipped: false,
    })),
    workout,
    review: { stars: 4, rpe: {}, extraReps: {}, sessionRpe: 8 },
    v: 1,
  },
];

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-23T12:00:00+01:00'));
  await page.goto('./#/heute');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await stored(page, [
    done('h1', LEGS, '2026-12-22'),
    done('h2', BOTH, '2026-12-13'),
    // Am Montag verpasst: zählt nicht mehr als geplant und darf wieder vorgeschlagen werden.
    ['plans', { id: 'p1', date: '2026-12-21', workout: BOTH, createdAt: 1, v: 1 }],
    ...[PUSH, LONG, PULL, BOTH, SQUAT, LEGS].map(saved),
    goals({ push: { units: 1 }, pull: { units: 1 } }),
  ]);
});

const showAll = async (page: Page) => {
  await expect(page.getByRole('heading', { name: 'Was passt heute?' })).toBeVisible();
  const more = page.getByRole('button', { name: 'Weitere anzeigen' });
  while (await more.count()) await more.click();
};
const fits = (page: Page) => page.getByRole('list', { name: 'Was passt heute?' }).getByRole('listitem');

test('Heute: drei Vorschläge mit Grund, weitere anzeigen, ins Briefing und zurück an dieselbe Stelle', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Was passt heute?' })).toBeVisible();
  // Ein Vorschlag ist kein Plan (E-282).
  await expect(page.getByText('Mittwoch, 23. Dezember · nichts geplant', { exact: true })).toBeVisible();
  await expect(page.getByText(/^Gestern: Squat\s180\sWdh · Belastung\s120$/)).toBeVisible();
  await expect(fits(page)).toHaveCount(3);
  const names = () => fits(page).locator('b').allTextContents();
  const three = await names();
  for (const row of await fits(page).all()) await expect(row).toContainText(/≈\s\d+\smin · Belastung\s≈\s\d+/);
  // Was fehlt, zählt am meisten: Der erste deckt etwas Offenes ab.
  await expect(fits(page).nth(0)).toContainText(/(Push|Pull|Push, Pull|Pull, Push) offen/);

  await page.getByRole('button', { name: 'Weitere anzeigen' }).click();
  await expect(fits(page)).toHaveCount(6);
  expect((await names()).slice(0, 3)).toEqual(three);
  await fits(page).nth(1).getByRole('button').click();
  await expect(page.getByRole('button', { name: 'Starten', exact: true })).toBeVisible();
  await page.goBack();
  await expect(fits(page)).toHaveCount(6);

  await showAll(page);
  const both = fits(page).filter({ hasText: 'Push und Pull' });
  await expect(both).toContainText('Push, Pull offen');
  await expect(both).toContainText('zuletzt vor 10 Tagen');
  await expect(fits(page).filter({ hasText: 'Squat und Push' })).toContainText('Squat auch gestern');
  await expect(fits(page).filter({ hasText: 'Push lang' })).toContainText('ungewohnt viel Push');
  // „Beine“ gab es diese Woche schon.
  await expect(fits(page).filter({ hasText: 'Beine' })).toHaveCount(0);
  // Gestern Squat: Was ihn wiederholt, steht hinter dem, was dasselbe ohne ihn abdeckt.
  const all = await names();
  expect(all.indexOf('Push kurz')).toBeLessThan(all.indexOf('Squat und Push'));
});

test('Heute und Planen: fehlt nur noch etwas zum Wdh-Ziel, steht es dabei', async ({ page }) => {
  await stored(page, [goals({ squat: { units: 1, reps: 250 } })]);
  await showAll(page);
  await expect(fits(page).filter({ hasText: 'Squat und Push' })).toContainText(/Squat: 70\sWdh fehlen/);
});

test('Heute: die Dauer gilt nur heute, die Karte verschwindet mit dem ersten Plan', async ({ page }) => {
  const chip = page.getByRole('button', { name: 'Dauer', exact: true });
  await chip.click();
  await page.getByRole('dialog').getByRole('radio', { name: 'bis 10 min' }).click();
  await expect(page.getByRole('button', { name: 'bis 10 min' })).toBeVisible();
  await showAll(page);
  await expect(fits(page).filter({ hasText: 'Push kurz' })).toHaveCount(1);
  await expect(fits(page).filter({ hasText: 'Push und Pull' })).toHaveCount(0);
  await page.clock.setFixedTime(new Date('2026-12-24T12:00:00+01:00'));
  await page.reload();
  await expect(chip).toBeVisible();

  await page.getByRole('button', { name: 'Woche planen' }).click();
  await page.getByRole('button', { name: /einplanen · Do 24/ }).click();
  await page.getByRole('button', { name: 'Fertig' }).click();
  await expect(page.getByRole('heading', { name: 'Heute', level: 1 })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Was passt heute?' })).toHaveCount(0);
  await expect(page.getByText('Donnerstag, 24. Dezember', { exact: true })).toBeVisible();
  await expect(page.getByText('nichts geplant')).toHaveCount(0);
});

test('Heute: nach einem Workout erst auf Tipp, bis zum nächsten gemachten; vorher kommt noch Geplantes (E-339)', async ({ page }) => {
  const card = page.getByRole('heading', { name: 'Was passt heute?' });
  const another = page.getByRole('button', { name: 'Noch ein Workout?' });
  await stored(page, [done('h3', SQUAT, '2026-12-23'), ['plans', { id: 'p2', date: '2026-12-23', workout: PULL, createdAt: 1, v: 1 }]]);
  await expect(page.getByRole('button', { name: 'Briefing und Start' })).toBeVisible();
  await expect(card).toHaveCount(0);
  await expect(another).toHaveCount(0);

  await stored(page, [['history', { ...done('h4', PULL, '2026-12-23')[1], planId: 'p2' }]]);
  await expect(another).toBeVisible();
  await expect(card).toHaveCount(0);
  await another.click();
  await expect(card).toBeFocused();
  await expect(another).toHaveCount(0);
  await showAll(page);
  await expect(fits(page).filter({ hasText: 'Push lang' })).toContainText('ungewohnt viel Push');
  await expect(fits(page).filter({ hasText: 'Squat und Push' })).toHaveCount(0);
  await fits(page).first().getByRole('button').click();
  await expect(page.getByRole('button', { name: 'Starten', exact: true })).toBeVisible();
  await page.goBack();
  await expect(card).toBeVisible();
});

test('Ein Muster vom selben Tag steht am Vorschlag, auf Heute und in Planen (E-339)', async ({ page }) => {
  await stored(page, [done('h3', { ...PUSH, id: 'w-frueh' }, '2026-12-23')]);
  await page.getByRole('button', { name: 'Noch ein Workout?' }).click();
  await showAll(page);
  await expect(fits(page).filter({ hasText: 'Push kurz' })).toContainText('Push auch heute');
  await page.getByRole('button', { name: 'Woche planen' }).click();
  await page.getByRole('button', { name: /^Workout hinzufügen · Mi 23/ }).click();
  await expect(page.getByRole('dialog').getByRole('listitem').first()).toBeVisible();
});

test('Planen: „Passt in die Woche“ zeigt alle Muster, offene hervorgehoben, dazu wie oft und was auffällt (E-236)', async ({ page }) => {
  // Nur das eigene deckt alles Offene ab, also steht es vorn, egal was der Katalog bietet (P-09).
  await stored(page, [
    saved(ALL),
    done('h3', ALL, '2026-12-13'),
    goals({ push: { units: 1 }, pull: { units: 1 }, carry: { units: 1 }, lunge: { units: 1 } }),
  ]);
  await page.goto('./#/kalender/2026-12-23/planen');
  await page.getByRole('button', { name: /^Workout hinzufügen · Mi 23/ }).click();
  const first = page.getByRole('dialog').getByRole('listitem').first();
  await expect(first).toContainText('Von allem etwas');
  await expect(first.locator('.fam.open')).toHaveCount(4);
  await expect(first).toContainText('1× · vor 10 Tagen');
  await expect(first).toContainText(/≈\s\d+\smin · Belastung\s≈\s\d+/);
  // In jeder Zeile stehen die offenen vorn, danach die übrigen.
  for (const r of await page.getByRole('dialog').getByRole('listitem').all()) {
    const fams = await r.locator('.fam').allTextContents();
    const open = fams.filter((f) => f.endsWith(' offen'));
    expect(fams.slice(0, open.length)).toEqual(open);
    expect(['Push offen', 'Pull offen', 'Carry offen', 'Lunge offen']).toEqual(expect.arrayContaining(open));
  }
});

test('Planen: so viele Vorschläge, wie zum Ziel fehlen; einplanen oder tauschen', async ({ page }) => {
  await page.goto('./#/kalender/2026-12-23/planen');
  const day = (d: number) => page.locator('li.day').nth(d - 21);
  const proposals = page.getByText('Vorschlag', { exact: true });
  // Ziel 3, gemacht 1: zwei Vorschläge. Nach Di 22. liegt am meisten Pause bei Do 24. und Sa 26.
  await expect(proposals).toHaveCount(2);
  await expect(day(24)).toContainText('offen');
  await expect(page.locator('dl')).not.toContainText('geplant');

  const what = day(26).locator('.what');
  const name = (await what.locator('b').textContent()) ?? '';
  const first = (await day(24).locator('.what b').textContent()) ?? '';
  await day(24)
    .getByRole('button', { name: `${first} einplanen · Do 24. Dez` })
    .click();
  await expect(day(24).getByRole('button', { name: first, exact: true })).toBeVisible();
  await expect(page.locator('dl')).toContainText('+1 geplant');
  // Der andere bleibt, wo er war.
  await expect(proposals).toHaveCount(1);
  await expect(what.locator('b')).toHaveText(name);

  // Antippen zeigt andere, der Vorschlag steht oben und ist als einziger so benannt (E-231), über das + genauso.
  const sheet = page.getByRole('dialog');
  for (const open of [what, day(26).getByRole('button', { name: /^Workout hinzufügen/ })]) {
    await open.click();
    await expect(sheet.locator('.rowbtn')).toHaveCount(5);
    await expect(sheet.locator('.rowbtn').first().locator('.name')).toHaveText(name);
    await expect(sheet.locator('.rowbtn').first()).toContainText('Vorschlag');
    await expect(sheet.getByText('Vorschlag', { exact: true })).toHaveCount(1);
    await page.keyboard.press('Escape');
    await expect(sheet).toHaveCount(0);
  }
  await what.click();
  await sheet.getByRole('radio', { name: 'Alle Workouts' }).click();
  await sheet.getByRole('searchbox', { name: 'Workout suchen' }).fill('Pull kurz');
  await sheet.getByText('Pull kurz', { exact: true }).click();
  await expect(day(26).getByRole('button', { name: 'Pull kurz', exact: true })).toBeVisible();
  await expect(proposals).toHaveCount(0);
});

test('Profil: So wählt die App aus', async ({ page }) => {
  await page.goto('./#/profil');
  await page.getByRole('button', { name: 'Erklärung: So wählt die App aus' }).click();
  const sheet = page.getByRole('dialog', { name: 'So wählt die App aus' });
  await expect(sheet.getByRole('term')).toHaveText([
    'Fehlende Muster',
    'Erholung',
    'Umfang',
    'Keine großen Sprünge',
    'Abwechslung',
    'Deine Vorlieben',
  ]);
  await page.goBack();
  await expect(sheet).toHaveCount(0);
});

test('Profil: wie viele, an welchen Tagen, wie lang höchstens', async ({ page }) => {
  await page.goto('./#/profil');
  await expect(page.getByText('So viele, wie zum Ziel der Einheiten fehlen.')).toBeVisible();
  await page.getByRole('radio', { name: 'Freie Tage' }).click();
  await page.getByRole('button', { name: 'Do', exact: true }).click();
  await page.getByRole('button', { name: 'Fr', exact: true }).click();
  await page.getByRole('button', { name: /^Dauer/ }).click();
  await page.getByRole('dialog').getByRole('radio', { name: 'bis 10 min' }).click();
  await expect(page.getByRole('button', { name: /^Dauer/ })).toContainText('bis 10 min');

  await page.goto('./#/kalender/2026-12-23/planen');
  const proposals = page.locator('li.day').filter({ hasText: 'Vorschlag' });
  await expect(proposals).toHaveCount(3);
  await expect(proposals.filter({ hasText: /2[45]\./ })).toHaveCount(0);
  await expect(proposals.filter({ hasText: 'Push und Pull' })).toHaveCount(0);
  await page.goto('./#/heute');
  await expect(page.getByRole('button', { name: 'bis 10 min' })).toBeVisible();

  await page.goto('./#/profil');
  await page.getByRole('radiogroup', { name: 'In Planen' }).getByRole('radio', { name: 'Aus' }).click();
  await expect(page.getByText('An diesen Tagen')).toHaveCount(0);
  await page.goto('./#/kalender/2026-12-23/planen');
  await expect(page.getByRole('heading', { name: 'Woche 52 planen' })).toBeVisible();
  await expect(proposals).toHaveCount(0);
});

for (const width of [360, 390]) {
  test(`Karte, Vorschläge und Einstellungen passen bei ${width} px (P-12)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 });
    for (const [hash, text] of [
      ['heute', 'Was passt heute?'],
      ['kalender/2026-12-23/planen', 'Vorschlag'],
      ['profil', 'An diesen Tagen'],
    ] as const) {
      await page.goto(`./#/${hash}`);
      await expect(page.getByText(text, { exact: true }).first()).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      const cut = await page
        .locator('.what, .fit, .days .chip[aria-pressed], .proposal .accept')
        .evaluateAll((els) => els.filter((e) => e.scrollWidth > e.clientWidth + 1).length);
      expect(cut).toBe(0);
      // „Einplanen“ steht flach neben „Vorschlag“ und über dem Namen (E-234).
      for (const p of await page.locator('.proposal').all()) {
        await p.evaluate((e) => e.scrollIntoView({ block: 'center' }));
        const accept = await p.locator('.accept').boundingBox();
        const label = await p.getByText('Vorschlag', { exact: true }).boundingBox();
        const title = await p.locator('b').boundingBox();
        if (!accept || !label || !title) throw new Error('Vorschlag unvollständig');
        expect(accept.height).toBeLessThanOrEqual(32);
        expect(accept.y + accept.height).toBeLessThanOrEqual(title.y + 1);
        expect(accept.x).toBeGreaterThan(label.x);
        // Die Tippfläche wächst nach oben, der Name darunter gehört zum Vorschlag (B-180).
        const x = accept.x + accept.width / 2;
        const hits = await p.evaluate((_, points) => points.map(([px, py]) => !!document.elementFromPoint(px, py)?.closest('.accept')), [
          [x, accept.y - 14],
          [x, title.y + 1],
        ] as const);
        expect(hits).toEqual([true, false]);
      }
    }
  });
}
