import { DAY, loadTestData, PAGES } from './places';
import { expect, type Page, test } from './test';

// Fester Kopf beim Scrollen (E-346), Suche darin (E-347), Zeitraum des Fortschritts (E-348).
const BAR = 56;

test.beforeEach(({ page }) => loadTestData(page));

const scrollDown = async (page: Page, y: number) => {
  await page.evaluate((to) => scrollTo(0, to), y);
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
};
const head = (page: Page) => page.locator('main > :is(.phead, .topbar)');
const top = (page: Page) => page.evaluate(() => scrollY);
const lens = (page: Page, name: string) => head(page).getByRole('button', { name, exact: true });
const field = (page: Page) => head(page).getByRole('searchbox');

test('Jede Seite: Der Kopf bleibt mit 56 px stehen, samt allen Tasten und dem Titel, und verdeckt oben nichts', async ({ page }, info) => {
  test.slow();
  await page.setViewportSize(info.project.name === 'pc' ? { width: 1440, height: 500 } : { width: 360, height: 500 });
  let scrolled = 0;
  for (const url of PAGES) {
    await page.goto(`./${url}`);
    await expect(head(page), url).toBeVisible();
    await scrollDown(page, 0);
    // Ungescrollt beginnt der Inhalt erst unter dem Kopf.
    const gap = await head(page).evaluate((bar) => {
      // Die Hüllen der zwei Spalten haben am Handy selbst keinen Kasten.
      const first = [...document.querySelectorAll('main *')].find((e) => !bar.contains(e) && e.getBoundingClientRect().height > 0);
      return first ? first.getBoundingClientRect().top - bar.getBoundingClientRect().bottom : 0;
    });
    expect(gap, url).toBeGreaterThanOrEqual(0);

    await scrollDown(page, 300);
    if ((await top(page)) < 150) continue;
    scrolled++;
    const box = await head(page).boundingBox();
    expect(Math.round((box?.y ?? 0) + (box?.height ?? 0)), url).toBe(BAR);
    // Der Titel steht klein darin: als Überschrift der Seite oder als ihr kleines Abbild.
    await expect
      .poll(
        () =>
          head(page).evaluate((bar, max) => {
            const shown = [...bar.querySelectorAll('h1, b')].filter((e) => {
              const r = e.getBoundingClientRect();
              return e.textContent?.trim() && getComputedStyle(e.parentElement as Element).opacity === '1' && r.top >= 0 && r.bottom <= max;
            });
            return shown.length;
          }, BAR),
        { message: url },
      )
      .toBeGreaterThan(0);
    // Was im Kopf zu tippen ist, liegt ganz in der Zeile und wird von nichts verdeckt.
    const hidden = await head(page).evaluate((bar, max) => {
      const keys = [...bar.querySelectorAll('button')].filter((b) => b.checkVisibility({ visibilityProperty: true }));
      return keys
        .filter((b) => {
          const r = b.getBoundingClientRect();
          const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          return r.top < 0 || r.bottom > max || !hit || !b.contains(hit);
        })
        .map((b) => b.textContent || b.ariaLabel);
    }, BAR);
    expect(hidden, url).toEqual([]);
    // Was darunter durchläuft, ist über die ganze Breite verdeckt.
    const through = await page.evaluate(() => {
      const main = document.querySelector('main')?.getBoundingClientRect();
      if (!main) return true;
      return [0.02, 0.5, 0.98].some((x) => !document.elementFromPoint(main.left + main.width * x, 50)?.closest('.phead, .topbar'));
    });
    expect(through, url).toBe(false);
    // Passt plötzlich alles auf den Bildschirm, ist oben nichts mehr klein oder verschoben (B-349).
    const size = page.viewportSize();
    await page.setViewportSize({ width: size?.width ?? 360, height: 9000 });
    const moved = () =>
      head(page).evaluate(
        (bar) =>
          [...bar.querySelectorAll('h1, p, p span')].filter(
            (e) => !['none', 'matrix(1, 0, 0, 1, 0, 0)'].includes(getComputedStyle(e).transform),
          ).length,
      );
    await expect.poll(moved, { message: url }).toBe(0);
    if (size) await page.setViewportSize(size);
  }
  expect(scrolled).toBeGreaterThan(15);
});

test('Der Titel wird beim Scrollen kleiner, ohne dass darunter etwas springt', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 500 });
  await page.goto('./#/kalender/2026-09-08/monat');
  const title = page.getByRole('heading', { level: 1 });
  const card = page.locator('.grid').first();
  await expect(title).toHaveText('September');
  await expect(card).toBeVisible();
  const start = (await card.boundingBox())?.y ?? 0;
  const heights: number[] = [];
  for (const y of [0, 10, 20, 30, 40, 50, 58, 80]) {
    await scrollDown(page, y);
    heights.push((await title.boundingBox())?.height ?? 0);
    expect((await card.boundingBox())?.y, `bei ${y}`).toBe(start - y);
    // Ein langer Monat läuft auch unterwegs nicht in „Zu heute“.
    const [a, b] = [await title.boundingBox(), await page.getByRole('button', { name: 'Zu heute' }).boundingBox()];
    const clear = !a || !b || a.x + a.width <= b.x || a.y + a.height <= b.y + 4;
    expect(clear, `bei ${y}`).toBe(true);
  }
  expect(heights).toEqual([...heights].sort((a, b) => b - a));
  expect(heights.at(-1)).toBeLessThan((heights[0] ?? 0) / 2);
});

