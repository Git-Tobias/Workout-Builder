import { expect, test } from './test';

test('Arbeitsgewichte im Steckbrief: 1RM, Startwerte, einzeln ändern (M2.3a)', async ({ page }) => {
  await page.goto('./#/bibliothek/uebung/front-squat');
  await expect(page.getByRole('heading', { name: 'Last und Tempo' })).toBeVisible();

  await page.getByRole('button', { name: /^1RM/ }).click();
  const dialog = page.getByRole('dialog', { name: '1RM' });
  await dialog.getByRole('textbox').fill('abc');
  await dialog.getByRole('button', { name: 'Übernehmen' }).click();
  await expect(dialog.getByText('Bitte eine Zahl größer als 0 eingeben.')).toBeVisible();
  await dialog.getByRole('textbox').fill('100');
  await dialog.getByRole('button', { name: 'Übernehmen' }).click();

  // Einmaliger Vorschlag (E-073), danach nicht mehr.
  await expect(page.getByText('85 · 75 · 65 · 52,5 kg')).toBeVisible();
  await page.getByRole('button', { name: 'Übernehmen' }).click();
  await expect(page.getByRole('button', { name: /^Heavy 1–6 Wdh 85 kg/ })).toBeVisible();
  await expect(page.getByText('Startwerte aus dem 1RM')).toHaveCount(0);

  await page.getByRole('button', { name: /^Moderate .* 75 kg/ }).click();
  const m = page.getByRole('dialog', { name: /Moderate/ });
  await m.getByRole('textbox', { name: 'Gewicht' }).fill('77,5');
  await m.getByRole('button', { name: 'Tempo mehr' }).click();
  await m.getByRole('button', { name: 'Übernehmen' }).click();
  // Grundtempo 4,5, Moderate-Vorschlag 4; eins mehr = 4,5 (E-159).
  await expect(page.getByRole('button', { name: /^Moderate .* 77,5 kg 4,5 Wdh\/10 s$/ })).toBeVisible();

  // Ein neues 1RM ändert die Arbeitsgewichte nicht (E-077), und persönliche Werte bieten kein Zurücksetzen an.
  await page.getByRole('button', { name: /^1RM/ }).click();
  await page.getByRole('dialog', { name: '1RM' }).getByRole('textbox').fill('110');
  await page.getByRole('dialog', { name: '1RM' }).getByRole('button', { name: 'Übernehmen' }).click();
  await expect(page.getByRole('button', { name: /^Heavy 1–6 Wdh 85 kg/ })).toBeVisible();
  await page.getByRole('button', { name: 'Bearbeiten' }).click();
  await expect(page.getByLabel(/^Hinweis/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Auf Standard zurücksetzen' })).toHaveCount(0);
});

test('Ein 1RM älter als 12 Wochen sagt das; denselben Wert übernehmen bestätigt es (E-109, E-258)', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-09-17T12:00:00+02:00') });
  await page.goto('./#/bibliothek/uebung/front-squat');
  const row = page.getByRole('button', { name: /^1RM/ });
  const sheet = page.getByRole('dialog', { name: '1RM' });
  await row.click();
  await sheet.getByRole('textbox').fill('100');
  await sheet.getByRole('button', { name: 'Übernehmen' }).click();
  await expect(row).toHaveText(/^1RM ?17\. Sept? ?100 kg$/);

  await page.clock.setSystemTime(new Date('2026-12-11T12:00:00+01:00'));
  await page.reload();
  await expect(row).toContainText('17. Sept · älter als 12 Wochen');
  await row.click();
  await expect(sheet.getByText('Älter als 12 Wochen: neu testen oder mit „Übernehmen“ bestätigen.')).toBeVisible();
  await sheet.getByRole('button', { name: 'Übernehmen' }).click();
  await expect(row).toContainText('11. Dez');
  await expect(row).not.toContainText('älter');
});

test('Körpergewicht: Zusatz, ohne Zusatz nur Tempo (E-157, E-159)', async ({ page }) => {
  await page.goto('./#/bibliothek/uebung/push-up');
  await expect(page.getByRole('heading', { name: 'Push-up', level: 1 })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Last und Tempo' })).toBeVisible();
  const extras = page.getByRole('group', { name: 'Zusatz' });
  await expect(page.getByRole('button', { name: /^Heavy/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^1RM nicht eingetragen/ })).toBeVisible();
  // Ohne Zusatz keine Tabelle, nur ein Tempo je Messart.
  await extras.getByRole('button', { name: 'Weight Vest' }).click();
  await expect(page.getByRole('button', { name: /^Heavy/ })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^Wdh .*6 Wdh\/10 s$/ })).toBeVisible();
  await expect(page.getByText('Mit Arbeitsgewichten')).toHaveCount(0);
});

