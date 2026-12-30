// Übungen und Muster pausieren (E-286), Sätze aus docs/spezifikation/profil.md, „Pausieren“.
import { expect, type Page, test } from './test';

/** Mo 28. Dezember 2026, zu Beginn der Woche. */
const MONDAY = new Date('2026-12-28T10:00:00');
const paused = (page: Page) => page.getByRole('dialog', { name: 'Pausiert', exact: true });
const row = (page: Page, name: string) => paused(page).getByRole('listitem').filter({ hasText: name });
const undoBar = (page: Page) => page.getByRole('button', { name: 'Rückgängig', exact: true });

async function openOverview(page: Page) {
  await page.goto('./#/profil');
  await page.getByRole('button', { name: /^Pausiert/ }).click();
  await expect(paused(page)).toBeVisible();
}
async function pausePattern(page: Page, name: string, length: string | RegExp) {
  await paused(page).getByRole('button', { name, exact: true }).click();
  await page
    .getByRole('dialog', { name: `${name} pausieren` })
    .getByRole('radio', { name: length })
    .click();
  await expect(row(page, name)).toBeVisible();
}
async function closeSheet(page: Page) {
  await page.keyboard.press('Escape');
  await expect(page.locator('.sheet')).toHaveCount(0);
}

test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: MONDAY });
});