test('Wechselt man gescrollt zu einer Woche, die auf den Bildschirm passt, ist der Titel wieder groß (B-349)', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('./#/kalender/2027-01-04');
  const title = page.getByRole('heading', { level: 1 });
  await expect(title).toHaveText('Woche 1');
  const look = () =>
    title.evaluate((e) => [e, document.querySelector('.phead .page-sub') as Element].map((x) => getComputedStyle(x).transform));
  const big = [(await title.boundingBox())?.height, (await title.boundingBox())?.y];
  await scrollDown(page, 200);
  const small = (await title.boundingBox())?.height;
  expect(small).toBeLessThan((big[0] ?? 0) / 2);
  await head(page).getByRole('button', { name: 'Nächste Woche' }).click();
  await expect(title).toHaveText('Woche 2');
  expect(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight)).toBe(true);
  await expect.poll(async () => [(await title.boundingBox())?.height, (await title.boundingBox())?.y]).toEqual(big);
  expect(await look()).toEqual(['none', 'none']);
  // Zurück in die lange Woche: Dort schrumpft er wieder beim Scrollen.
  await head(page).getByRole('button', { name: 'Vorige Woche' }).click();
  await expect(title).toHaveText('Woche 1');
  await scrollDown(page, 200);
  await expect.poll(async () => (await title.boundingBox())?.height).toBe(small);
});

test('„Bewegung reduzieren“: Der Titel steht oben ebenso klein da', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 360, height: 500 });
  await page.goto('./#/bibliothek/workouts');
  const title = page.getByRole('heading', { level: 1 });
  await expect(title).toHaveText('Bibliothek');
  const big = (await title.boundingBox())?.height ?? 0;
  await scrollDown(page, 400);
  await expect.poll(async () => (await title.boundingBox())?.height).toBeCloseTo(big * 0.45, 0);
});

test('Unter dem Titel steht, was gerade oben ist: Sammlung, Treffer, Monat', async ({ page }) => {
  await page.goto('./#/bibliothek/workouts');
  const where = head(page).locator('.where');
  await expect(page.getByRole('heading', { name: 'Eigene' })).toBeVisible();
  await expect(where).toHaveText('');
  await scrollDown(page, 700);
  await expect(where).toHaveText('Eigene');
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await expect(where).not.toHaveText('Eigene');
  await expect(where).not.toHaveText('');

  await page.goto(`./#/kalender/${DAY}/verlauf`);
  const sub = head(page).locator('.page-sub');
  await scrollDown(page, 0);
  await expect(sub).toHaveText(/Workouts gemacht$/);
  await scrollDown(page, 500);
  await expect(sub).toHaveText(/^Dezember · \d+$/);
});

test('Eine lange Angabe unter dem Titel endet vor den Tasten (B-348)', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 400 });
  for (const url of ['#/bibliothek/workouts', '#/start']) {
    await page.goto(`./${url}`);
    const patterns = page.getByRole('group', { name: 'Bewegungsmuster' });
    for (const name of ['Squat', 'Push', 'Hinge']) {
      const chip = patterns.getByRole('button', { name, exact: true });
      if ((await chip.getAttribute('aria-pressed')) !== 'true') await chip.click();
    }
    await scrollDown(page, 500);
    const where = head(page).locator('.where');
    await expect(where, url).toHaveText(/^\d+ von \d+ Workouts mit .+ \+ .+ \+ /);
    const end = await where.evaluate((e) => e.getBoundingClientRect().right);
    expect(end, url).toBeLessThan((await lens(page, 'Workout suchen').boundingBox())?.x ?? 0);
    await expect(where).toHaveCSS('text-overflow', 'ellipsis');
  }
});

