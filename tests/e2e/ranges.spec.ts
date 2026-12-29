import axe from 'axe-core';
import { DAY } from './places';
import { expect, type Page, putRows, test } from './test';

// Sätze mit Gewicht je Bereich (E-321), Sätze aus docs/spezifikation/kalender.md „Sätze mit Gewicht“ und „Figur“.
const PROGRESS = `./#/kalender/${DAY}/fortschritt`;

interface Item {
  readonly id: string;
  readonly reps: number;
  readonly rounds?: number;
  readonly amrap?: boolean;
}
/** Je Eintrag ein Workout am Tag der Testdaten: eine Übung mit allgemeinem Gewicht. */
const workout = ({ id, reps, rounds = 1, amrap = false }: Item, i: number) => ({
  id: `h${i}`,
  workoutId: `w${i}`,
  date: DAY,
  endedAt: i,
  grossMs: 600_000,
  results: [{ moduleIndex: 0, startMs: 0, endMs: 600_000, splitsMs: [600_000], rounds: 0, capped: false, skipped: false }],
  workout: {
    id: `w${i}`,
    name: `Workout ${i}`,
    modules: [
      {
        id: 'm',
        role: 'Hauptteil',
        title: '',
        format: amrap ? { kind: 'amrap', durationSec: 600 } : { kind: 'forTime', rounds },
        entries: [{ id: 'e', exerciseId: id, name: id, measure: 'reps', dose: { mode: 'fixed', value: reps }, load: { kg: 20 } }],
        transition: { kind: 'direct' },
      },
    ],
  },
  v: 1,
});
async function open(page: Page, ...items: Item[]) {
  await page.clock.install({ time: new Date(`${DAY}T10:00:00`) });
  await page.goto('./#/heute');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await putRows(page, 'history', items.map(workout));
  await page.goto(PROGRESS);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Bewegungsmuster' })).toBeVisible();
}
/** Squat 5 × Heavy und 2 × Volume (auch Push), Hinge 3 × Moderate. */
const MIX: Item[] = [
  { id: 'front-squat', reps: 5, rounds: 5 },
  { id: 'wall-ball', reps: 25, rounds: 2 },
  { id: 'kb-swing', reps: 10, rounds: 3 },
];
const showFigure = async (page: Page) => {
  await page.getByRole('radiogroup', { name: 'Ansicht' }).getByRole('radio', { name: 'Figur' }).click();
  await expect(page.locator('.figure svg')).toHaveCount(2);
};
const pick = (page: Page, range: string) =>
  page.getByRole('group', { name: 'Bereich in der Figur zeigen' }).getByRole('button', { name: range });
const region = (page: Page, name: string | RegExp) => page.getByRole('radiogroup', { name: 'Körperregion' }).getByRole('radio', { name });
/** Wie mit Tastatur oder Vorleser. */
const pickRegion = async (page: Page, name: RegExp) => {
  await region(page, name).focus();
  await page.keyboard.press('Space');
};
const flat = (s: string) => s.replace(/\s+/g, ' ').trim();

test('Liste: ein Balken über allen Mustern, je Muster einer im aufgeklappten; ohne Satz keiner', async ({ page }) => {
  await open(page, ...MIX, { id: 'pull-up', reps: 5 });
  const all = page.locator('.sets').first();
  // Die Last „20 kg“ am Pull-up ist kein Zusatz: Er zählt nicht.
  expect(flat(await all.innerText())).toMatch(/^Sätze mit Gewicht 10 Heavy 5 Moderate 3 Light 0 Volume 2$/);
  for (const [name, text] of [
    ['Squat', /^Sätze mit Gewicht 7 Heavy 5 Moderate 0 Light 0 Volume 2$/],
    ['Push', /^Sätze mit Gewicht 2 Heavy 0 Moderate 0 Light 0 Volume 2$/],
  ] as const) {
    const row = page.getByRole('button', { name: new RegExp(`^${name}`) });
    await row.click();
    expect(flat(await page.locator('.pattern .sets').innerText())).toMatch(text);
    await row.click();
  }
  await page.getByRole('button', { name: /^Pull/ }).click();
  await expect(page.getByRole('heading', { name: 'Wdh je Woche' })).toBeVisible();
  await expect(page.locator('.pattern .sets')).toHaveCount(0);
});

test('ohne Sätze: in der Liste nichts, über der Figur vier Nullen', async ({ page }) => {
  await open(page, { id: 'push-up', reps: 20 });
  await expect(page.getByText('Sätze mit Gewicht')).toHaveCount(0);
  await showFigure(page);
  await expect(page.getByRole('heading', { name: 'Sätze mit Gewicht' })).toBeVisible();
  await expect(page.getByRole('group', { name: 'Bereich in der Figur zeigen' }).getByRole('button')).toHaveText([
    /0\s*Heavy/,
    /0\s*Moderate/,
    /0\s*Light/,
    /0\s*Volume/,
  ]);
  await pickRegion(page, /^Brust/);
  await expect(page.getByText('Keine Sätze mit Gewicht.')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Push/ })).toContainText('20 Wdh');
});