test('Ergometer: kein Zusatz, ein Tempo je Messart, einzeln änderbar (E-159)', async ({ page }) => {
  await page.goto('./#/bibliothek/uebung/airbike');
  await expect(page.getByRole('heading', { name: 'Tempo', exact: true })).toBeVisible();
  await expect(page.getByRole('group', { name: 'Zusatz' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^Heavy/ })).toHaveCount(0);
  // Pace in der Einheit des Geräts: cal/min und min/1000 m (55 m je 10 s ≈ 3:02).
  await expect(page.getByRole('button', { name: /^Kalorien .*18 cal\/min$/ })).toBeVisible();
  await page.getByRole('button', { name: /^Meter .*3:02 min\/1000 m$/ }).click();
  const sheet = page.getByRole('dialog', { name: 'Tempo' });
  await sheet.getByRole('button', { name: 'Tempo Meter mehr' }).click();
  await sheet.getByRole('button', { name: 'Übernehmen' }).click();
  await expect(page.getByRole('button', { name: /^Meter .*3:05 min\/1000 m$/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Kalorien .*18 cal\/min$/ })).toBeVisible();
});

test('Laufen: Körpergewicht ist der Standard, Bereiche mit schwererer Weste (E-174)', async ({ page }) => {
  await page.goto('./#/profil');
  await page.getByRole('button', { name: /Körpergewicht/ }).click();
  await page.getByRole('dialog').getByRole('textbox').fill('80');
  await page.getByRole('dialog').getByRole('button', { name: 'Übernehmen' }).click();
  await page.goto('./#/bibliothek/uebung/run');
  await expect(page.getByRole('button', { name: /^(Heavy|Moderate|Light|Volume) BW 4:46 min\/km$/ })).toHaveCount(4);
  // Meter statt Wdh: die Wdh-Bereiche stehen nicht dabei.
  await expect(page.getByText('1–6 Wdh')).toHaveCount(0);
  await page.getByRole('button', { name: /^Heavy/ }).click();
  const sheet = page.getByRole('dialog', { name: 'Heavy', exact: true });
  await sheet.getByRole('radio', { name: '+ Gewicht' }).click();
  await sheet.getByRole('button', { name: 'Übernehmen' }).click();
  // Mit Weste langsamer als ohne (4:46), solange kein eigenes Tempo eingetragen ist.
  await expect(page.getByRole('button', { name: /^Heavy 90 kg BW \+ 10 kg 5:57 min\/km$/ })).toBeVisible();
  // „Nur BW“ ist der Standard und trägt nichts ein.
  await page.getByRole('button', { name: /^Heavy/ }).click();
  await sheet.getByRole('radio', { name: 'Nur BW' }).click();
  await sheet.getByRole('button', { name: 'Übernehmen' }).click();
  await expect(page.getByRole('button', { name: /^Heavy BW / })).toBeVisible();
});