for (const [url, name, text] of [
  ['#/bibliothek/workouts', 'Workout suchen', 'fran'],
  ['#/bibliothek/uebungen', 'Übung suchen', 'swing'],
  ['#/start', 'Workout suchen', 'fran'],
  [`#/kalender/${DAY}/verlauf`, 'Workout, Übung oder Notiz', 'murph'],
] as const)
  test(`Suche im Kopf: ${url}`, async ({ page }) => {
    await page.goto(`./${url}`);
    const own = page.locator('.search:not(.slim)').getByRole('searchbox');
    await expect(own).toBeVisible();
    // Solange das Suchfeld zu sehen ist, gibt es keine Lupe.
    await expect(lens(page, name)).toHaveCount(0);
    await scrollDown(page, 900);
    const all = await page.evaluate(() => document.documentElement.scrollHeight);
    await lens(page, name).click();
    await expect(field(page)).toBeFocused();
    await expect(field(page)).toHaveAccessibleName(name);

    // Die Treffer stehen gleich darunter, auch wenn es nur einer ist, und das Feld bleibt beim Tippen, wo es ist.
    const status = page.locator('main .status');
    for (const letter of text) {
      await page.keyboard.press(letter);
      await expect(field(page)).toBeFocused();
      await expect.poll(async () => Math.round((await status.boundingBox())?.y ?? 0)).toBe(64);
    }
    await expect(field(page)).toHaveValue(text);
    await expect(status).toContainText(/^\d+ von \d+/);
    // Ohne Treffer steht dort der Grund.
    await page.keyboard.type('xyz');
    await expect.poll(async () => Math.round((await page.locator('main .empty').boundingBox())?.y ?? 0)).toBe(64);

    // × leert und schließt, die ganze Liste ist wieder da.
    await page.getByRole('button', { name: 'Suche schließen' }).click();
    await expect(field(page)).toHaveCount(0);
    await expect(own).toHaveValue('');
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollHeight)).toBeGreaterThan(all * 0.9);

    // Escape schließt auch, und die Tastatur steht wieder auf der Lupe.
    await lens(page, name).click();
    await page.keyboard.type(text);
    await page.keyboard.press('Escape');
    await expect(lens(page, name)).toBeFocused();

    // Oben angekommen ist es dieselbe Suche wie im Feld der Seite.
    await lens(page, name).click();
    await page.keyboard.type(text);
    await expect(status).toBeVisible();
    await scrollDown(page, 0);
    await expect(field(page)).toHaveCount(0);
    await expect(own).toHaveValue(text);
  });

test('Editor: Im Kopf steht der Name des Workouts, sobald er aus dem Bild ist, und „Speichern“ geht von überall', async ({ page }) => {
  await page.setViewportSize({ width: page.viewportSize()?.width ?? 390, height: 400 });
  await page.goto('./#/bibliothek/workout/test-w-karussell');
  const small = head(page).locator('b');
  await expect(page.getByRole('textbox', { name: 'Name' })).toBeVisible();
  await expect(small.locator('..')).toHaveCSS('opacity', '0');
  await scrollDown(page, 400);
  await expect(small).toHaveText('Kettlebell-Karussell');
  await expect(small.locator('..')).toHaveCSS('opacity', '1');
  await head(page).getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByRole('heading', { level: 1 })).not.toHaveText('Workout bauen');
});

test('Mit der Tastatur verschwindet nichts unter dem Kopf', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 500 });
  for (const url of ['#/profil', `#/kalender/${DAY}/fortschritt`, '#/bibliothek/uebung/kb-swing/bearbeiten']) {
    await page.goto(`./${url}`);
    await expect(head(page)).toBeVisible();
    await page.evaluate(() => {
      scrollTo(0, document.body.scrollHeight);
      [...document.querySelectorAll<HTMLElement>('main button')].at(-1)?.focus();
    });
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Shift+Tab');
      const at = await page.evaluate(() => {
        const e = document.activeElement;
        return e?.closest('main') && !e.closest('.phead, .topbar') ? e.getBoundingClientRect().top : 999;
      });
      expect(at, `${url}, ${i}`).toBeGreaterThanOrEqual(BAR - 1);
    }
    // In den Kopf und darin weiter: Die Seite bleibt stehen.
    await scrollDown(page, 300);
    const y = await top(page);
    const key = head(page).getByRole('button').first();
    if (!(await key.count())) continue;
    await key.focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    expect(await top(page), url).toBe(y);
  }
});

test('Eine Meldung der App steht gescrollt unter dem Kopf und verdeckt keine Taste (B-346)', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 500 });
  for (const [url, key] of [
    ['#/bibliothek/workouts', 'Neues Workout'],
    ['#/bibliothek/uebung/kb-swing/bearbeiten', 'Speichern'],
  ] as const) {
    await page.goto(`./${url}`);
    await expect(head(page), url).toBeVisible();
    await page.evaluate(() => void setTimeout(() => Promise.reject(new Error('Testfehler'))));
    const alert = page.getByRole('alert').filter({ hasText: 'Testfehler' });
    await expect(alert, url).toBeInViewport({ ratio: 1 });
    await scrollDown(page, 300);
    await expect.poll(async () => Math.round((await alert.boundingBox())?.y ?? 0), { message: url }).toBe(BAR);
    await head(page).getByRole('button', { name: key, exact: true }).click({ trial: true, timeout: 2000 });
    await alert.getByRole('button').click();
    await expect(alert, url).toHaveCount(0);
  }
});
