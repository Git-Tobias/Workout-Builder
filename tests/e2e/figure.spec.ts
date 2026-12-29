import { readFileSync } from 'node:fs';
import axe from 'axe-core';
import { DAY, loadTestData } from './places';
import { expect, type Page, putRows, test } from './test';

// Figur im Fortschritt (E-291), Sätze aus docs/spezifikation/kalender.md „Figur (E-291)“.
const PROGRESS = `./#/kalender/${DAY}/fortschritt`;
const region = (page: Page, name: string | RegExp) => page.getByRole('radiogroup', { name: 'Körperregion' }).getByRole('radio', { name });

/** Tippt mitten in eine Region: Die Mitte ihres Umrisses liegt oft zwischen links und rechts. */
async function tap(page: Page, key: string) {
  const path = page.locator(`.figure path[data-region="${key}"]`).last();
  await path.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  const spot = await path.evaluate((el) => {
    const { left, top, width, height } = el.getBoundingClientRect();
    for (let y = top + height / 2; y < top + height; y += 3)
      for (let x = left; x < left + width; x += 3) if (document.elementFromPoint(x + 2, y) === el) return { x: x + 2, y };
    return undefined;
  });
  if (!spot) throw new Error(`${key} ist nirgends zu treffen`);
  await page.mouse.click(spot.x, spot.y);
}
const view = (page: Page, name: 'Bereiche' | 'Figur') =>
  page.getByRole('radiogroup', { name: 'Ansicht' }).getByRole('radio', { name, exact: true });

async function openFigure(page: Page) {
  await page.goto(PROGRESS);
  await view(page, 'Figur').click();
  await expect(page.locator('.figure svg')).toHaveCount(2);
}

/** Ein Lauf über 2 km am Tag der Testdaten, sonst nichts. */
async function oneRun(page: Page) {
  await page.clock.install({ time: new Date(`${DAY}T10:00:00`) });
  await page.goto('./#/heute');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await putRows(page, 'history', [
    {
      id: 'h',
      workoutId: 'w',
      date: DAY,
      endedAt: 1,
      grossMs: 600_000,
      results: [{ moduleIndex: 0, startMs: 0, endMs: 600_000, splitsMs: [600_000], rounds: 0, capped: false, skipped: false }],
      workout: {
        id: 'w',
        name: 'Lauf',
        modules: [
          {
            id: 'm',
            role: 'Hauptteil',
            title: '',
            format: { kind: 'forTime', rounds: 1 },
            entries: [{ id: 'e', exerciseId: 'run', name: 'Run', measure: 'meters', dose: { mode: 'fixed', value: 2000 } }],
            transition: { kind: 'direct' },
          },
        ],
      },
      v: 1,
    },
  ]);
  await page.reload();
}

test('Laufen färbt nur die Waden; Antippen zeigt Stufe, Zeit und Muster, ein zweiter Tipp schließt', async ({ page }) => {
  await oneRun(page);
  await openFigure(page);
  await expect(region(page, 'Waden: viel')).toHaveCount(1);
  await expect(region(page, /: nichts$/)).toHaveCount(7);

  await tap(page, 'calves');
  const chosen = page.locator('section', { has: page.getByRole('heading', { name: 'Waden' }) }).last();
  await expect(chosen).toContainText(/viel\s*≈ \d+ min Arbeit · \d+ je Woche/);
  await expect(chosen.getByRole('button')).toHaveText([/Gait\s*2\.000 m/, /Jump\s*noch nie/]);
  await tap(page, 'calves');
  await expect(page.getByRole('heading', { name: 'Waden' })).toHaveCount(0);
});

test('ein Muster unter der Figur öffnet es unter „Bereiche“, im Bild und mit Fokus', async ({ page }) => {
  await loadTestData(page);
  await openFigure(page);
  await tap(page, 'glutes');
  await page.getByRole('button', { name: /^Hinge/ }).click();
  await expect(view(page, 'Bereiche')).toBeChecked();
  const row = page.getByRole('button', { name: /^Hinge/ });
  await expect(row).toHaveAttribute('aria-expanded', 'true');
  await expect(row).toBeFocused();
  await expect(row).toBeInViewport();
});