test('Figur: ein Bereich zeigt seine Sätze, Region und Muster nennen sie, ein zweiter Tipp führt zurück', async ({ page }) => {
  await open(page, ...MIX);
  await showFigure(page);
  await expect(page.getByText('Arbeitszeit je Woche, ohne Pausen')).toBeVisible();
  await pickRegion(page, /^Gesäß/);
  const chosen = page.locator('section', { has: page.getByRole('heading', { name: 'Gesäß' }) }).last();
  await expect(chosen).toContainText(/≈ \d+ min Arbeit/);
  await expect(chosen.getByRole('list')).toContainText(/Heavy 5\s*Moderate 3\s*Light 0\s*Volume 2/);

  await pick(page, 'Heavy').click();
  await expect(pick(page, 'Heavy')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('Heavy: Sätze je Woche')).toBeVisible();
  // 5 in einer Woche sind mittel; das Muster ohne Heavy sagt es.
  await expect(region(page, 'Gesäß: mittel')).toHaveCount(1);
  await expect(region(page, /^Brust.*: nichts$/)).toHaveCount(1);
  await expect(chosen).toContainText(/mittel\s*5 Sätze Heavy · 5 je Woche/);
  await expect(chosen.getByRole('button')).toHaveText([/Squat\s*5 Sätze Heavy/, /Lunge\s*kein Satz Heavy/, /Hinge\s*kein Satz Heavy/]);

  // Der nächste Bereich löst den ersten ab.
  await pick(page, 'Light').click();
  await expect(pick(page, 'Heavy')).toHaveAttribute('aria-pressed', 'false');
  await expect(chosen).toContainText(/nichts\s*kein Satz Light/);
  await pick(page, 'Light').click();
  await expect(page.getByText('Arbeitszeit je Woche, ohne Pausen')).toBeVisible();
});

test('der Bereich bleibt beim Wechsel der Ansicht und der Seite', async ({ page }) => {
  await open(page, ...MIX);
  await showFigure(page);
  await pick(page, 'Moderate').click();
  await page.getByRole('radio', { name: 'Woche', exact: true }).click();
  await page.goBack();
  await expect(pick(page, 'Moderate')).toHaveAttribute('aria-pressed', 'true');
});

test('fehlen Runden und Wdh, steht es unter dem Balken, auch ohne einen Satz', async ({ page }) => {
  await open(page, { id: 'deadlift', reps: 5, amrap: true });
  await expect(page.getByText('1 Workout ohne eingetragene Runden oder Wdh fehlt darin.')).toBeVisible();
  await showFigure(page);
  await expect(page.getByText('1 Workout ohne eingetragene Runden oder Wdh fehlt darin.')).toBeVisible();
});

test('das Fragezeichen nennt die Grenzen der vier Bereiche und was zählt', async ({ page }) => {
  await open(page, ...MIX);
  await page.getByRole('button', { name: 'Erklärung: Sätze mit Gewicht' }).click();
  const sheet = page.getByRole('dialog', { name: 'Sätze mit Gewicht' });
  await expect(sheet.getByRole('listitem')).toHaveText([
    /Heavy\s*1–6 Wdh/,
    /Moderate\s*7–12 Wdh/,
    /Light\s*13–19 Wdh/,
    /Volume\s*20\+ Wdh/,
  ]);
  await expect(sheet).toContainText('Was zählt');
});

for (const colorScheme of ['light', 'dark'] as const)
  for (const width of [360, 1280])
    test(`Balken und Tasten sind lesbar und nie zu breit (${colorScheme}, ${width} px)`, async ({ page }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
      await page.setViewportSize({ width, height: 740 });
      // Große Zahlen: 125 × Heavy, 110 × Moderate.
      await open(page, ...MIX, { id: 'front-squat', reps: 5, rounds: 120 }, { id: 'deadlift', reps: 10, rounds: 107 });
      const check = async () => {
        await page.evaluate(axe.source);
        const found = await page.evaluate(async () => {
          const { run } = (window as unknown as { axe: typeof axe }).axe;
          const { violations } = await run(document, { resultTypes: ['violations'], rules: { region: { enabled: false } } });
          return violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(' ')} ${n.any[0]?.message ?? ''}`));
        });
        expect(found).toEqual([]);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
        const cut = await page
          .locator('.sets li, .sets button span, .sets button strong, .more li')
          .evaluateAll((els) =>
            els
              .filter((e) => e.getBoundingClientRect().right > (e.closest('.card')?.getBoundingClientRect().right ?? 0) - 15)
              .map((e) => e.textContent),
          );
        expect(cut).toEqual([]);
      };
      await page.getByRole('button', { name: /^Squat/ }).click();
      await check();
      await showFigure(page);
      await pick(page, 'Heavy').click();
      await pickRegion(page, /^Gesäß/);
      await check();
    });
