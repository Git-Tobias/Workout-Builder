import { expect, type Page, test } from './test';

// Fragezeichen mit Erklärung (E-269), Sätze aus docs/spezifikation/README.md „Fragezeichen“.
const DAY = '2026-12-25';

const ask = async (page: Page, title: string) => {
  await page.getByRole('button', { name: `Erklärung: ${title}`, exact: true }).click();
  return page.getByRole('dialog', { name: title, exact: true }).last();
};
const close = async (page: Page) => {
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
};

test('Ziel-RPE im Editor: Zurück schließt nur die Erklärung, die Eingabe bleibt', async ({ page }) => {
  await page.goto('./#/bibliothek/workouts');
  await page.getByRole('button', { name: 'Neues Workout' }).click();
  await page.getByRole('button', { name: 'Als Text' }).click();
  const text = page.getByRole('dialog', { name: 'Workout als Text' });
  await text.getByRole('textbox').fill('# Zug\n3 Runden For Time\n- 10x Pull-up\n- 400m Run');
  await text.getByRole('button', { name: 'Übernehmen' }).click();

  await page.getByRole('button', { name: /^\d+ Pull-up/ }).click();
  const entry = page.getByRole('dialog', { name: 'Pull-up' });
  await entry.getByRole('radio', { name: 'RPE 8' }).click();
  const help = await ask(page, 'Ziel-RPE');
  await expect(help.getByRole('listitem')).toHaveText([
    /^6.*noch 4 Wdh$/,
    /^7.*noch 3 Wdh$/,
    /^8.*noch 2 Wdh$/,
    /^9.*noch 1 Wdh$/,
    /^10.*keine mehr$/,
  ]);
  await page.goBack();
  await expect(help).toHaveCount(0);
  await expect(entry.getByRole('radio', { name: 'RPE 8' })).toBeChecked();
  await entry.getByRole('button', { name: 'Fertig' }).click();

  // Ohne Wdh gibt es keine Wdh in Reserve.
  await page.getByRole('button', { name: /^\d+ Run/ }).click();
  const run = await ask(page, 'Ziel-RPE');
  await expect(run.getByRole('listitem').first()).toContainText('ganze Sätze');
  await expect(run).not.toContainText('Wdh');
});

test('Steckbrief: Das Fragezeichen erklärt nur, was die Karte zeigt', async ({ page }) => {
  await page.goto('./#/bibliothek/uebung/kb-swing');
  let help = await ask(page, 'Last');
  await expect(help.getByRole('term')).toHaveText(['1RM']);
  await expect(help).toContainText('Vorschlag aus 1RM 100 kg');
  await close(page);
  await page.goto('./#/bibliothek/uebung/pull-up');
  help = await ask(page, 'Last');
  await expect(help.getByRole('term')).toHaveText(['Zusatz', 'Körperanteil', '1RM']);
  await expect(help).toContainText('90 kg');
  await close(page);
  // Am Ergometer gibt es nur das Tempo.
  await page.goto('./#/bibliothek/uebung/row');
  await expect(page.getByRole('heading', { name: 'Tempo' })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Erklärung/ })).toHaveCount(0);
});

test('Bewegungsmuster: Fragezeichen im Blatt', async ({ page }) => {
  await page.goto('./#/bibliothek/uebung/pull-up/bearbeiten');
  await page.getByRole('button', { name: /^Bewegungsmuster/ }).click();
  const help = await ask(page, 'Bewegungsmuster');
  await expect(help.getByRole('listitem')).toHaveText([
    /^Push H.*nach vorn/,
    /^Push V.*am Körper entlang/,
    /^Pull H.*von vorn heran/,
    /^Pull V.*am Körper entlang/,
  ]);
});

test('Kategorien im Filter: jede erklärt, auch gesperrte, und die Wahl bleibt (E-319)', async ({ page }) => {
  const sheet = page.getByRole('dialog', { name: 'Filter' });
  const group = sheet.getByRole('group', { name: 'Kategorie' });
  await page.goto('./#/bibliothek/workouts');
  await page.getByRole('button', { name: 'Filter', exact: true }).click();
  await expect(group.getByRole('button', { name: 'Strength' })).toBeDisabled();
  await group.getByRole('button', { name: 'Hybrid' }).click();
  let help = await ask(page, 'Kategorie');
  await expect(help.getByRole('term')).toHaveText(['Hybrid', 'Ausdauer', 'Power', 'Strength', 'Bodyweight']);
  await expect(help).toContainText('höchstens 8 Wdh je Satz');
  await expect(help).toContainText('höchstens 6 Wdh je Satz und Pause dazwischen');
  await page.goBack();
  await expect(help).toHaveCount(0);
  await expect(group.getByRole('button', { name: 'Hybrid' })).toHaveAttribute('aria-pressed', 'true');
  await close(page);

  // „Ohne Sprünge“ gibt es nur im Filter, nicht beim Bearbeiten.
  const own = ['Warm-up', 'Mobility', 'Skill', 'Explosiv', 'Grip'];
  await page.goto('./#/bibliothek/uebungen');
  await page.getByRole('button', { name: 'Filter', exact: true }).click();
  help = await ask(page, 'Kategorie');
  await expect(help.getByRole('term')).toHaveText([...own, 'Ohne Sprünge']);
  await page.goBack();
  await expect(help).toHaveCount(0);
  await close(page);
  await page.goto('./#/bibliothek/uebung/pull-up/bearbeiten');
  help = await ask(page, 'Kategorie');
  await expect(help.getByRole('term')).toHaveText(own);
});

test('Belastung, Gesamt-RPE und Schätzung mit Testdaten', async ({ page }) => {
  await page.clock.install({ time: new Date(`${DAY}T10:00:00`) });
  await page.goto('./#/profil');
  await page.getByRole('button', { name: 'Testdaten laden' }).click();
  await expect(page.getByText('Geladen am 25. Dez.')).toBeVisible();

  for (const view of ['', '/planen']) {
    await page.goto(`./#/kalender/${DAY}${view}`);
    const help = await ask(page, 'Belastung');
    await expect(help).toContainText('160');
    await expect(help).toContainText('dein Schnitt');
    await close(page);
  }
  // Im Fortschritt nur, solange Belastung gewählt ist.
  await page.goto(`./#/kalender/${DAY}/fortschritt`);
  await expect(page.getByRole('radiogroup', { name: 'Diagramm' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Erklärung: Belastung' })).toHaveCount(0);
  await page
    .getByRole('radiogroup', { name: 'Diagramm' })
    .getByRole('radio', { name: /Belastung/ })
    .click();
  await expect(await ask(page, 'Belastung')).toContainText('160');
  await close(page);

  await page.goto(`./#/kalender/${DAY}/nachtragen`);
  const rpe = await ask(page, 'Gesamt-RPE');
  // Ohne Warm-up oder Cool-down nur die Stufen der Gesamt-RPE (E-280).
  await expect(rpe.getByRole('listitem')).toHaveCount(6);
  await expect(rpe.getByRole('listitem').first()).toHaveText(/^≤5.*mühelos unterhalten$/);
  await close(page);

  await page.goto('./#/start/test-w-karussell');
  await expect(await ask(page, 'So schätzt die App')).toContainText(/zurzeit \d+\s%/);
  await close(page);
  // Steht alles fest, gibt es nichts zu erklären.
  await page.goto('./#/start/test-w-uhr');
  await expect(page.getByText('Timer 19 min', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Erklärung/ })).toHaveCount(0);
});
