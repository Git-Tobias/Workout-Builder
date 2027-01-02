import { expect, type Page, test } from './test';

// Farben des Timers (E-341, docs/spezifikation/timer.md „Farben“).
const pick = (page: Page, name: string) =>
  page.getByRole('radiogroup', { name: 'Farben' }).getByRole('radio', { name, exact: true }).click();
const bar = (page: Page) => page.locator('meta[name="theme-color"]').getAttribute('content');

/** Fläche, und der schlechteste Kontrast jeder Schrift; in der markierten Zeile auch über dem Zeitbalken (B-337). */
const look = (page: Page) =>
  page.locator('main.timer').evaluate((timer) => {
    type Rgba = [number, number, number, number];
    const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D;
    const rgba = (css: string): Rgba => {
      cv.clearRect(0, 0, 1, 1);
      cv.fillStyle = css;
      cv.fillRect(0, 0, 1, 1);
      const [r = 0, g = 0, b = 0, a = 0] = cv.getImageData(0, 0, 1, 1).data;
      return [r, g, b, a / 255];
    };
    const over = (top: Rgba, under: Rgba) => top.map((v, i) => (i === 3 ? 1 : v * top[3] + (under[i] ?? 0) * (1 - top[3]))) as Rgba;
    const light = (c: Rgba) => {
      const [r = 0, g = 0, b = 0] = c.slice(0, 3).map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const ratio = (a: Rgba, b: Rgba) => (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05);
    const ground = (el: Element | null): Rgba => {
      if (!el) return [255, 255, 255, 1];
      const own = rgba(getComputedStyle(el).backgroundColor);
      return own[3] === 1 ? own : over(own, ground(el.parentElement));
    };
    const weak: string[] = [];
    const walk = document.createTreeWalker(timer, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const el = walk.currentNode.parentElement;
      // Gesperrte Tasten sind absichtlich blass.
      if (!el || !walk.currentNode.textContent?.trim() || el.closest('.main:disabled, .sr, kbd')) continue;
      const style = getComputedStyle(el);
      const large = Number.parseFloat(style.fontSize) >= 18.66 && Number(style.fontWeight) >= 700;
      const grounds = [ground(el)];
      const row = el.closest('li.focus');
      if (row) {
        const probe = document.createElement('i');
        probe.style.background = 'var(--t-bar)';
        row.append(probe);
        grounds.push(over(rgba(getComputedStyle(probe).backgroundColor), ground(row)));
        probe.remove();
      }
      for (const g of grounds) {
        const r = ratio(rgba(style.color), g);
        if (r < (large ? 3 : 4.5)) weak.push(`${el.textContent?.trim()}: ${r.toFixed(1)}`);
      }
    }
    return { ground: getComputedStyle(timer).backgroundColor, light: light(ground(timer)), weak };
  });

const COLORS = {
  light: { Blau: ['rgb(61, 63, 245)', 'rgb(34, 36, 42)'], 'Grün und Rot': ['rgb(0, 123, 86)', 'rgb(125, 3, 31)'] },
  dark: { Blau: ['rgb(43, 45, 184)', 'rgb(15, 16, 18)'], 'Grün und Rot': ['rgb(0, 90, 64)', 'rgb(86, 3, 19)'] },
} as const;

for (const [colorScheme, how] of [
  ['light', 'hell'],
  ['dark', 'dunkel'],
] as const) {
  test(`Farben: Arbeit und Pause in beiden Paaren, jede Schrift lesbar, Statusleiste zieht mit (${how}, E-341, B-337)`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    await page.clock.install();
    await page.goto('./#/profil');
    await expect(page.getByText('Arbeit blau, Pause dunkel.')).toBeVisible();
    for (const pair of ['Grün und Rot', 'Blau'] as const) {
      await page.goto('./#/profil');
      await pick(page, pair);
      const [work, rest] = COLORS[colorScheme][pair];
      await page.goto('./#/start');
      await page.getByText('Chelsea', { exact: true }).click();
      await page.getByRole('button', { name: 'Starten', exact: true }).click();
      await expect(page.locator('main.timer')).toBeVisible();

      // Der Vorlauf hat die Farbe der Pause.
      const lead = await look(page);
      expect(lead).toMatchObject({ ground: rest, weak: [] });
      expect(await bar(page)).toBe(rest);
      await page.clock.runFor(12_000);
      await expect.poll(() => bar(page)).toBe(work);
      const atWork = await look(page);
      expect(atWork).toMatchObject({ ground: work, weak: [] });
      // Auch ohne Farbe zu unterscheiden: Die Pause ist deutlich dunkler.
      expect((atWork.light + 0.05) / (lead.light + 0.05)).toBeGreaterThan(1.7);
      // Mit Tab erreicht, hebt sich der Rahmen der Taste von der Fläche ab (B-338).
      await page.keyboard.press('Tab');
      const ring = page.getByRole('button', { name: 'Mehr', exact: true });
      await ring.focus();
      await expect(ring).toHaveCSS('outline-color', 'rgb(255, 255, 255)');
      await page.getByRole('button', { name: 'Runde fertig' }).click();
      await expect.poll(() => bar(page)).toBe(rest);
      expect(await look(page)).toMatchObject({ ground: rest, weak: [] });

      await page.getByRole('button', { name: 'Mehr', exact: true }).click();
      await page.getByRole('button', { name: 'Workout beenden' }).click();
      await expect(page.getByRole('heading', { name: 'Geschafft' })).toBeVisible();
      expect(await bar(page)).toBe('#3D3FF5');
      await page.getByRole('button', { name: 'Verwerfen' }).click();
      await page.getByRole('dialog').getByRole('button', { name: 'Verwerfen' }).click();
    }
  });
}

test('Farben: Stellt das Handy mitten in der Arbeit auf Dunkel um, zieht die Statusleiste mit (B-339)', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
  await page.clock.install();
  await page.goto('./#/start');
  await page.getByText('Fran', { exact: true }).click();
  await page.getByRole('button', { name: 'Starten', exact: true }).click();
  await page.clock.runFor(12_000);
  await expect.poll(() => bar(page)).toBe(COLORS.light.Blau[0]);
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect.poll(() => bar(page)).toBe(COLORS.dark.Blau[0]);
});

test('Farben: Die Wahl bleibt nach dem Neuladen und sagt, was Arbeit und was Pause ist (E-341)', async ({ page }) => {
  await page.goto('./#/profil');
  await pick(page, 'Grün und Rot');
  await page.reload();
  await expect(page.getByRole('radiogroup', { name: 'Farben' }).getByRole('radio', { checked: true })).toHaveText('Grün und Rot');
  await expect(page.getByText('Arbeit grün, Pause rot.')).toBeVisible();
});
