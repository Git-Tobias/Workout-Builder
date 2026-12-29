import { expect, type Page, test } from './test';

// Was von außen kaputt ankommt, darf die App nie leer oder hängend zurücklassen (Gesamtprüfung 24.12.2026).

test('unlesbare oder unmögliche Adressen zeigen eine Seite, keine leere App (B-155)', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('./#/start/%');
  await expect(page.getByText('Dieses Workout gibt es nicht')).toBeVisible();
  // Von Hand geänderte Adresse, ohne die App neu zu laden.
  await page.evaluate(() => {
    location.hash = '#/kalender/9999-12-31/monat';
  });
  await expect(page.getByRole('heading', { level: 1, name: /^Woche \d+$/ })).toBeVisible();
  await page.evaluate(() => {
    location.hash = '#/kalender/2026-13-45/planen';
  });
  await expect(page.getByRole('heading', { level: 1, name: /^Woche \d+$/ })).toBeVisible();
  expect(errors).toEqual([]);
});

test('lässt sich die Datenbank nicht öffnen, steht das oben, statt leere Listen zu zeigen (B-154)', async ({ page }) => {
  await page.addInitScript(() => {
    IDBFactory.prototype.open = () => {
      throw new DOMException('gesperrt', 'InvalidStateError');
    };
  });
  await page.goto('./#/kalender/2026-12-24/verlauf');
  await expect(page.getByRole('alert')).toContainText('nicht laden');
});

test('ein unlesbarer Eintrag fehlt nicht unbemerkt und wird nicht gelöscht (B-158)', async ({ page }) => {
  await page.goto('./#/kalender/2026-12-24/verlauf');
  await expect(page.getByRole('alert')).toHaveCount(0);
  /** Schreibt am Schema vorbei, wie es ein alter oder beschädigter Stand wäre; ohne Wert zählt es nur. */
  const history = (row?: object) =>
    page.evaluate(
      (value) =>
        new Promise<number>((resolve, reject) => {
          const open = indexedDB.open('workout-builder');
          open.onerror = () => reject(open.error);
          open.onsuccess = () => {
            const tx = open.result.transaction('history', 'readwrite');
            const store = tx.objectStore('history');
            if (value) store.put(value);
            const count = store.count();
            tx.oncomplete = () => {
              open.result.close();
              resolve(count.result);
            };
          };
        }),
      row,
    );
  await history({ id: 'kaputt', workoutId: 'w', endedAt: 1 });
  await page.reload();
  await expect(page.getByRole('alert')).toContainText('Verlauf (1)');
  expect(await history()).toBe(1);
});

/** Wie ein voller Speicher; `false` macht wieder Platz. */
const storageFull = (page: Page, full = true) =>
  page.evaluate((full) => {
    const w = window as typeof window & { realPut?: IDBObjectStore['put'] };
    w.realPut ??= IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = full
      ? () => {
          throw new DOMException('voll', 'QuotaExceededError');
        }
      : w.realPut;
  }, full);

/** Neuer Ort „Garage“ mit einer Barbell; danach steht man auf der Seite des Ortes. */
async function garage(page: Page) {
  await page.goto('./#/profil/orte');
  await page.getByRole('button', { name: 'Ort anlegen' }).click();
  await page.getByRole('dialog').getByRole('textbox').fill('Garage');
  await page.getByRole('dialog').getByRole('button', { name: 'Übernehmen' }).click();
  await page.getByRole('button', { name: 'Equipment auswählen' }).click();
  await page.getByRole('checkbox', { name: 'Barbell', exact: true }).click();
  await page.getByRole('button', { name: 'Fertig' }).click();
  await expect(page.getByRole('heading', { name: 'Garage', level: 1 })).toBeVisible();
}

test('geht Speichern aus einem Blatt nicht, steht der Grund im Blatt, nicht dahinter (B-197)', async ({ page }) => {
  await garage(page);
  await storageFull(page);
  for (const name of ['Umbenennen', 'Kopieren']) {
    await page.getByRole('button', { name, exact: true }).click();
    const sheet = page.getByRole('dialog');
    await sheet.getByRole('textbox').fill('Keller');
    await sheet.getByRole('button', { name: 'Übernehmen' }).click();
    await expect(sheet.getByRole('alert')).toContainText('Speichern ging nicht');
    // Eingetragenes bleibt stehen.
    await expect(sheet.getByRole('textbox')).toHaveValue('Keller');
    await sheet.getByRole('button', { name: 'Abbrechen' }).click();
  }
  await page.goto('./#/profil');
  await page.getByRole('button', { name: /^Körpergewicht/ }).click();
  const weight = page.getByRole('dialog', { name: 'Körpergewicht' });
  await weight.getByRole('textbox').fill('80');
  await weight.getByRole('button', { name: 'Übernehmen' }).click();
  await expect(weight.getByRole('alert')).toContainText('Speichern ging nicht');
});

