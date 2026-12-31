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
  readonly date?: string;
  readonly rpe?: number;
  readonly minutes?: number;
}
/** Je Eintrag ein Workout am Tag der Testdaten: eine Übung mit allgemeinem Gewicht. */
const workout = ({ id, reps, rounds = 1, amrap = false, date = DAY, rpe, minutes = 10 }: Item, i: number) => ({
  id: `h${i}`,
  workoutId: `w${i}`,
  date,
  endedAt: i,
  grossMs: minutes * 60_000,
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
  ...(rpe ? { review: { stars: 4, scale: 'rx', rpe: {}, extraReps: {}, sessionRpe: rpe } } : {}),
  v: 1,
});
/** Der Fortschritt beginnt mit Minuten und Einheiten (E-328), hier geht es um die Sätze. */
async function showSets(page: Page) {
  await page
    .getByRole('radiogroup', { name: 'Diagramm' })
    .getByRole('radio', { name: /(Satz|Sätze)$/ })
    .click();
  await page.getByRole('radiogroup', { name: 'Ansicht' }).getByRole('radio', { name: 'Bereiche' }).click();
}
async function open(page: Page, ...items: Item[]) {
  await page.clock.install({ time: new Date(`${DAY}T10:00:00`) });
  await page.goto('./#/heute');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await putRows(page, 'history', items.map(workout));
  await page.goto(PROGRESS);
  await page.reload();
  await showSets(page);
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

const row = (page: Page, family: string) => page.getByRole('button', { name: new RegExp(`^${family} `) });
const weeks = (page: Page, group = 'Woche wählen') => page.getByRole('radiogroup', { name: group, exact: true }).getByRole('radio');
const line = (page: Page) => page.locator('.line').first();
const says = async (page: Page, at = line(page)) => flat(await at.innerText());

test('alle zusammen, je Muster und aufgeklappt; ohne Gewicht steht es da (E-324)', async ({ page }) => {
  await open(page, ...MIX, { id: 'pull-up', reps: 5 });
  // Die Last „20 kg“ am Pull-up ist kein Zusatz: Er zählt nicht. Wall Balls zählen bei Squat und Push, oben einmal.
  await expect(page.getByRole('radio', { name: '10 Sätze', exact: true })).toBeChecked();
  expect(await says(page)).toBe('Woche 49 bis 52 10 Sätze 5 Heavy 3 Moderate 0 Light 2 Volume');
  await expect(row(page, 'Squat')).toHaveAccessibleName('Squat 7 Sätze, Heavy 5, Volume 2 2 Einheiten · 75 Wdh');
  await expect(row(page, 'Push')).toHaveAccessibleName('Push 2 Sätze, Volume 2 1 Einheit · 50 Wdh');
  await expect(row(page, 'Pull')).toHaveAccessibleName('Pull ohne Gewicht 1 Einheit · 5 Wdh');
  await expect(row(page, 'Lunge')).toHaveAccessibleName('Lunge noch nie 0 Einheiten');
  // Ein Bereich ohne Satz fehlt im Balken; die Längen aller Zeilen haben denselben Maßstab.
  const bar = (family: string) => row(page, family).locator('[style*="--range-"]');
  await expect(bar('Squat')).toHaveCount(2);
  await expect(bar('Push')).toHaveCount(1);
  await expect(bar('Pull')).toHaveCount(0);
  const width = async (family: string) => (await row(page, family).locator('.bar').boundingBox())?.width ?? 0;
  expect((await width('Push')) / (await width('Squat'))).toBeCloseTo(2 / 7, 1);

  await row(page, 'Squat').click();
  await expect(page.getByRole('radiogroup', { name: 'Squat je Woche' }).getByRole('radio')).toHaveText(['Sätze', 'Wdh']);
  expect(await says(page, page.locator('.pattern .line'))).toBe('Woche 49 bis 52 7 Sätze 5 Heavy 0 Moderate 0 Light 2 Volume');
  await row(page, 'Pull').click();
  await expect(page.getByRole('heading', { name: 'Wdh je Woche' })).toBeVisible();
  await expect(page.locator('.pattern .line')).toHaveCount(0);
});

test('eine Woche antippen zeigt ihre Sätze je Bereich, oben und im Muster getrennt (E-324)', async ({ page }) => {
  // Woche 50 schwer, Woche 51 ohne Gewicht, Woche 52 gemischt; Woche 46 liegt vor dem Zeitraum.
  await open(
    page,
    { id: 'front-squat', reps: 10, rounds: 1, date: '2026-11-10' },
    { id: 'deadlift', reps: 3, rounds: 4, date: '2026-12-09' },
    { id: 'push-up', reps: 20, date: '2026-12-16' },
    ...MIX,
  );
  await expect(weeks(page)).toHaveCount(8);
  await expect(weeks(page).nth(1)).toHaveAccessibleName('Woche 46: 1 Satz · 1 Einheit');
  await expect(weeks(page).nth(6)).toHaveAccessibleName('Woche 51: 0 Sätze · 1 Einheit');
  await expect(page.getByText('trainiert, ohne Gewicht')).toBeVisible();
  // Vor dem Zeitraum: gezählt wird dort nicht, zeigen lässt es sich.
  expect(await says(page)).toBe('Woche 49 bis 52 14 Sätze 9 Heavy 3 Moderate 0 Light 2 Volume');
  await weeks(page).nth(5).click();
  expect(await says(page)).toBe('Woche 50 4 Sätze · 1 Einheit 4 Heavy 0 Moderate 0 Light 0 Volume');
  await weeks(page).nth(1).click();
  expect(await says(page)).toBe('Woche 46 1 Satz · 1 Einheit 0 Heavy 1 Moderate 0 Light 0 Volume');
  await expect(page.getByRole('radio', { name: '14 Sätze', exact: true })).toBeChecked();

  await row(page, 'Hinge').click();
  const inner = page.locator('.pattern .line');
  expect(await says(page, inner)).toBe('Woche 49 bis 52 7 Sätze 4 Heavy 3 Moderate 0 Light 0 Volume');
  await weeks(page, 'Hinge: Woche wählen').nth(7).click();
  expect(await says(page, inner)).toBe('Woche 52 3 Sätze · 1 Einheit 0 Heavy 3 Moderate 0 Light 0 Volume');
  expect(await says(page)).toMatch(/^Woche 46 /);
  // Ein anderes Muster beginnt wieder mit dem Zeitraum.
  await row(page, 'Squat').click();
  expect(await says(page, inner)).toBe('Woche 49 bis 52 7 Sätze 5 Heavy 0 Moderate 0 Light 2 Volume');
});

test('ohne Sätze: „ohne Gewicht“ je Muster, über der Figur vier Nullen', async ({ page }) => {
  await open(page, { id: 'push-up', reps: 20 });
  await expect(page.getByText('Keine Sätze mit Gewicht in diesen 8 Wochen.')).toBeVisible();
  expect(await says(page)).toBe('Woche 49 bis 52 0 Sätze 0 Heavy 0 Moderate 0 Light 0 Volume');
  await expect(row(page, 'Push')).toHaveAccessibleName('Push ohne Gewicht 1 Einheit · 20 Wdh');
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

test('fehlen Runden und Wdh, steht es einmal da: unter den Sätzen, sonst bei den Mustern', async ({ page }) => {
  await open(page, { id: 'deadlift', reps: 5, amrap: true }, { id: 'front-squat', reps: 5 });
  const note = page.getByText('1 Workout ohne eingetragene Runden oder Wdh fehlt darin.');
  await expect(note).toHaveCount(1);
  await expect(page.locator('.line').first()).toContainText('fehlt darin');
  await expect(row(page, 'Hinge')).toHaveAccessibleName('Hinge Sätze unbekannt 1 Einheit · ohne Menge');
  await showFigure(page);
  await expect(note).toHaveCount(1);
  await page.getByRole('radio', { name: '2 Einheiten', exact: true }).click();
  await expect(note).toHaveCount(1);
  await expect(page.locator('.sets')).toContainText('fehlt darin');
  await page.getByRole('radiogroup', { name: 'Ansicht' }).getByRole('radio', { name: 'Bereiche' }).click();
  await expect(note).toHaveCount(1);
});

test('nur Workouts ohne eingetragene Runden: „Sätze unbekannt“, nicht „ohne Gewicht“', async ({ page }) => {
  await open(page, { id: 'deadlift', reps: 5, amrap: true }, { id: 'front-squat', reps: 5, date: '2026-12-09' });
  await expect(page.getByText('trainiert, Sätze unbekannt')).toBeVisible();
  await weeks(page).last().click();
  await expect(line(page)).toContainText('0 Sätze · 1 Einheit');
  await expect(line(page)).toContainText('1 Workout ohne eingetragene Runden oder Wdh fehlt darin.');
});

test('das Fragezeichen nennt die Grenzen der vier Bereiche und was zählt', async ({ page }) => {
  await open(page, ...MIX);
  // In beiden Karten dieselbe Erklärung.
  await expect(page.getByRole('button', { name: 'Erklärung: Sätze mit Gewicht' })).toHaveCount(2);
  await page.getByRole('button', { name: 'Erklärung: Sätze mit Gewicht' }).first().click();
  const sheet = page.getByRole('dialog', { name: 'Sätze mit Gewicht' });
  await expect(sheet.getByRole('listitem')).toHaveText([
    /Heavy\s*1–6 Wdh/,
    /Moderate\s*7–12 Wdh/,
    /Light\s*13–19 Wdh/,
    /Volume\s*20\+ Wdh/,
  ]);
  await expect(sheet).toContainText('Was zählt');
  await expect(sheet).toContainText('in der Gesamtzahl nur einmal');
});

for (const colorScheme of ['light', 'dark'] as const)
  for (const width of [360, 1280])
    test(`alles ist lesbar und nie zu breit, auch große Zahlen (${colorScheme}, ${width} px)`, async ({ page }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
      await page.setViewportSize({ width, height: 740 });
      // 125 × Heavy, 110 × Moderate, je Woche ein langes Training: 12 Wochen mit Belastungen bis fünfstellig.
      const past = Array.from({ length: 11 }, (_, i): Item => {
        const d = new Date(`${DAY}T00:00:00Z`);
        d.setUTCDate(d.getUTCDate() - 7 * (i + 1));
        return {
          id: i % 3 ? 'deadlift' : 'farmer-carry',
          reps: 4 + i,
          rounds: 80 + i,
          minutes: 150 + 130 * i,
          date: d.toISOString().slice(0, 10),
          rpe: 5 + (i % 5),
        };
      });
      await open(page, ...MIX, { id: 'front-squat', reps: 5, rounds: 120, rpe: 10 }, { id: 'deadlift', reps: 10, rounds: 107 }, ...past);
      await putRows(page, 'goals', [
        { week: '2026-12-21', units: 12, minutes: 1440, patterns: { squat: { units: 12, reps: 5000 } }, v: 1 },
      ]);
      await page.reload();
      await showSets(page);
      const check = async (what: string) => {
        await page.evaluate(axe.source);
        const found = await page.evaluate(async () => {
          const { run } = (window as unknown as { axe: typeof axe }).axe;
          const { violations } = await run(document, { resultTypes: ['violations'], rules: { region: { enabled: false } } });
          return violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(' ')} ${n.any[0]?.message ?? ''}`));
        });
        expect(found, what).toEqual([]);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), what).toBeLessThanOrEqual(0);
        // Nichts ragt aus seiner Karte, keine Taste läuft in die nächste.
        const cut = await page.locator('main .card li, main .card button *, main .card p').evaluateAll((els) =>
          els
            .filter((e) => !e.children.length && e.textContent?.trim() && !e.closest('.sr, svg, [role="dialog"]'))
            .filter((e) => {
              const text = document.createRange();
              text.selectNodeContents(e);
              const card = e.closest('.card')?.getBoundingClientRect();
              const { left, right } = text.getBoundingClientRect();
              return right > (card?.right ?? 0) - 15 || left < (card?.left ?? 0) + 15;
            })
            .map((e) => e.textContent),
        );
        expect(cut, what).toEqual([]);
        const [totals, chart] = await page.evaluate(() => {
          const box = (e: Element | undefined) => {
            const text = document.createRange();
            if (e) text.selectNodeContents(e);
            return e && text.getBoundingClientRect();
          };
          const over = (all: Element[]) =>
            all.some((e, i) => {
              const [mine, next] = [box(e), box(all[i + 1])];
              return mine && next && Math.abs(next.top - mine.top) < mine.height && next.left < mine.right - 0.5;
            });
          const values = [...document.querySelectorAll('.weeks .value')].filter((e) => e.textContent);
          return [over([...document.querySelectorAll('.totals strong')]), over(values)];
        });
        expect([totals, chart], what).toEqual([false, false]);
      };
      await check('Zeitraum');
      await page.getByRole('button', { name: 'Erklärung: Sätze mit Gewicht' }).first().click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await check('Erklärung');
      await page.keyboard.press('Escape');
      await row(page, 'Hinge').click();
      await weeks(page).last().click();
      await weeks(page, 'Hinge: Woche wählen').nth(6).click();
      await check('Woche gewählt');
      await page
        .getByRole('radiogroup', { name: 'Diagramm' })
        .getByRole('radio', { name: /Belastung/ })
        .click();
      await page.getByRole('radiogroup', { name: 'Hinge je Woche' }).getByRole('radio', { name: 'Belastung' }).click();
      await check('Belastung');
      await page.getByRole('button', { name: /^Zeitraum: / }).click();
      await page.getByRole('radio', { name: '12 Wochen', exact: true }).click();
      await expect(page.getByRole('dialog')).toBeHidden();
      await check('Belastung über 12 Wochen');
      await page.getByRole('radiogroup', { name: 'Ansicht' }).getByRole('radio', { name: 'Einheiten' }).click();
      await page.getByRole('button', { name: /^Zeitraum: / }).click();
      await page.getByRole('radio', { name: '1 Woche', exact: true }).click();
      await expect(page.getByRole('dialog')).toBeHidden();
      await page
        .getByRole('radiogroup', { name: 'Diagramm' })
        .getByRole('radio', { name: /Minuten/ })
        .click();
      await check('Einheiten mit Ziel');
      await showFigure(page);
      await pick(page, 'Heavy').click();
      await pickRegion(page, /^Gesäß/);
      await check('Figur');
    });
