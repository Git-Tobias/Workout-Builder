import { readdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { extname } from 'node:path';
import { gzipSync } from 'node:zlib';
import { expect, test } from './test';

// Was nur der fertige Build zeigt: Größe, Content Security Policy, Updates (E-207).

const TYPES: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.webmanifest': 'application/json',
};

/** Liefert `dist` aus; `release()` stellt eine neue Version bereit, wie nach einem Merge. */
async function serve() {
  let version = 0;
  const server = createServer((req, res) => {
    const path = (req.url ?? '').split('?')[0]?.replace('/Workout-Builder/', '') || 'index.html';
    try {
      const body = readFileSync(`dist/${path}`);
      res.setHeader('Content-Type', TYPES[extname(path)] ?? 'application/octet-stream');
      res.end(path === 'sw.js' && version ? `${body}\n// Version ${version}` : body);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise<void>((done) => server.listen(0, 'localhost', done));
  return {
    url: `http://localhost:${(server.address() as AddressInfo).port}/Workout-Builder/`,
    release: () => version++,
    close: () => {
      server.close();
      server.closeAllConnections();
    },
  };
}

test('die App bleibt klein: unter 300 kB Code, wie er übertragen wird', () => {
  const code = readdirSync('dist/assets').filter((f) => f.endsWith('.js'));
  const size = code.reduce((sum, f) => sum + gzipSync(readFileSync(`dist/assets/${f}`)).length, 0);
  expect(size).toBeGreaterThan(0);
  expect(size).toBeLessThan(300_000);
  // Vorwarnung (E-270, E-312): erst Tobi Bescheid geben und kürzen, was ohne Verlust geht, danach diese Zahl anheben.
  expect(size, 'Größengrenze fast erreicht: Tobi Bescheid geben (E-312)').toBeLessThan(295_000);
});

test('die App lädt nur eigenen Code, und die Regel dafür sperrt nichts, was sie braucht', async ({ page }) => {
  const blocked: string[] = [];
  page.on('console', (m) => {
    if (m.text().includes('Content Security Policy')) blocked.push(m.text());
  });
  for (const at of ['heute', 'bibliothek', 'start', 'kalender', 'profil']) {
    await page.goto(`./#/${at}`);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  }
  expect(blocked).toEqual([]);
  await expect(page.locator('meta[http-equiv="Content-Security-Policy"]')).toHaveAttribute('content', /form-action 'none'/);
  const foreign = await page.evaluate(() =>
    fetch('https://example.com/').then(
      () => 'geladen',
      () => 'gesperrt',
    ),
  );
  expect(foreign).toBe('gesperrt');
  expect(blocked.length).toBeGreaterThan(0);
});

test('ohne Netz öffnet sich die App ganz: jede Seite, mit Schrift und Bildern', async ({ page }) => {
  const app = await serve();
  try {
    await page.goto(app.url);
    await page.evaluate(() => navigator.serviceWorker.ready);
  } finally {
    app.close();
  }
  const missing: string[] = [];
  page.on('requestfailed', (r) => missing.push(r.url()));
  await page.reload();
  for (const at of ['heute', 'bibliothek', 'start', 'kalender', 'profil']) {
    await page.goto(`${app.url}#/${at}`);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  }
  expect(missing).toEqual([]);
});

test('ein Update wartet, bis ein offenes Formular zu ist (B-159), und wird beim Zurückkehren gefunden', async ({ page }) => {
  const app = await serve();
  try {
    // Wann der Browser danach wechselt, entscheidet er; geprüft wird, wann die App es verlangt.
    await page.addInitScript(() => {
      const post = ServiceWorker.prototype.postMessage;
      ServiceWorker.prototype.postMessage = function (this: ServiceWorker, message: unknown) {
        if ((message as { type?: string }).type === 'SKIP_WAITING') sessionStorage.setItem('asked', 'ja');
        post.call(this, message);
      };
    });
    await page.goto(app.url);
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload();
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
    await page.goto(`${app.url}#/bibliothek/uebung/neu`);
    const name = page.getByLabel('Name', { exact: true });
    await name.fill('Meine Übung');

    app.release();
    // Die App kommt aus dem Hintergrund zurück; erst das sucht nach der neuen Version.
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await expect.poll(() => page.evaluate(async () => !!(await navigator.serviceWorker.getRegistration())?.waiting)).toBe(true);
    // Zeit, in der ein zu frühes Neuladen auffiele.
    await page.waitForTimeout(500);
    await expect(name).toHaveValue('Meine Übung');
    expect(await page.evaluate(() => sessionStorage.getItem('asked'))).toBeNull();

    await page.getByRole('button', { name: 'Abbrechen' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Verwerfen' }).click();
    await expect.poll(() => page.evaluate(() => sessionStorage.getItem('asked')).catch(() => null)).toBe('ja');
  } finally {
    app.close();
  }
});
