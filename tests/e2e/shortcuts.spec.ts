import { expect, test } from './test';

// Kurzbefehle am App-Symbol (E-227): Jede Adresse aus dem Manifest muss auf ihre Seite führen.
const PAGES = [
  ['Start', 'Start'],
  ['Planen', 'Woche 51 planen'],
  ['Nachtragen', 'Do 17. Dez 2026'],
] as const;

test('Jeder Kurzbefehl im Manifest führt auf seine Seite, für heute (E-227)', async ({ page, baseURL }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 17, 12));
  const url = new URL('manifest.webmanifest', baseURL).href;
  const manifest: { scope: string; shortcuts: { name: string; url: string }[] } = await (await page.request.get(url)).json();
  expect(manifest.shortcuts.map((s) => s.name)).toEqual(PAGES.map(([name]) => name));
  for (const [i, [, text]] of PAGES.entries()) {
    const target = new URL(manifest.shortcuts[i]?.url ?? '', url).href;
    expect(target.startsWith(new URL(manifest.scope, url).href)).toBe(true);
    await page.goto('about:blank');
    await page.goto(target);
    await expect(page.getByRole('main').getByText(text, { exact: true }).first()).toBeVisible();
  }
});

test('Läuft ein Workout, bleibt der Timer bei einem Kurzbefehl offen (E-227, P-11)', async ({ page }) => {
  await page.goto('./#/start');
  await page.getByText('Cindy', { exact: true }).click();
  await page.getByRole('button', { name: 'Starten', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();
  await page.evaluate(() => {
    location.hash = '#/kalender/heute/planen';
  });
  await expect(page).toHaveURL(/heute\/planen$/);
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible();
  // Zurück öffnet weiter nur das Menü.
  await page.getByRole('button', { name: 'Pause' }).click();
  await page.goBack();
  await expect(page.getByRole('dialog')).toBeVisible();
  // Noch im Vorlauf: Es gibt nichts zu verwerfen.
  await page.getByRole('button', { name: 'Workout beenden' }).click();
  await expect(page.getByRole('heading', { name: /^Woche \d+ planen$/ })).toBeVisible();
});