test('Körpergewicht: 1RM als Gesamtlast, Startwerte, entfernen (E-175)', async ({ page }) => {
  await page.goto('./#/bibliothek/uebung/pull-up');
  const row = page.getByRole('button', { name: /^1RM/ });
  const sheet = page.getByRole('dialog', { name: '1RM' });
  // Ohne Körpergewicht lässt sich keine Gesamtlast rechnen.
  await row.click();
  await expect(sheet.getByText(/^Trag dein Körpergewicht im Profil ein/)).toBeVisible();
  await expect(sheet.getByRole('button', { name: 'Übernehmen' })).toHaveCount(0);
  await page.keyboard.press('Escape');

  await page.goto('./#/profil');
  await page.getByRole('button', { name: /Körpergewicht/ }).click();
  await page.getByRole('dialog').getByRole('textbox').fill('80');
  await page.getByRole('dialog').getByRole('button', { name: 'Übernehmen' }).click();
  await page.goto('./#/bibliothek/uebung/pull-up');
  await row.click();
  await sheet.getByRole('radio', { name: '+ Gewicht' }).click();
  for (let i = 0; i < 8; i++) await sheet.getByRole('button', { name: 'Zusatz mehr' }).click();
  await expect(sheet.getByText('= 110 kg gesamt')).toBeVisible();
  await sheet.getByRole('button', { name: 'Übernehmen' }).click();
  await expect(row).toContainText('110 kg');
  await expect(row).toContainText('BW + 30 kg');

  await expect(page.getByText('BW + 12,5 kg · BW + 2,5 kg · BW − 10 kg · BW − 22,5 kg')).toBeVisible();
  await page.getByRole('button', { name: 'Übernehmen' }).click();
  await expect(page.getByRole('button', { name: /^Heavy .*92,5 kg BW \+ 12,5 kg/ })).toBeVisible();
  await expect(page.getByText('Startwerte aus dem 1RM')).toHaveCount(0);

  await row.click();
  await sheet.getByRole('button', { name: 'Entfernen' }).click();
  await expect(row).toContainText('nicht eingetragen');
  await expect(page.getByRole('button', { name: /^Heavy .*92,5 kg/ })).toBeVisible();
});

test('Ohne Wdh kein 1RM: Plank und Run (E-174, E-175)', async ({ page }) => {
  for (const id of ['plank', 'run']) {
    await page.goto(`./#/bibliothek/uebung/${id}`);
    await expect(page.getByRole('button', { name: /^Heavy/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /^1RM/ })).toHaveCount(0);
  }
});

