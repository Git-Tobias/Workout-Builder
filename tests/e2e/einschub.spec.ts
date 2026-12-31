import { expect, type Page, test } from './test';

// Einschub alle X Minuten (E-264): docs/spezifikation/bibliothek.md und timer.md.

async function newWorkout(page: Page, lines: readonly string[]) {
  await page.goto('./#/bibliothek/workouts');
  await page.getByRole('button', { name: 'Neues Workout' }).click();
  await page.getByRole('button', { name: 'Als Text' }).click();
  const sheet = page.getByRole('dialog', { name: 'Workout als Text' });
  await sheet.getByRole('textbox').fill(lines.join('\n'));
  await sheet.getByRole('button', { name: 'Übernehmen' }).click();
  await expect(sheet).toHaveCount(0);
}

async function start(page: Page) {
  await page.getByRole('button', { name: /^(Starten|Briefing und Start)$/ }).click();
  await expect(page.getByRole('heading', { name: 'Ablauf' })).toBeVisible();
  await page.getByRole('button', { name: 'Starten', exact: true }).click();
  await expect(page.getByText('Gleich geht’s los')).toBeVisible();
  await page.clock.runFor(10_000);
}

test('im Blatt wählen, steht am Ende, zählt im Timer herunter und in Danach mit', async ({ page }, info) => {
  test.slow(); // Neun Minuten Uhr dauern auf einem langsamen Rechner über 30 s.
  test.skip(info.project.name === 'pc', 'Handy-Ablauf mit Blatt Eintrag');
  await page.clock.install();
  await newWorkout(page, ['# Takt', 'AMRAP 9', '- 10x Burpee', '- 5x Pull-up']);
  await page.locator('[data-entry]', { hasText: 'Burpee' }).click();
  const sheet = page.getByRole('dialog', { name: 'Burpee' });
  await sheet.getByRole('radio', { name: 'Alle X Minuten' }).click();
  await expect(sheet.getByText('Erster Einschub nach 4:00. Die Uhr läuft weiter.')).toBeVisible();
  // Genau eintippen, ohne Doppelpunkt; eine Ziffer allein sind Minuten (E-320).
  const every = sheet.getByRole('textbox', { name: 'Alle (min)' });
  await every.fill('415');
  await every.press('Enter');
  await expect(sheet.getByText('Erster Einschub nach 4:15.')).toBeVisible();
  await every.fill('4');
  await every.press('Enter');
  await expect(every).toHaveValue('4:00');
  await expect(sheet.getByRole('radio', { name: 'Max' })).toHaveCount(0);
  await sheet.getByRole('button', { name: 'Je Einschub weniger' }).click();
  await sheet.getByRole('button', { name: 'Fertig' }).click();
  const entries = page.locator('[data-entry]');
  await expect(entries.last()).toContainText('Burpee');
  await expect(entries.last()).toContainText('alle 4:00');
  // Höchstens einer je Modul.
  await entries.first().click();
  await expect(page.getByRole('dialog', { name: 'Pull-up' }).getByRole('radio', { name: 'Alle X Minuten' })).toHaveCount(0);
  await page.getByRole('dialog', { name: 'Pull-up' }).getByRole('button', { name: 'Fertig' }).click();

  await start(page);
  const row = page.locator('.timer li').last();
  await expect(row).toContainText('Einschub, alle 4:00');
  await page.clock.runFor(198_000);
  await expect(row).toContainText('0:42');
  await expect(page.locator('.timer li.focus')).toContainText('Pull-up');
  await page.clock.runFor(43_000);
  await expect(row).toContainText('jetzt');
  await expect(page.locator('.timer li.focus')).toHaveCount(1);
  await expect(page.locator('.timer li.focus')).toContainText('Burpee');
  await expect(row.getByRole('button')).toBeDisabled();
  await page.getByRole('button', { name: 'Runde +1' }).click();
  await expect(row).not.toContainText('jetzt');
  await expect(page.getByText('Runde 2', { exact: true })).toBeVisible();
  // Der zweite kommt bei 8:00, vor 9:00 keiner mehr.
  await page.clock.runFor(275_000);
  await expect(row).not.toContainText(/jetzt|\d:\d\d$/);
  await page.clock.runFor(30_000);
  await expect(page.getByRole('heading', { name: 'Geschafft' })).toBeVisible();
  await expect(page.locator('main')).toContainText('18 Burpee');
});

test('lange Liste: Ist er dran, rückt seine Zeile ins Bild und danach die Übung wieder', async ({ page }) => {
  await page.clock.install();
  const names = ['Pull-up', 'Push-up', 'Air Squat', 'Sit-up', 'Deadlift', 'Thruster', 'KB Swing', 'Wall Ball', 'Row', 'Double Under'];
  await newWorkout(page, ['# Lang', 'AMRAP 9', ...names.map((n) => `- 10x ${n}`), '- 5x Burpee alle 1 min']);
  await start(page);
  const first = page.locator('.timer li').first();
  const last = page.locator('.timer li').last();
  await expect(first).toBeInViewport();
  await page.clock.runFor(61_000);
  await expect(last).toContainText('jetzt');
  await expect(last).toBeInViewport({ ratio: 0.9 });
  await page.clock.runFor(45_000);
  await expect(last).not.toContainText('jetzt');
  await expect(first).toBeInViewport({ ratio: 0.9 });
});

for (const [what, line] of [
  ['nur einer Übung', '- 10x Pull-up'],
  ['einer Haltezeit', '- 40 s Plank'],
] as const)
  test(`↓ beendet ihn auch neben ${what} (B-235)`, async ({ page }, info) => {
    test.skip(info.project.name === 'handy', 'Tastatur am PC');
    await page.clock.install();
    await newWorkout(page, ['# Kurz', 'AMRAP 9', line, '- 10x Burpee alle 1 min']);
    await start(page);
    const row = page.locator('.timer li').last();
    await page.clock.runFor(62_000);
    await expect(row).toContainText('jetzt');
    await page.keyboard.press('ArrowDown');
    await expect(row).not.toContainText('jetzt');
    await expect(page.locator('.timer li.focus')).toContainText(/Pull-up|Plank/);
  });
