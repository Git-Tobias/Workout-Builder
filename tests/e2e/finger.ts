import type { Locator, Page } from '@playwright/test';

interface Point {
  readonly x: number;
  readonly y: number;
}

/** Zieht von `from` nach `to`: am Handy mit dem Finger, am PC mit der Maus. `slow` = kein schneller Wisch. */
export async function drag(page: Page, from: Point, to: Point, { slow = true, release = true } = {}) {
  // Anders als ein Klick wartet eine Berührung nicht von selbst, bis die Seite da ist.
  await page.locator('main').first().waitFor();
  const touch = await page.evaluate(() => navigator.maxTouchPoints > 0);
  const cdp = touch ? await page.context().newCDPSession(page) : undefined;
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', at?: Point) =>
    cdp?.send('Input.dispatchTouchEvent', { type, touchPoints: at ? [{ x: at.x, y: at.y }] : [] });
  if (cdp) await send('touchStart', from);
  else {
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
  }
  const steps = slow ? 5 : 2;
  for (let i = 1; i <= steps; i++) {
    if (slow) await page.waitForTimeout(60);
    const at = { x: from.x + ((to.x - from.x) * i) / steps, y: from.y + ((to.y - from.y) * i) / steps };
    if (cdp) await send('touchMove', at);
    else await page.mouse.move(at.x, at.y);
  }
  if (!release) return;
  if (cdp) await send('touchEnd');
  else await page.mouse.up();
}

/**
 * Ein kurzer schneller Wisch wie von Hand: Chrome erkennt ihn als Schwung, anders als die gleichmäßigen Schritte von `drag` (B-247).
 * Nur mit dem Finger.
 */
export async function flick(page: Page, from: Point, by: Point) {
  const cdp = await page.context().newCDPSession(page);
  const STEPS = 6;
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...from }] });
  for (let i = 1; i <= STEPS; i++) {
    const at = { x: from.x + (by.x * i) / STEPS, y: from.y + (by.y * i) / STEPS };
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [at] });
    await page.waitForTimeout(16);
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

/** Ein einzelner Tipp oder Klick, ohne dass Playwright nachmisst oder wiederholt: Geht er ins Leere, fällt es auf. */
export async function tapOnce(page: Page, target: Locator) {
  const box = await target.boundingBox();
  if (!box) throw new Error('Ziel des Tipps fehlt');
  const at = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  if (await page.evaluate(() => navigator.maxTouchPoints > 0)) return page.touchscreen.tap(at.x, at.y);
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  // So lange bleibt eine Maustaste beim Klicken etwa unten; in dieser Zeit darf nichts verrutschen.
  await page.waitForTimeout(60);
  await page.mouse.up();
}

/** Wartet, bis etwas an seinem Platz steht: Blätter und Seiten kommen kurz in Bewegung an (E-229). */
export const atRest = (l: Locator) => l.evaluate(async (el) => void (await Promise.all(el.getAnimations().map((a) => a.finished))));

/** Lange drücken mit dem Finger, am PC ein Rechtsklick. */
export async function hold(page: Page, row: Locator) {
  await row.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  if (!(await page.evaluate(() => navigator.maxTouchPoints > 0))) return row.click({ button: 'right' });
  const box = await row.boundingBox();
  if (!box) throw new Error('Zeile fehlt');
  const at = { x: box.x + 60, y: box.y + box.height / 2 };
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at] });
  await page.waitForTimeout(700);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

/** Drückt die Mitte von `target` so lange und lässt los: am Handy mit dem Finger, am PC mit der Maus. `slide` rutscht vorher nach unten. */
export async function press(page: Page, target: Locator, ms: number, { slide = 0 } = {}) {
  await target.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  const box = await target.boundingBox();
  if (!box) throw new Error('Taste fehlt');
  const at = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const to = { x: at.x, y: at.y + slide };
  if (await page.evaluate(() => navigator.maxTouchPoints > 0)) {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at] });
    await page.waitForTimeout(ms);
    if (slide) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [to] });
      await page.waitForTimeout(ms);
    }
    return cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  await page.waitForTimeout(ms);
  if (slide) {
    await page.mouse.move(to.x, to.y);
    await page.waitForTimeout(ms);
  }
  await page.mouse.up();
}
