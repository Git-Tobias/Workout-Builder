import { expect, type Page, test } from './test';

const choose = (page: Page, group: string, option: string) =>
  page.getByRole('radiogroup', { name: group }).getByRole('radio', { name: option, exact: true }).click();
const chosen = (page: Page, group: string) => page.getByRole('radiogroup', { name: group }).getByRole('radio', { checked: true });
const background = (page: Page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
const LIGHT = 'rgb(244, 244, 240)';
const DARK = 'rgb(15, 16, 18)';

/** Merkt sich die Lautstärke jedes Tons, den die App spielt. */
async function recordTones(page: Page) {
  await page.addInitScript(() => {
    const peaks: number[] = [];
    Object.assign(window, { peaks });
    const ramp = AudioParam.prototype.linearRampToValueAtTime;
    AudioParam.prototype.linearRampToValueAtTime = function (value: number, at: number) {
      if (value > 0) peaks.push(Math.round(value * 100) / 100);
      return ramp.call(this, value, at);
    };
  });
}
const tones = (page: Page) => page.evaluate(() => (window as unknown as { peaks: number[] }).peaks);

test('Darstellung: „System“ folgt dem System, die Wahl gilt sofort und nach dem Neuladen (E-199)', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('./#/profil');
  await expect(chosen(page, 'Darstellung')).toHaveText('System');
  await expect(page.getByText('Wie am Handy oder PC eingestellt.')).toBeVisible();
  expect(await background(page)).toBe(LIGHT);
  await page.emulateMedia({ colorScheme: 'dark' });
  expect(await background(page)).toBe(DARK);

  await choose(page, 'Darstellung', 'Hell');
  expect(await background(page)).toBe(LIGHT);
  await expect(page.getByText('Wie am Handy oder PC eingestellt.')).toHaveCount(0);

  await page.emulateMedia({ colorScheme: 'light' });
  await choose(page, 'Darstellung', 'Dunkel');
  expect(await background(page)).toBe(DARK);
  await page.reload();
  await expect(chosen(page, 'Darstellung')).toHaveText('Dunkel');
  expect(await background(page)).toBe(DARK);
});

test('Klänge: Probeton je Stufe, Aus ist still, im Timer unter „Mehr“ (E-199)', async ({ page }) => {
  await recordTones(page);
  await page.clock.install();
  await page.goto('./#/profil');
  await choose(page, 'Klänge', 'Laut');
  await expect.poll(() => tones(page)).toEqual([0.75]);
  await choose(page, 'Klänge', 'Leise');
  await expect.poll(() => tones(page)).toEqual([0.75, 0.08]);
  await choose(page, 'Klänge', 'Aus');

  await page.goto('./#/start');
  await page.getByText('Fran', { exact: true }).click();
  await page.getByRole('button', { name: 'Starten', exact: true }).click();
  for (let i = 0; i < 12; i++) await page.clock.runFor(1000);
  expect(await tones(page)).toHaveLength(2);

  // Im Timer wieder an: das Menü bleibt offen, es gibt keinen Probeton, der nächste Ton ist zu hören.
  await page.getByRole('button', { name: 'Mehr' }).click();
  await expect(chosen(page, 'Klänge')).toHaveText('Aus');
  await choose(page, 'Klänge', 'Normal');
  expect(await tones(page)).toHaveLength(2);
  await page.getByRole('button', { name: 'Workout beenden' }).click();
  await expect.poll(async () => (await tones(page)).at(-1)).toBe(0.25);
});