test('Zusatz von Hand bleibt fest, ein Bereich folgt dem Körpergewicht (E-176)', async ({ page }, info) => {
  test.skip(info.project.name === 'pc', 'Am PC steht die Bibliothek daneben; das Blatt Eintrag ist dasselbe.');
  const weigh = async (kg: string) => {
    await page.goto('./#/profil');
    await page.getByRole('button', { name: /Körpergewicht/ }).click();
    await page.getByRole('dialog').getByRole('textbox').fill(kg);
    await page.getByRole('dialog').getByRole('button', { name: 'Übernehmen' }).click();
  };
  await weigh('80');
  await page.goto('./#/bibliothek/uebung/pull-up');
  await page.getByRole('button', { name: /^Heavy/ }).click();
  await page.getByRole('dialog').getByRole('radio', { name: '+ Gewicht' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Übernehmen' }).click();

  await page.goto('./#/bibliothek/workouts');
  await page.getByRole('button', { name: 'Neues Workout' }).click();
  await page.getByRole('textbox', { name: 'Name des Workouts' }).fill('Fest');
  const rows = page.getByRole('button', { name: /^\d+ Pull-up/ });
  const sheet = page.getByRole('dialog', { name: 'Pull-up' });
  for (const i of [0, 1, 2]) {
    await page.getByRole('button', { name: 'Übung', exact: true }).click();
    await page
      .getByRole('dialog', { name: 'Übung hinzufügen' })
      .getByRole('button', { name: /^Pull-up/ })
      .first()
      .click();
    await page.getByRole('dialog', { name: 'Übung hinzufügen' }).getByRole('button', { name: 'Fertig' }).click();
    await rows.nth(i).click();
    // Erst aus dem Bereich, dann direkt gewählt, zuletzt der Bereich mit geändertem Gewicht.
    await sheet.getByRole('button', { name: i === 1 ? 'Weight Vest' : 'Heavy' }).click();
    if (i === 2) await sheet.getByRole('button', { name: 'Zusatzgewicht mehr' }).click();
    await sheet.getByRole('button', { name: 'Fertig' }).click();
  }
  const shown = async (loads: string[]) => {
    for (const [i, text] of loads.entries()) await expect(rows.nth(i)).toContainText(text);
  };
  await shown(['BW + 10 kg', 'BW + 10 kg', 'BW + 12,5 kg']);
  const editor = page.url();
  await weigh('75');
  await page.goto(editor);
  await page.getByRole('button', { name: 'Starten' }).click();
  await expect(page.getByText(/BW \+ [\d,]+ kg/)).toHaveText([/BW \+ 15 kg/, /BW \+ 10 kg/, /BW \+ 12,5 kg/]);
});

test('Arbeitsgewicht nach dem Workout eingetragen: Briefing und Editor zeigen es sofort (E-188, B-120)', async ({ page }) => {
  const setLight = async (kg: string) => {
    await page.goto('./#/bibliothek/uebung/kb-swing');
    await page.getByRole('button', { name: /^Light/ }).click();
    const sheet = page.getByRole('dialog', { name: /Light/ });
    await sheet.getByRole('textbox', { name: 'Gewicht' }).fill(kg);
    await sheet.getByRole('button', { name: 'Übernehmen' }).click();
    await expect(page.getByRole('button', { name: new RegExp(`^Light .*${kg} kg`) })).toBeVisible();
  };
  const swing = page.locator('.wb', { hasText: 'KB Swing' });

  const save = async () => {
    await page.getByRole('button', { name: 'Speichern' }).click();
    await expect(page.getByRole('textbox', { name: 'Name des Workouts' })).toHaveCount(0);
  };

  // Kopie anlegen, bevor es ein Gewicht gibt.
  await page.goto('./#/start/std-humane-burpee');
  await expect(swing).toBeVisible();
  await expect(swing).not.toContainText('kg');
  await page.getByRole('button', { name: 'Anpassen' }).click();
  await expect(page.getByRole('textbox', { name: 'Name des Workouts' })).toHaveValue('Humane Burpee (Kopie)');
  const copy = page.url();
  // Eine unveränderte Kopie verschwindet beim Verlassen (E-190).
  await page.getByRole('textbox', { name: 'Name des Workouts' }).fill('Mein Burpee');
  await expect(page.getByRole('button', { name: /KB Swing/ }).first()).not.toContainText('kg');

  await setLight('16');
  await page.goto('./#/start/std-humane-burpee');
  await expect(swing).toContainText('16 kg');
  await page.goto(copy);
  await expect(page.getByRole('button', { name: /KB Swing.*16 kg/ })).toBeVisible();

  // Gespeichert, danach im Steckbrief geändert: kommt an (E-189).
  await save();
  await setLight('20');
  await page.goto(copy);
  await expect(page.getByRole('button', { name: /KB Swing.*20 kg/ })).toBeVisible();
  // Von Hand geändert bleibt es fest.
  await page.getByRole('button', { name: /KB Swing.*20 kg/ }).click();
  const sheet = page.getByRole('dialog', { name: 'KB Swing' });
  await sheet.getByRole('button', { name: 'Gewicht mehr' }).click();
  await sheet.getByRole('button', { name: 'Fertig' }).click();
  await save();
  await setLight('24');
  await page.goto('./#/bibliothek/workouts');
  await page.getByText('Mein Burpee', { exact: true }).click();
  await expect(swing).toContainText('22,5 kg');
});

test('Name und Hinweis im Steckbrief geändert: vorhandenes Workout zeigt sie (E-189, B-123)', async ({ page }) => {
  await page.goto('./#/bibliothek/uebung/kb-swing');
  await page.getByRole('button', { name: 'Bearbeiten' }).click();
  await page.getByRole('textbox', { name: 'Name', exact: true }).fill('Hip Swing');
  await page.getByRole('button', { name: 'Speichern' }).first().click();
  await expect(page.getByRole('heading', { name: 'Hip Swing', level: 1 })).toBeVisible();
  await page.goto('./#/start/std-humane-burpee');
  await expect(page.locator('.wb', { hasText: 'Hip Swing' })).toBeVisible();
  await expect(page.locator('.wb', { hasText: 'KB Swing' })).toHaveCount(0);
});