test('Ansicht und Region bleiben beim Wechsel der Seite; ein Feld in der Woche führt trotzdem in die Liste', async ({ page }) => {
  await loadTestData(page);
  await openFigure(page);
  await tap(page, 'core');
  await page.getByRole('radio', { name: 'Woche', exact: true }).click();
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Bauch' })).toBeVisible();

  await page.getByRole('radio', { name: 'Woche', exact: true }).click();
  await page.locator('.cell', { hasText: 'Push' }).click();
  await expect(page.getByRole('button', { name: /^Push/ })).toHaveAttribute('aria-expanded', 'true');
});

test('schmale Regionen treffen auch knapp daneben', async ({ page }) => {
  await loadTestData(page);
  await openFigure(page);
  const figure = page.locator('.figure');
  await figure.scrollIntoViewIfNeeded();
  // Links neben dem rechten Unterarm ist nichts gezeichnet.
  const arm = await page.locator('.figure svg').first().locator('path[data-region="grip"]').boundingBox();
  if (!arm) throw new Error('kein Unterarm');
  const spot = await page.evaluate(
    ([x, top, height]) => {
      for (let y = top; y < top + height; y += 2) {
        for (let dx = 0; dx < 60; dx++) {
          const at = document.elementFromPoint(x + dx, y);
          if (at instanceof SVGElement && at.dataset.region === 'grip') return { x: x + dx - 14, y };
        }
      }
      return undefined;
    },
    [arm.x, arm.y + arm.height * 0.75, 20] as const,
  );
  if (!spot) throw new Error('Unterarm nicht gefunden');
  await page.mouse.click(spot.x, spot.y);
  await expect(page.getByRole('heading', { name: 'Unterarme, Nacken' })).toBeVisible();
});

test('mit der Tastatur: ein Halt, Pfeile gehen durch die Regionen und umranden sie, Leertaste wählt', async ({ page }) => {
  await loadTestData(page);
  await openFigure(page);
  await page.getByRole('button', { name: /Volume$/ }).focus();
  await page.keyboard.press('Tab');
  await expect(region(page, /^Brust/)).toBeFocused();
  await expect(page.locator('.figure .mark')).not.toHaveCount(0);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(region(page, /^Bauch/)).toBeFocused();
  await page.keyboard.press('Space');
  await expect(page.getByRole('heading', { name: 'Bauch' })).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: /^Core/ })).toBeFocused();
});

test('Profil: weibliche Figur; geladen wird nur die gewählte, und erst wenn sie zu sehen ist', async ({ page }) => {
  const loaded: string[] = [];
  page.on('request', (r) => {
    const name = /assets\/(male|female)-/.exec(r.url())?.[1];
    if (name && !r.serviceWorker()) loaded.push(name);
  });
  await loadTestData(page);
  await page.getByRole('radiogroup', { name: 'Figur' }).getByRole('radio', { name: 'Weiblich' }).click();
  await page.goto(PROGRESS);
  await expect(page.getByRole('heading', { name: 'Fortschritt', level: 1 })).toBeVisible();
  expect(loaded).toEqual([]);
  await openFigure(page);
  expect(loaded).toEqual(['female']);
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`Figur mit gewählter Region ist lesbar und nie zu breit, auch bei 360 px (${colorScheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 360, height: 740 });
    await loadTestData(page);
    await openFigure(page);
    await tap(page, 'hamstrings');
    await expect(page.getByRole('heading', { name: 'Oberschenkel hinten, unterer Rücken' })).toBeVisible();
    await page.evaluate(axe.source);
    const found = await page.evaluate(async () => {
      const { run } = (window as unknown as { axe: typeof axe }).axe;
      const { violations } = await run(document, { resultTypes: ['violations'], rules: { region: { enabled: false } } });
      return violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(' ')} ${n.any[0]?.message ?? ''}`));
    });
    expect(found).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
}

test('die Lizenz der Zeichnung liegt mit der App aus (MIT)', () => {
  const text = readFileSync('dist/figur-lizenz.txt', 'utf8');
  expect(text).toContain('react-native-body-highlighter');
  expect(text).toMatch(/Copyright \(c\) 2022 ELABBASSI Hicham[\s\S]*The above copyright notice/);
});
