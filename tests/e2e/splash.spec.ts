import { expect, type Page, test } from './test';

// Start der App (E-230), Sätze aus docs/spezifikation/README.md.

// Der Service Worker liefert den Code beim zweiten Öffnen selbst aus; dann hielte `openHeld` ihn nicht mehr zurück.
test.use({ serviceWorkers: 'block' });

/** Öffnet die App, hält aber ihren Code zurück; `release()` lässt ihn laden. */
async function openHeld(page: Page) {
  let release = () => {};
  const held = new Promise<void>((done) => {
    release = done;
  });
  await page.route(/\/assets\/index-.*\.js$/, async (route) => {
    await held;
    await route.continue();
  });
  await page.goto('./#/heute', { waitUntil: 'commit' });
  await page.locator('#splash').waitFor();
  return release;
}
const style = (page: Page, selector: string, name: 'animationName' | 'animationDelay' | 'backgroundColor') =>
  page.locator(selector).evaluate((el, key) => getComputedStyle(el)[key], name);

test('Das Logo steht da, bis die App da ist, und geht dann von selbst', async ({ page }) => {
  const release = await openHeld(page);
  await expect(page.locator('#splash svg')).toBeVisible();
  await expect(page.locator('#splash svg')).toHaveCSS('opacity', '1');
  expect(await style(page, '#splash .bell', 'animationName')).toBe('splash-rep');
  release();
  await expect(page.getByRole('heading', { name: 'Heute', level: 1 })).toBeVisible();
  await expect(page.locator('#splash')).toHaveCount(0);
});

/** Alles, was seit dem Öffnen auf der Seite stand, Bild für Bild. */
const watchPage = (page: Page) =>
  page.addInitScript(() => {
    const seen = new Set<string>();
    Object.assign(window, { seen });
    const look = () => {
      const text = document.querySelector('main')?.textContent;
      if (text) seen.add(text);
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });

test('Die erste Seite steht gleich mit allen Daten da: nie kurz „noch nichts geplant“ (B-226)', async ({ page }) => {
  await page.goto('./#/kalender/heute/planen');
  await page.getByRole('button', { name: /^Workout hinzufügen · .* · heute$/ }).click();
  const sheet = page.getByRole('dialog');
  await sheet.getByRole('radio', { name: 'Alle Workouts' }).click();
  await sheet.getByRole('searchbox', { name: 'Workout suchen' }).fill('fran');
  await sheet.getByText('Fran', { exact: true }).click();
  await expect(sheet).toBeHidden();
  await watchPage(page);
  await page.goto('about:blank');
  await page.goto('./#/heute');
  await expect(page.getByRole('heading', { name: 'Fran', level: 2 })).toBeVisible();
  // Erst nach dem nächsten Bild steht das Sichtbare auch in der Liste.
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  const seen = await page.evaluate(() => [...(window as typeof window & { seen: Set<string> }).seen]);
  expect(seen).toHaveLength(1);
  expect(seen[0]).toContain('Fran');
});

test('Hängt der Speicher, kommt die Seite nach 3 s trotzdem (B-226)', async ({ page }) => {
  await page.addInitScript(() => {
    IDBFactory.prototype.open = () => ({}) as IDBOpenDBRequest;
  });
  await page.goto('./#/heute');
  await expect(page.getByRole('heading', { name: 'Heute', level: 1 })).toBeVisible();
  await expect(page.locator('#splash')).toHaveCount(0);
  await page.getByRole('button', { name: 'Profil', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Profil', level: 1 })).toBeVisible();
});

test('Die erste Seite steht gleich in ihrer Schrift da, danach rückt nichts (B-231)', async ({ page }) => {
  await page.route(/\.woff2$/, async (route) => {
    await new Promise((done) => setTimeout(done, 400));
    await route.continue();
  });
  await page.addInitScript(() => {
    const look = () => {
      if (!document.querySelector('main')) requestAnimationFrame(look);
      else document.documentElement.dataset.font = String(document.fonts.check('1em "Archivo Variable"'));
    };
    look();
  });
  await page.goto('./#/heute');
  await expect(page.getByRole('heading', { name: 'Heute', level: 1 })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-font', 'true');
});

for (const font of ['fehlt', 'hängt'])
  test(`Die Schrift ${font}: Die Seite kommt trotzdem (B-231)`, async ({ page }) => {
    await page.route(/\.woff2$/, (route) => (font === 'fehlt' ? route.abort() : undefined));
    await page.goto('./#/heute', { waitUntil: 'commit' });
    await expect(page.getByRole('heading', { name: 'Heute', level: 1 })).toBeVisible();
    await expect(page.locator('#splash')).toHaveCount(0);
  });

test('Die App ist bedienbar, während das Logo noch ausblendet', async ({ page }) => {
  // Das Ausblenden dauert hier viel länger als sonst: Der Tipp darf nicht darauf warten.
  await page.addInitScript(() => {
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (frames, options) {
      return animate.call(this, frames, this.id === 'splash' ? 60_000 : options);
    };
  });
  await page.goto('./#/heute');
  await page.getByRole('button', { name: 'Profil', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Profil', level: 1 })).toBeVisible();
  await expect(page.locator('#splash')).toHaveCount(1);
});

test('Im Browser erscheint das Logo nach 0,2 s, in der installierten App sofort', async ({ page }) => {
  await openHeld(page);
  expect(await style(page, '#splash svg', 'animationDelay')).toBe('0.2s');
  // Der Testbrowser kann „installiert“ nicht nachstellen, deshalb gilt die Regel dafür hier für jeden Bildschirm.
  await page.evaluate(() => {
    const rules = [...document.styleSheets].flatMap((sheet) => [...sheet.cssRules]);
    const installed = rules.find((r) => r instanceof CSSMediaRule && r.conditionText === '(display-mode: standalone)');
    (installed as CSSMediaRule).media.mediaText = 'all';
  });
  expect(await style(page, '#splash svg', 'animationDelay')).toBe('0s');
});

test('Ist die App da, bevor das Logo erscheint, blitzt es nicht mehr auf (B-179)', async ({ page }) => {
  await page.addInitScript(() => {
    const later = new CSSStyleSheet();
    later.replaceSync('#splash { --wait: 60s !important }');
    document.adoptedStyleSheets = [later];
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (frames, options) {
      if (this.id === 'splash') document.documentElement.dataset.fade = String((options as KeyframeAnimationOptions).duration);
      return animate.call(this, frames, options);
    };
  });
  await page.goto('./#/heute');
  await expect(page.getByRole('heading', { name: 'Heute', level: 1 })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-fade', '0');
  await expect(page.locator('#splash')).toHaveCount(0);
});

test('„Bewegung reduzieren“: Das Logo steht still', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openHeld(page);
  await expect(page.locator('#splash svg')).toBeVisible();
  for (const part of ['.fill', '.first', '.second', '.bell', '.eyes']) {
    expect(await style(page, `#splash ${part}`, 'animationName'), part).toBe('none');
  }
});

test('Der Hintergrund folgt der Darstellung aus dem Profil, bevor der Code der App da ist', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('./#/profil');
  await page.getByText('Dunkel', { exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.goto('about:blank');
  await openHeld(page);
  expect(await style(page, '#splash', 'backgroundColor')).toBe('rgb(15, 16, 18)');
});