test('schnell nacheinander getippt überschreibt sich am Equipment nichts (B-202)', async ({ page }) => {
  await garage(page);
  await page.getByRole('button', { name: /^Barbell/ }).click();
  await page.getByRole('button', { name: 'Anzahl Stück mehr' }).evaluate((more: HTMLElement) => {
    const up = [...document.querySelectorAll<HTMLElement>('[role="radio"], button')].find((b) => b.textContent?.trim() === 'Aufrunden');
    more.click();
    up?.click();
  });
  await expect(page.getByText('Leichtestes Gewicht ab dem Ziel.')).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Anzahl Stück' })).toHaveValue('2');
});

test('Editor: Geht Sichern nicht, steht das im Bild statt „Entwurf gesichert“, bis es wieder klappt (B-198)', async ({ page }) => {
  await page.goto('./#/bibliothek/workouts');
  await page.getByRole('button', { name: 'Neues Workout' }).click();
  const note = page.getByRole('textbox', { name: 'So läuft es gut' });
  await expect(page.getByText('Entwurf gesichert')).toBeVisible();
  for (let i = 0; i < 6; i++) {
    await page.getByRole('button', { name: 'Modul', exact: true }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Fertig' }).click();
  }
  await storageFull(page);
  await note.fill('langsam anfangen');
  const alert = page.getByRole('alert');
  await expect(alert).toContainText('Speichern ging nicht');
  // Die Notiz steht ganz unten, die Meldung bleibt trotzdem im Bild und unverdeckt.
  await expect(alert).toBeInViewport({ ratio: 1 });
  await expect(page.getByText('Entwurf gesichert')).toHaveCount(0);
  await storageFull(page, false);
  await note.fill('langsam anfangen, dann schneller');
  await expect(alert).toHaveCount(0);
  await expect(page.getByText('Entwurf gesichert')).toHaveCount(1);
});

test('Übung oben speichern: Was fehlt, steht im Bild, auch wenn die Liste unten ist (B-198)', async ({ page }) => {
  await page.goto('./#/bibliothek/uebung/neu');
  await page.getByRole('button', { name: 'Speichern', exact: true }).first().click();
  await expect(page.getByRole('alert')).toBeInViewport({ ratio: 1 });
});

test('neu geladenes Briefing eines Plans behauptet nie, es gäbe das Workout nicht mehr (B-199)', async ({ page }) => {
  await page.goto('./#/kalender/heute/planen');
  const add = page.getByRole('button', { name: /^Workout hinzufügen/ });
  await add.last().click();
  await page.getByRole('dialog').getByRole('radio', { name: 'Alle' }).click();
  await page.getByRole('dialog').getByText('Cindy', { exact: true }).click();
  await page.goto('./#/heute');
  await page.goto('./#/kalender/heute');
  await page.getByRole('button', { name: /\bCindy\b/ }).click();
  await expect(page.getByRole('heading', { name: 'Cindy', level: 1 })).toBeVisible();
  await page.addInitScript(() => {
    const seen = new Set<string>();
    Object.assign(window, { seen });
    new MutationObserver(() => {
      for (const p of document.querySelectorAll('main p')) seen.add(p.textContent ?? '');
    }).observe(document, { childList: true, subtree: true, characterData: true });
  });
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Cindy', level: 1 })).toBeVisible();
  const seen = await page.evaluate(() => [...(window as unknown as { seen: Set<string> }).seen]);
  expect(seen).not.toContain('Dieses Workout gibt es nicht mehr.');
});

test('lassen sich Wochenziele nicht laden, gibt es kein leeres Formular zum Überschreiben (B-200)', async ({ page }) => {
  await page.addInitScript(() => {
    const getAll = IDBObjectStore.prototype.getAll;
    IDBObjectStore.prototype.getAll = function (this: IDBObjectStore, ...args: Parameters<typeof getAll>) {
      if (this.name === 'goals') throw new DOMException('kaputt', 'UnknownError');
      return getAll.apply(this, args);
    };
  });
  await page.goto('./#/kalender/2026-12-24/ziele');
  await expect(page.getByRole('alert')).toContainText('Die Wochenziele ließen sich nicht laden');
  await expect(page.getByRole('textbox')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Speichern' })).toBeDisabled();
  // Ohne die vorhandenen Namen schlüge der Monat die falschen Wochen vor (B-310).
  await page.goto('./#/kalender/2026-12-24/monat');
  await expect(page.getByRole('button', { name: 'Mesozyklus anlegen' })).toBeDisabled();
});

test('Editor: Strg+Z wirkt nie hinter einem offenen Blatt (B-201)', async ({ page }) => {
  await page.goto('./#/bibliothek/workouts');
  await page.getByRole('button', { name: 'Neues Workout' }).click();
  const name = page.getByRole('textbox', { name: 'Name des Workouts' });
  await name.fill('Abendrunde');
  for (const open of ['kein Ort', 'Workout löschen']) {
    await page.getByRole('button', { name: open }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Control+z');
    await expect(name).toHaveValue('Abendrunde');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
  }
  await page.keyboard.press('Control+z');
  await expect(name).toHaveValue('');
});

/** Ab jetzt wirft jeder Aufruf dieser Textfunktion: So kommt ein Programmfehler mitten in eine Ansicht. */
const breakText = (page: Page, name: 'padStart' | 'localeCompare') =>
  page.evaluate((key) => {
    String.prototype[key] = () => {
      throw new Error('Testfehler');
    };
  }, name);

test('Programmfehler in einer Seite: Meldung statt leerer App, die Leiste geht weiter (B-208)', async ({ page }) => {
  await page.goto('./#/heute');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await breakText(page, 'localeCompare');
  const nav = page.getByRole('navigation', { name: 'Hauptnavigation' });
  await nav.getByRole('button', { name: 'Bibliothek' }).click();
  await page.getByRole('radio', { name: /^Übungen/ }).click();
  await expect(page.getByRole('heading', { name: 'Diese Seite hat einen Fehler' })).toBeVisible();
  await expect(page.getByRole('alert')).toContainText('Testfehler');
  await nav.getByRole('button', { name: 'Profil' }).click();
  await expect(page.getByRole('heading', { name: 'Profil', level: 1 })).toBeVisible();
  await page.reload();
  await nav.getByRole('button', { name: 'Bibliothek' }).click();
  await expect(page.getByRole('heading', { name: 'Bibliothek', level: 1 })).toBeVisible();
});

test('Programmfehler im Timer: Neu laden führt zum Fortsetzen (B-208, P-11)', async ({ page }) => {
  await page.goto('./#/start');
  await page.getByRole('button', { name: /Cindy/ }).first().click();
  await page.getByRole('button', { name: 'Starten' }).click();
  await expect(page.locator('.timer')).toBeVisible();
  await breakText(page, 'padStart');
  await expect(page.getByRole('heading', { name: 'Diese Seite hat einen Fehler' })).toBeVisible();
  await expect(page.getByText('Dein Workout läuft weiter')).toBeVisible();
  await page.getByRole('button', { name: 'Neu laden' }).click();
  await page.getByRole('button', { name: 'Fortsetzen' }).click();
  await expect(page.locator('.timer')).toBeVisible();
});

test('unerwartete Fehler ohne eigene Stelle stehen oben auf der Seite, Abgebrochenes nicht (B-208, P-19)', async ({ page }) => {
  await page.goto('./#/heute');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.evaluate(() => void Promise.reject(new DOMException('abgebrochen', 'AbortError')));
  await page.evaluate(() => void Promise.reject(new Error('Testfehler')));
  await expect(page.getByRole('alert')).toHaveText('Unerwarteter Fehler: Testfehler');
});

test('ein laufendes Workout, mit dem der Timer nichts anfangen kann, sperrt die App nicht aus (B-302)', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  // AMRAP in der Restzeit ohne For Time davor: Das lässt der Editor nicht zu, ein beschädigter Stand schon.
  const entry = { id: 'e', name: 'Air Squat', measure: 'reps', dose: { mode: 'max' } };
  const module = {
    id: 'm',
    title: 'AMRAP',
    role: 'Hauptteil',
    format: { kind: 'amrapUntilCap' },
    transition: { kind: 'direct' },
    entries: [entry],
  };
  await page.addInitScript(
    (workout) => {
      const events = [{ type: 'start', at: Date.now() - 1000 }];
      localStorage.setItem('wb.session.v1', JSON.stringify({ workoutId: 'w', workout, prepMs: 10_000, events }));
    },
    { id: 'w', name: 'Kaputt', modules: [module] },
  );
  await page.goto('./#/heute');
  await expect(page.getByRole('heading', { level: 1, name: 'Heute' })).toBeVisible();
  expect(errors).toEqual([]);
});