test('Übung im Steckbrief: ein Tipp auf die Dauer genügt, oben steht es, Rückgängig und Aktivieren', async ({ page }) => {
  await page.goto('./#/bibliothek/uebung/kb-swing');
  const status = page.getByRole('region', { name: 'Pausiert' });
  await page.getByRole('button', { name: 'Pausieren', exact: true }).click();
  await page.getByRole('radio', { name: '2 Wochen bis So 10. Jan' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(status).toContainText('bis 10. Jan · noch 14 Tage');
  await expect(page.getByRole('button', { name: 'Pausieren', exact: true })).toHaveCount(0);
  await expect(page.getByText('KB Swing pausiert')).toBeVisible();
  await undoBar(page).click();
  await expect(status).toHaveCount(0);

  await page.getByRole('button', { name: 'Pausieren', exact: true }).click();
  await page.getByRole('radio', { name: /^Ohne Enddatum/ }).click();
  await expect(status).toContainText('seit 28. Dez · ohne Enddatum');
  await page.reload();
  await expect(status).toContainText('seit 28. Dez');
  await status.getByRole('button', { name: /^Pausiert/ }).click();
  const sheet = page.getByRole('dialog', { name: 'KB Swing ist pausiert' });
  await expect(sheet.getByRole('radio', { name: /^Ohne Enddatum/ })).toBeChecked();
  await sheet.getByRole('button', { name: 'Aktivieren' }).click();
  await expect(status).toHaveCount(0);
  await expect(page.getByText('KB Swing wieder aktiv')).toBeVisible();
});

test('Eigenes Datum: letzter pausierter Tag, Vergangenes gesperrt', async ({ page }) => {
  await page.clock.setSystemTime(new Date('2026-12-30T10:00:00'));
  await page.goto('./#/bibliothek/uebung/kb-swing');
  await page.getByRole('button', { name: 'Pausieren', exact: true }).click();
  await page.getByRole('radio', { name: 'Eigenes Datum' }).click();
  const sheet = page.getByRole('dialog', { name: 'Pausieren bis einschließlich' });
  await expect(sheet.getByRole('heading', { name: 'Dezember – Januar' })).toBeVisible();
  await expect(sheet.getByRole('button', { name: '29 Dez' })).toBeDisabled();
  await expect(sheet.getByRole('button', { name: 'Früher' })).toBeDisabled();
  await sheet.getByRole('button', { name: '1 Jan', exact: true }).click();
  await expect(page.locator('.sheet')).toHaveCount(0);
  await expect(page.getByRole('region', { name: 'Pausiert' })).toContainText('bis 1. Jan · noch 3 Tage');
});

test('Übersicht: Muster pausieren, aktivieren und rückgängig machen; der Steckbrief nennt das Muster', async ({ page }) => {
  await openOverview(page);
  await expect(paused(page)).toContainText('Antippen pausiert ein Muster.');
  await pausePattern(page, 'Push V', /^2 Wochen/);
  await expect(row(page, 'Push V')).toContainText('bis 10. Jan · noch 14 Tage');
  await row(page, 'Push V')
    .getByRole('button', { name: /^Push V bis/ })
    .click();
  const length = page.getByRole('dialog', { name: 'Push V ist pausiert' });
  await expect(length.getByRole('button', { name: 'Aktivieren' })).toHaveCount(0);
  await length.getByRole('radio', { name: /^4 Wochen/ }).click();
  await expect(row(page, 'Push V')).toContainText('bis 24. Jan');
  await row(page, 'Push V')
    .getByRole('button', { name: /^Push V bis/ })
    .click();
  await length.getByRole('radio', { name: /^2 Wochen/ }).click();
  await expect(paused(page).getByRole('button', { name: 'Push V', exact: true })).toHaveCount(0);
  await row(page, 'Push V').getByRole('button', { name: 'Push V aktivieren' }).click();
  await expect(row(page, 'Push V')).toContainText('wieder aktiv');
  await row(page, 'Push V').getByRole('button', { name: 'Rückgängig: Push V' }).click();
  await expect(row(page, 'Push V')).toContainText('bis 10. Jan');
  await closeSheet(page);
  await expect(page.getByRole('button', { name: /^Pausiert/ })).toContainText('1 Muster');

  await page.goto('./#/bibliothek/uebung/dip');
  await page.getByRole('button', { name: /^Push V ist pausiert/ }).click();
  await expect(row(page, 'Push V')).toBeVisible();
  await row(page, 'Push V').getByRole('button', { name: 'Push V aktivieren' }).click();
  await closeSheet(page);
  await expect(page.getByRole('region', { name: 'Pausiert' })).toHaveCount(0);
});

test('Übungsliste: Pausiertes steht unten mit Grund und lässt sich im Editor trotzdem einfügen', async ({ page }) => {
  await openOverview(page);
  await pausePattern(page, 'Push V', /^2 Wochen/);
  await closeSheet(page);
  await page.goto('./#/bibliothek/uebungen');
  await page.getByRole('searchbox', { name: 'Übung suchen' }).fill('dip');
  await expect(page.getByRole('list', { name: /^Pausiert · / }).getByRole('button', { name: /^Dip / })).toContainText(
    'über Push V, bis 10. Jan',
  );
  await page.goto('./#/bibliothek/workouts');
  await page.getByRole('button', { name: 'Neues Workout' }).click();
  await page.getByRole('button', { name: 'Übung', exact: true }).first().click();
  const sheet = page.getByRole('dialog', { name: 'Übung hinzufügen' });
  await sheet.getByRole('searchbox').fill('dip');
  await sheet
    .getByRole('list', { name: /^Pausiert · / })
    .getByRole('button', { name: /^Dip / })
    .click();
  await expect(sheet.getByRole('status')).toContainText('Dip');
});

test('Wochenziele: Push fällt erst weg, wenn beide Richtungen pausiert sind, und führt zur Übersicht', async ({ page }) => {
  await openOverview(page);
  await pausePattern(page, 'Push V', /^2 Wochen/);
  await closeSheet(page);
  await page.goto('./#/kalender/2026-12-28/ziele');
  const push = (week: number) => page.getByRole('button', { name: new RegExp(`^Push, Woche ${week}: `) });
  await page.getByRole('button', { name: 'Push', exact: true }).click();
  await page.getByRole('button', { name: '2', exact: true }).click();
  await page.getByRole('button', { name: 'nur Push H, Push V ist pausiert' }).click();
  await pausePattern(page, 'Push H', /^1 Woche/);
  await closeSheet(page);
  await expect(push(53)).toHaveAccessibleName('Push, Woche 53: pausiert');
  // Es gilt der frühere Tag, denn ab dann ist Push H wieder dran.
  await expect(page.getByRole('button', { name: /^pausiert bis 3\. Jan/ })).toBeVisible();
  // Die Eingabe ändert nur, was nicht pausiert ist.
  await page.getByRole('button', { name: '3', exact: true }).click();
  await expect(push(1)).toHaveText('3');
  await push(53).click();
  await expect(page.getByRole('button', { name: 'Push mehr' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByRole('button', { name: /^Push pausiert/ })).toBeVisible();

  // Eine Woche später gilt nur noch die Pause von Push V. Aktiviert, ist das eingetragene Ziel wieder da.
  await page.goto('./#/kalender/2026-12-28/ziele');
  await push(53).click();
  await page.getByRole('button', { name: /^pausiert/ }).click();
  await row(page, 'Push H').getByRole('button', { name: 'Push H aktivieren' }).click();
  await closeSheet(page);
  await expect(push(53)).toHaveText('2');
  await page.goto('./#/kalender/2026-12-28');
  await expect(page.getByRole('button', { name: /^Push/ })).toContainText('fehlt 2');
});

test('Vorschläge ohne Pausiertes, das Briefing nennt den Grund', async ({ page }) => {
  await openOverview(page);
  for (const name of ['Squat', 'Lunge', 'Hinge', 'Push H', 'Push V', 'Pull H', 'Pull V', 'Core', 'Carry', 'Gait', 'Jump'])
    await pausePattern(page, name, /^Ohne Enddatum/);
  await expect(paused(page)).not.toContainText('Noch eins pausieren:');
  await closeSheet(page);
  await page.goto('./#/heute');
  await expect(page.getByText('Kein Workout passt zu Ort, Dauer und dem, was pausiert ist.')).toBeVisible();
  await page.goto('./#/start/std-fran');
  await expect(page.getByRole('note').filter({ hasText: 'Squat ist pausiert seit 28. Dez: Thruster' })).toBeVisible();
});

test('Heute sagt Bescheid, wenn eine Pause abgelaufen ist, und fragt nach vier Wochen einmal', async ({ page }) => {
  await openOverview(page);
  await pausePattern(page, 'Push V', /^1 Woche/);
  await pausePattern(page, 'Core', /^Ohne Enddatum/);
  await closeSheet(page);
  await page.clock.setSystemTime(new Date('2027-01-04T10:00:00'));
  await page.goto('./#/heute');
  await page.reload();
  const card = page.getByRole('region', { name: 'Pausiert' });
  await expect(card).toContainText('Push V ist wieder aktiv.');
  await card.getByRole('button', { name: 'OK' }).click();
  await expect(card).toHaveCount(0);

  await page.clock.setSystemTime(new Date('2027-01-25T10:00:00'));
  await page.reload();
  await expect(card).toContainText('Core noch pausieren?');
  await expect(card).toContainText('Pausiert seit 28. Dez, ohne Enddatum.');
  await card.getByRole('button', { name: 'Aktivieren' }).click();
  await expect(card).toHaveCount(0);
  await undoBar(page).click();
  await card.getByRole('button', { name: 'Weiter pausieren' }).click();
  await expect(card).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Heute', exact: true })).toBeVisible();
  await expect(card).toHaveCount(0);
});

test('Die Wahl der Dauer sagt, was mit dem Wochenziel wird (B-259)', async ({ page }) => {
  await openOverview(page);
  const length = (name: string) => page.getByRole('dialog', { name: `${name} pausieren` });
  await paused(page).getByRole('button', { name: 'Squat', exact: true }).click();
  await expect(length('Squat')).toContainText('Das Wochenziel entfällt, wenn die Pause bis Sonntag reicht.');
  await page.keyboard.press('Escape');
  await paused(page).getByRole('button', { name: 'Push V', exact: true }).click();
  await expect(length('Push V')).toContainText('Das Wochenziel für Push bleibt und gilt für Push H.');
  await page.keyboard.press('Escape');
  await pausePattern(page, 'Push H', /^2 Wochen/);
  await paused(page).getByRole('button', { name: 'Push V', exact: true }).click();
  await expect(length('Push V')).toContainText('Das Wochenziel entfällt, wenn die Pause bis Sonntag reicht.');
});

test('Ist das Muster noch pausiert, heißt die Übung nirgends „wieder aktiv“ (B-258)', async ({ page }) => {
  await page.goto('./#/bibliothek/uebung/kb-swing');
  const pauseSwing = async () => {
    await page.getByRole('button', { name: 'Pausieren', exact: true }).click();
    await page.getByRole('radio', { name: /^1 Woche/ }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
  };
  await pauseSwing();
  await openOverview(page);
  await pausePattern(page, 'Hinge', /^2 Wochen/);
  await row(page, 'KB Swing').getByRole('button', { name: 'KB Swing aktivieren' }).click();
  await expect(row(page, 'KB Swing')).toContainText('noch über Hinge pausiert');
  await closeSheet(page);

  await page.goto('./#/bibliothek/uebung/kb-swing');
  await pauseSwing();
  const status = page.getByRole('region', { name: 'Pausiert' });
  await status.getByRole('button', { name: 'Aktivieren' }).click();
  await expect(page.getByText('KB Swing noch über Hinge pausiert')).toBeVisible();
  await expect(status).toContainText('Hinge ist pausiert');
  await pauseSwing();

  // Die eigene Pause ist um, die von Hinge läuft noch eine Woche.
  await page.clock.setSystemTime(new Date('2027-01-04T10:00:00'));
  await page.goto('./#/heute');
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Was passt heute?' })).toBeVisible();
  const card = page.getByRole('region', { name: 'Pausiert' });
  await expect(card).toHaveCount(0);
  await page.clock.setSystemTime(new Date('2027-01-11T10:00:00'));
  await page.reload();
  await expect(card).toContainText('Hinge und KB Swing sind wieder aktiv.');
});

test('Lässt sich nichts speichern, steht der Fehler im Steckbrief (P-19)', async ({ page }) => {
  await page.goto('./#/bibliothek/uebung/kb-swing');
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new Error('voll');
    };
  });
  await page.getByRole('button', { name: 'Pausieren', exact: true }).click();
  await page.getByRole('radio', { name: /^1 Woche/ }).click();
  await expect(page.getByRole('alert')).toContainText('Speichern ging nicht:');
});