test('Endspurt: Hörprobe beim Einschalten, abschaltbar, klopft im Timer 10 Sekunden vor Ende (E-201)', async ({ page }) => {
  test.slow(); // Zweimal 20 Minuten Uhr dauern auf einem langsamen Rechner über 30 s.
  await recordTones(page);
  await page.clock.install();
  await page.goto('./#/profil');
  const push = page.getByRole('switch', { name: /^Endspurt/ });
  await expect(push).toBeChecked();
  await push.click();
  expect(await tones(page)).toEqual([]);

  // Cindy: AMRAP über 20 Minuten.
  const start = async () => {
    await page.goto('./#/start');
    await page.getByText('Cindy', { exact: true }).click();
    await page.getByRole('button', { name: 'Starten', exact: true }).click();
    await page.clock.runFor(10_000 + 19 * 60_000 + 45_000);
    const before = (await tones(page)).length;
    await page.clock.runFor(7_000);
    return (await tones(page)).length - before;
  };
  const stop = async () => {
    await page.getByRole('button', { name: 'Mehr' }).click();
    await page.getByRole('button', { name: 'Workout beenden' }).click();
    await page.getByRole('button', { name: 'Verwerfen' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Verwerfen' }).click();
    await expect(page.getByRole('navigation')).toBeVisible();
  };
  expect(await start()).toBe(0);
  await stop();

  await page.goto('./#/profil');
  await expect(push).not.toBeChecked();
  const before = (await tones(page)).length;
  await push.click();
  await expect.poll(async () => (await tones(page)).length - before).toBe(3);
  expect(await start()).toBe(3);
  await stop();

  await page.goto('./#/profil');
  await choose(page, 'Klänge', 'Aus');
  await expect(page.getByText('Die Klänge sind aus.')).toBeVisible();
});

test('Rundentipp ist zu hören, „Runde zurück“ nur zu spüren (E-342, B-339)', async ({ page }, info) => {
  await recordTones(page);
  await recordVibration(page);
  await page.clock.install();
  /** Töne und Impulse, die ein Tipp auslöst. */
  const tap = async (name: string) => {
    const before = [(await tones(page)).length, (await buzzes(page)).length] as const;
    await page.getByRole('button', { name, exact: true }).click();
    return { tones: (await tones(page)).length - before[0], buzzes: (await buzzes(page)).slice(before[1]) };
  };
  const undone = { tones: 0, buzzes: info.project.name === 'pc' ? [] : [30] };
  const start = async (name: string) => {
    await page.goto('./#/start');
    await page.getByText(name, { exact: true }).click();
    await page.getByRole('button', { name: 'Starten', exact: true }).click();
    await page.clock.runFor(20_000);
  };
  // AMRAP: jede Runde der eine Startton, auch die nächste nach dem Zurücknehmen.
  await start('Cindy');
  expect((await tap('Runde +1')).tones).toBe(1);
  // Doppelt getippt: Der zweite zählt nicht und gibt kein Zeichen.
  expect(await tap('Runde +1')).toEqual({ tones: 0, buzzes: [] });
  await page.clock.runFor(1_000);
  expect((await tap('Runde +1')).tones).toBe(1);
  expect(await tap('Runde zurück')).toEqual(undone);
  await expect(page.getByText('Runde 2', { exact: true })).toBeVisible();
  expect((await tap('Runde +1')).tones).toBe(1);
  await page.getByRole('button', { name: 'Mehr' }).click();
  await page.getByRole('button', { name: 'Workout beenden' }).click();
  await page.getByRole('button', { name: 'Verwerfen' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Verwerfen' }).click();
  await expect(page.getByRole('navigation')).toBeVisible();

  // For Time: Zurück ist auch hier still.
  await start('Fran');
  expect((await tap('Runde fertig → 15')).tones).toBe(1);
  expect(await tap('Runde zurück')).toEqual(undone);
  await expect(page.getByRole('button', { name: 'Runde fertig → 15' })).toBeVisible();
});

test('Kalender öffnet mit Monat oder Planen (E-095, E-199)', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 17, 12));
  await page.goto('./#/profil');
  const tab = page.getByRole('navigation').getByRole('button', { name: 'Kalender' });
  await expect(chosen(page, 'Kalender öffnet mit')).toHaveText('Woche');
  await choose(page, 'Kalender öffnet mit', 'Monat');
  await tab.click();
  await expect(page).toHaveURL(/#\/kalender\/2026-12-17\/monat$/);

  await page.getByRole('navigation').getByRole('button', { name: 'Profil' }).click();
  await choose(page, 'Kalender öffnet mit', 'Planen');
  await tab.click();
  await expect(page).toHaveURL(/#\/kalender\/2026-12-17\/planen$/);
  // Fertig führt in die Woche, auch nach dem Neuladen (B-129); Zurück von dort und aus Planen zu Heute (P-13, E-223).
  await page.reload();
  await page.getByRole('button', { name: 'Fertig' }).click();
  await expect(page).toHaveURL(/#\/kalender\/2026-12-17$/);
  await page.goBack();
  await expect(page).toHaveURL(/#\/heute$/);
  await tab.click();
  await page.getByRole('button', { name: 'Zurück' }).click();
  await expect(page).toHaveURL(/#\/heute$/);

  // Links nennen ihr Ziel und führen weiter dorthin: Woche planen von Heute kommt nach Heute zurück.
  await page.goto('./#/heute');
  await page.getByRole('button', { name: 'Woche planen' }).click();
  await page.getByRole('button', { name: 'Fertig' }).click();
  await expect(page).toHaveURL(/#\/heute$/);
});

test('Lässt sich nichts speichern, steht der Fehler an der Einstellung (P-19)', async ({ page }) => {
  await page.goto('./#/profil');
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new Error('voll');
    };
  });
  await choose(page, 'Darstellung', 'Dunkel');
  await expect(page.getByRole('alert')).toContainText('voll');
  expect(await background(page)).toBe(DARK);
});

test('Profil: jedes Wort passt bei 360 px in sein Feld (P-12)', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('./#/profil');
  // Gewählt ist fett und damit am breitesten.
  for (const radio of await page.getByRole('radio').all()) {
    await radio.click();
    expect(await radio.evaluate((e) => e.scrollWidth - e.clientWidth), await radio.innerText()).toBe(0);
  }
});

test('Vorlauf und Vorbereitung gelten ab dem nächsten Start (E-200)', async ({ page }) => {
  await page.clock.install();
  await page.goto('./#/profil');
  const leadIn = page.getByRole('group', { name: 'Vorlauf' });
  const prep = page.getByRole('group', { name: 'Vorbereitung' });
  await expect(leadIn.getByRole('textbox')).toHaveValue('10');
  await expect(prep.getByRole('textbox')).toHaveValue('3');
  await leadIn.getByRole('button', { name: /mehr/ }).click();
  await leadIn.getByRole('button', { name: /mehr/ }).click();
  await expect(leadIn.getByRole('textbox')).toHaveValue('20');
  await prep.getByRole('textbox').fill('99');
  await prep.getByRole('textbox').blur();
  await expect(prep.getByRole('textbox')).toHaveValue('10');
  await page.reload();
  await expect(leadIn.getByRole('textbox')).toHaveValue('20');
  await expect(prep.getByRole('textbox')).toHaveValue('10');

  const start = async () => {
    await page.goto('./#/start');
    await page.getByText('Fran', { exact: true }).click();
    await page.getByRole('button', { name: 'Starten', exact: true }).click();
  };
  await start();
  await page.clock.runFor(15_000);
  await expect(page.getByText('Gleich geht’s los')).toBeVisible();
  await page.clock.runFor(6_000);
  await expect(page.getByText('Runde 1 von 3')).toBeVisible();
  await page.getByRole('button', { name: 'Mehr' }).click();
  await page.getByRole('button', { name: 'Workout beenden' }).click();
  await page.getByRole('button', { name: 'Verwerfen' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Verwerfen' }).click();
  await expect(page.getByRole('navigation')).toBeVisible();

  // 0 = ohne Vorlauf: Das Workout läuft sofort.
  await page.goto('./#/profil');
  await leadIn.getByRole('textbox').fill('0');
  await leadIn.getByRole('textbox').blur();
  await start();
  await expect(page.getByText('Runde 1 von 3')).toBeVisible();
});

test('Neue Workouts beginnen immer ohne Ort, auch wenn es Orte gibt (E-271)', async ({ page }) => {
  await page.goto('./#/profil/orte');
  await page.getByRole('button', { name: 'Ort anlegen' }).click();
  await page.getByRole('dialog').getByRole('textbox').fill('Home Gym');
  await page.getByRole('dialog').getByRole('button', { name: 'Übernehmen' }).click();
  await expect(page.getByRole('heading', { name: 'Home Gym', level: 1 })).toBeVisible();

  await page.goto('./#/profil');
  await expect(page.getByRole('heading', { level: 2 })).toHaveText(['Training', 'Vorschläge', 'Timer', 'App', 'Testdaten']);
  await expect(page.getByRole('button', { name: /^Orte und Equipment/ })).toContainText('1 Ort');
  await expect(page.getByText('Ort für neue Workouts')).toHaveCount(0);

  await page.goto('./#/bibliothek/workouts');
  await page.getByRole('button', { name: 'Neues Workout' }).click();
  const chip = page.getByRole('button', { name: 'kein Ort', exact: true });
  await expect(chip).toBeVisible();
  await chip.click();
  await page
    .getByRole('dialog')
    .getByRole('radio', { name: /^Home Gym/ })
    .click();
  await expect(page.getByRole('button', { name: 'Home Gym', exact: true })).toBeVisible();
});

/** Merkt sich jede Vibration als Gesamtdauer in Millisekunden. */
const recordVibration = (page: Page) =>
  page.addInitScript(() => {
    const buzzes: number[] = [];
    Object.assign(window, { buzzes });
    navigator.vibrate = (pattern) => {
      buzzes.push([pattern].flat().reduce((sum: number, ms) => sum + Number(ms), 0));
      return true;
    };
  });
const buzzes = (page: Page) => page.evaluate(() => (window as unknown as { buzzes: number[] }).buzzes);

test('Vibration: Probe beim Einschalten, im Timer bei Start, Tipp und Ende, abschaltbar (E-224)', async ({ page }, info) => {
  test.skip(info.project.name === 'pc', 'Der PC vibriert nicht');
  await recordVibration(page);
  await page.clock.install();
  await page.goto('./#/profil');
  const vibration = page.getByRole('switch', { name: /^Vibration/ });
  await expect(vibration).toBeChecked();
  await vibration.click();
  expect(await buzzes(page)).toEqual([]);
  await vibration.click();
  expect(await buzzes(page)).toHaveLength(1);

  const start = async () => {
    await page.goto('./#/start');
    await page.getByText('Cindy', { exact: true }).click();
    await page.getByRole('button', { name: 'Starten', exact: true }).click();
    const before = (await buzzes(page)).length;
    await page.clock.runFor(11_000);
    const go = (await buzzes(page)).slice(before);
    await page.getByRole('button', { name: 'Pause', exact: true }).click();
    const tap = (await buzzes(page)).slice(before + go.length);
    await page.clock.runFor(1_000);
    await page.getByRole('button', { name: 'Fortsetzen' }).first().click();
    await page.clock.runFor(1_000);
    const beforeRound = (await buzzes(page)).length;
    await page.getByRole('button', { name: 'Runde +1' }).click();
    const round = (await buzzes(page)).slice(beforeRound);
    const beforeEnd = (await buzzes(page)).length;
    await page.getByRole('button', { name: 'Mehr' }).click();
    await page.getByRole('button', { name: 'Workout beenden' }).click();
    const end = (await buzzes(page)).slice(beforeEnd);
    await page.getByRole('button', { name: 'Verwerfen' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Verwerfen' }).click();
    await expect(page.getByRole('navigation')).toBeVisible();
    return { go, tap, round, end };
  };
  const { go, tap, round, end } = await start();
  expect(go).toHaveLength(1);
  expect(tap).toHaveLength(1);
  expect(tap[0]).toBeLessThan(go[0] ?? 0);
  // Ein Rundentipp ist so deutlich wie ein Start (E-342).
  expect(round.at(-1)).toBe(go[0]);
  expect(end.at(-1)).toBeGreaterThan(go[0] ?? 0);

  await page.goto('./#/profil');
  await vibration.click();
  expect(await start()).toEqual({ go: [], tap: [], round: [], end: [] });
});

test('Vibration: Am PC gibt es die Einstellung nicht (E-224)', async ({ page }, info) => {
  test.skip(info.project.name !== 'pc', 'Nur ohne Finger');
  await page.goto('./#/profil');
  await expect(page.getByRole('switch', { name: /^Endspurt/ })).toBeVisible();
  await expect(page.getByRole('switch', { name: /^Vibration/ })).toHaveCount(0);
});

test('Pausenanteil: üblich, eigener Wert wirkt auf Zeiten, aus Ergebnissen gelernt (E-266)', async ({ page }) => {
  const row = page.getByRole('button', { name: /^Pausenanteil/ });
  const sheet = page.getByRole('dialog', { name: 'Pausenanteil' });
  /** Geschätzte Dauer von Karen in der Bibliothek. */
  const karen = async () => {
    await page.goto('./#/bibliothek/workouts');
    const item = page.getByRole('button', { name: /^Karen/ });
    await expect(item).toBeVisible();
    return (await item.textContent())?.match(/≈\s(\d+)\smin/)?.[1];
  };
  await page.goto('./#/profil');
  await expect(row).toContainText('40 %, üblich');
  await row.click();
  await expect(sheet.getByText('Noch 3 For Times oder AMRAPs, dann rechnet die App mit deinem Wert.')).toBeVisible();
  await sheet.getByRole('radio', { name: 'Eigener Wert' }).click();
  const share = sheet.getByRole('textbox', { name: 'Anteil in %' });
  await expect(share).toHaveValue('40');
  await share.fill('60');
  await share.press('Enter');
  await sheet.getByRole('button', { name: 'Fertig' }).click();
  await expect(row).toContainText('60 %, eigener Wert');
  expect(await karen()).toBe('14');

  // Mit Verlauf lernt die App selbst; die Testdaten bringen genug mit.
  await page.goto('./#/profil');
  await row.click();
  await sheet.getByRole('radio', { name: 'Aus Ergebnissen' }).click();
  await sheet.getByRole('button', { name: 'Fertig' }).click();
  await expect(row).toContainText('40 %, üblich');
  await page.getByRole('button', { name: 'Testdaten laden' }).click();
  await expect(row).toContainText('aus Ergebnissen');
  await row.click();
  await expect(sheet.getByText('Mittlerer Wert der letzten 10 Ergebnisse:')).toBeVisible();
  await expect(sheet.getByRole('list', { name: 'Ergebnisse' }).getByRole('listitem')).toHaveCount(10);
});
