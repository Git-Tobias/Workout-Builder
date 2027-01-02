import type { Format } from '../../src/core/timer/model';
import { expect, type Page, putRows, test } from './test';

/** Hält das nächste Speichern im Verlauf offen, bis die Rückgabe es scheitern lässt. */
const holdHistory = async (page: Page) => {
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (this: IDBObjectStore, ...args: Parameters<typeof put>) {
      if (this.name !== 'history') return put.apply(this, args);
      IDBObjectStore.prototype.put = put;
      const { transaction } = this;
      let open = true;
      window.addEventListener('fail-history', () => {
        open = false;
        transaction.abort();
      });
      // Eine Transaktion bleibt offen, solange sie Anfragen hat.
      const wait = () => {
        if (open) this.count().onsuccess = wait;
      };
      wait();
      return put.apply(this, args);
    };
  });
  return () => page.evaluate(() => window.dispatchEvent(new Event('fail-history')));
};

/** Wie ein voller Speicher: Der Verlauf nimmt den nächsten Eintrag nicht an (B-142). */
const failHistoryOnce = (page: Page) =>
  page.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (this: IDBObjectStore, ...args: Parameters<typeof put>) {
      if (this.name !== 'history') return put.apply(this, args);
      IDBObjectStore.prototype.put = put;
      throw new DOMException('voll', 'QuotaExceededError');
    };
  });

/** Legt ein Workout mit 20 Air Squats an, auf Wunsch mit demselben Modul davor als Warm-up, und öffnet sein Briefing. */
const openSquats = async (page: Page, id: string, format: Format, warmUp = false, schema?: readonly number[]) => {
  await page.goto('./#/start');
  await expect(page.getByRole('heading', { name: 'Start', level: 1 })).toBeVisible();
  await page.evaluate(
    ([id, format, warmUp, schema]) =>
      new Promise<void>((res, rej) => {
        const r = indexedDB.open('workout-builder');
        r.onerror = () => rej(r.error);
        r.onsuccess = () => {
          const tx = r.result.transaction('workouts', 'readwrite');
          const dose = schema ? { mode: 'schema', factor: 1 } : { mode: 'fixed', value: 20 };
          const entry = { id: 'a', exerciseId: 'air-squat', name: 'Air Squat', measure: 'reps', dose };
          const own = schema ? { schema } : {};
          const module = { id: 'm', role: 'Hauptteil', title: '', format, ...own, entries: [entry], transition: { kind: 'direct' } };
          const modules = warmUp ? [{ ...module, id: 'w', role: 'Warm-up' }, module] : [module];
          tx.objectStore('workouts').put({ id, name: 'Squat Test', status: 'saved', updatedAt: 1, v: 1, modules });
          tx.oncomplete = () => res();
          tx.onerror = () => rej(tx.error);
        };
      }),
    [id, format, warmUp, schema] as const,
  );
  await page.goto(`./#/start/${id}`);
  await page.reload();
};

// Danach (E-145, E-146): bewerten, Steigern annehmen, 1RM annehmen; übernommen wird erst beim Speichern.
// Testwerte allgemein (E-007). Daten werden direkt in die Datenbank gelegt und dann neu geladen.
test('bewertet ein Workout, steigert die Stange und nimmt das 1RM an', async ({ page }) => {
  await page.clock.install();
  await page.goto('./#/start');
  await expect(page.getByRole('heading', { name: 'Start', level: 1 })).toBeVisible();
  await page.evaluate(
    () =>
      new Promise<void>((res, rej) => {
        const r = indexedDB.open('workout-builder');
        r.onerror = () => rej(r.error);
        r.onsuccess = () => {
          const tx = r.result.transaction(['exercises', 'workouts'], 'readwrite');
          const ex = tx.objectStore('exercises');
          const g = ex.get('front-squat');
          g.onsuccess = () => ex.put({ ...g.result, oneRm: { kg: 70, date: '2026-01-01' }, weights: { heavy: 60 } });
          const entry = { id: 'c', exerciseId: 'front-squat', name: 'Front Squat', measure: 'reps', dose: { mode: 'fixed', value: 5 } };
          tx.objectStore('workouts').put({
            id: 'e2e-danach',
            name: 'Squat Test',
            status: 'saved',
            updatedAt: 1,
            v: 1,
            modules: [
              {
                id: 'm',
                role: 'Hauptteil',
                title: 'AMRAP',
                format: { kind: 'amrap', durationSec: 60 },
                entries: [{ ...entry, load: { range: 'Heavy', fromRange: true, kg: 60 } }],
                transition: { kind: 'direct' },
              },
            ],
          });
          tx.oncomplete = () => res();
          tx.onerror = () => rej(tx.error);
        };
      }),
  );
  await page.goto('./#/start/e2e-danach');
  await page.reload();
  await page.getByRole('button', { name: 'Starten', exact: true }).click();
  await page.clock.fastForward(12_000);
  await page.getByRole('button', { name: 'Runde +1' }).click();
  await page.getByRole('button', { name: 'Mehr' }).click();
  await page.getByRole('button', { name: 'Workout beenden' }).click();
  await expect(page.getByRole('heading', { name: 'Geschafft' })).toBeVisible();

  await page.getByRole('radiogroup', { name: 'Sterne' }).getByRole('radio', { name: '5 von 5' }).click();
  // Das Wort zur Wahl ersetzt den Hinweis „Pflicht“ (E-192).
  await expect(page.getByText('Top', { exact: true })).toBeVisible();
  await expect(page.getByText('nur die Sterne sind Pflicht')).toBeHidden();
  // Auch die kleinen Schienen bleiben gut zu treffen (E-097).
  await page.getByRole('button', { name: /^Mehr bewerten/ }).click();
  const small = await page.getByRole('radiogroup', { name: 'Spaß' }).getByRole('radio').first().boundingBox();
  expect(small?.width).toBeGreaterThanOrEqual(44);
  expect(small?.height).toBeGreaterThanOrEqual(48);
  const size = page.viewportSize();
  await page.setViewportSize({ width: 360, height: 740 });
  const last = await page.getByRole('radiogroup', { name: 'Stimulus' }).getByRole('radio').last().boundingBox();
  expect((last?.x ?? 999) + (last?.width ?? 0)).toBeLessThanOrEqual(360 - 36);
  if (size) await page.setViewportSize(size);
  // Ziel-RPE aus 1RM 70 kg und 60 kg × 5 ist @8; @7 ist „zu leicht“.
  await page.getByRole('radiogroup', { name: 'RPE Front Squat' }).getByRole('radio', { name: 'RPE 7', exact: true }).click();
  await expect(page.getByText('zu leicht')).toBeVisible();
  const next = page.getByRole('group', { name: 'Nächstes Mal Front Squat' });
  await expect(next).toContainText('5 Wdh · 60 kg');
  const more = next.getByRole('button', { name: '62,5 kg', exact: true });
  await more.click();
  // Die Wahl gilt für diesen Vorschlag: Bei RPE 10 steht ein anderer da (B-144).
  const rpe = page.getByRole('radiogroup', { name: 'RPE Front Squat' });
  await rpe.getByRole('radio', { name: 'RPE 10', exact: true }).click();
  await expect(next.getByRole('button', { name: '57,5 kg', exact: true })).toHaveAttribute('aria-pressed', 'false');
  await rpe.getByRole('radio', { name: 'RPE 7', exact: true }).click();
  await expect(more).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('72,5 kg')).toBeVisible();
  await page.getByRole('button', { name: 'Annehmen' }).click();
  // Scheitert der Verlauf, ist auch in der Bibliothek nichts geändert, und das Urteil bleibt (B-142).
  await failHistoryOnce(page);
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByRole('alert')).toBeVisible();
  const oneRm = () =>
    page.evaluate(
      () =>
        new Promise((res, rej) => {
          const r = indexedDB.open('workout-builder');
          r.onerror = () => rej(r.error);
          r.onsuccess = () => {
            const g = r.result.transaction('exercises').objectStore('exercises').get('front-squat');
            g.onsuccess = () => res(g.result.oneRm.kg);
          };
        }),
    );
  expect(await oneRm()).toBe(70);
  await expect(page.getByText('zu leicht')).toBeVisible();
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByRole('heading', { name: 'Geschafft' })).toHaveCount(0);
  expect(await oneRm()).toBe(72.5);

  await page.goto('./#/bibliothek/uebung/front-squat');
  await expect(page.getByText('62,5 kg').first()).toBeVisible();
  await expect(page.getByText('72,5 kg').first()).toBeVisible();
});

test('Zusatz bewerten: Steigern auf die nächste Weste, 1RM als Gesamtlast (E-177)', async ({ page }) => {
  await page.clock.install();
  await page.goto('./#/start');
  await expect(page.getByRole('heading', { name: 'Start', level: 1 })).toBeVisible();
  await page.evaluate(
    () =>
      new Promise<void>((res, rej) => {
        const r = indexedDB.open('workout-builder');
        r.onerror = () => rej(r.error);
        r.onsuccess = () => {
          const tx = r.result.transaction(['exercises', 'workouts', 'locations', 'bodyweights'], 'readwrite');
          const ex = tx.objectStore('exercises');
          const g = ex.get('pull-up');
          g.onsuccess = () => ex.put({ ...g.result, bwOneRm: { kg: 100, date: '2026-01-01' }, bwTotals: { heavy: 90 } });
          tx.objectStore('bodyweights').put({ date: '2026-01-01', kg: 80 });
          const gear = { count: 1, rounding: 'down' };
          const items = [10, 15].map((kg) => ({ kg, count: 1 }));
          tx.objectStore('locations').put({
            id: 'gym',
            name: 'Home Gym',
            sets: [],
            rules: [],
            v: 3,
            gear: [
              { ...gear, id: 'eq-pullupBar', type: 'pullupBar', icon: 'pullupBar', builtin: 'pullupBar', load: { kind: 'none' } },
              { ...gear, id: 'eq-vest', type: 'vest', icon: 'vest', builtin: 'vest', load: { kind: 'fixed', items } },
            ],
          });
          const entry = { id: 'c', exerciseId: 'pull-up', name: 'Pull-up', measure: 'reps', dose: { mode: 'fixed', value: 5 } };
          tx.objectStore('workouts').put({
            id: 'e2e-zusatz',
            name: 'Pull Test',
            status: 'saved',
            place: 'gym',
            updatedAt: 1,
            v: 1,
            modules: [
              {
                id: 'm',
                role: 'Hauptteil',
                title: 'AMRAP',
                format: { kind: 'amrap', durationSec: 60 },
                entries: [{ ...entry, load: { range: 'Heavy', fromRange: true, kind: 'added', kg: 10, total: 90 } }],
                transition: { kind: 'direct' },
              },
            ],
          });
          tx.oncomplete = () => res();
          tx.onerror = () => rej(tx.error);
        };
      }),
  );
  await page.goto('./#/start/e2e-zusatz');
  await page.reload();
  await page.getByRole('button', { name: 'Starten', exact: true }).click();
  await page.clock.fastForward(12_000);
  await page.getByRole('button', { name: 'Runde +1' }).click();
  await page.getByRole('button', { name: 'Mehr' }).click();
  await page.getByRole('button', { name: 'Workout beenden' }).click();

  await page.getByRole('radiogroup', { name: 'Sterne' }).getByRole('radio', { name: '5 von 5' }).click();
  await page.getByRole('radiogroup', { name: 'RPE Pull-up' }).getByRole('radio', { name: 'RPE 8', exact: true }).click();
  const next = page.getByRole('group', { name: 'Nächstes Mal Pull-up' });
  await expect(next).toContainText('5 Wdh · BW + 10 kg');
  await next.getByRole('button', { name: /BW \+ 15 kg$/ }).click();
  // 90 kg × 5 @8 → 105,9 kg, der Zusatz abgerundet: BW + 25 kg.
  await expect(page.getByText('BW + 25 kg · bisher 100 kg')).toBeVisible();
  await page.getByRole('button', { name: 'Annehmen' }).click();
  await page.getByRole('button', { name: 'Speichern' }).click();

  await page.goto('./#/bibliothek/uebung/pull-up');
  await expect(page.getByRole('button', { name: /^Heavy .*95 kg BW \+ 15 kg/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^1RM/ })).toContainText('105 kg');
});

test('Nach dem Cap: Runden und Wdh nachtragen, Übung anpassen, im Ergebnis und Fortschritt gezählt (E-205)', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.clock.install({ time: new Date('2026-12-23T12:00:00+01:00') });
  await page.goto('./#/start');
  await expect(page.getByRole('heading', { name: 'Start', level: 1 })).toBeVisible();
  await page.evaluate(
    () =>
      new Promise<void>((res, rej) => {
        const r = indexedDB.open('workout-builder');
        r.onerror = () => rej(r.error);
        r.onsuccess = () => {
          const tx = r.result.transaction('workouts', 'readwrite');
          const entry = (id: string, name: string, value: number) => ({
            id,
            exerciseId: id,
            name,
            measure: 'reps',
            dose: { mode: 'fixed', value },
          });
          tx.objectStore('workouts').put({
            id: 'e2e-cap',
            name: 'Cap Test',
            status: 'saved',
            updatedAt: 1,
            v: 1,
            modules: [
              {
                id: 'm',
                role: 'Hauptteil',
                title: '',
                format: { kind: 'forTime', rounds: 3, capSec: 60 },
                entries: [entry('ring-row', 'Ring Row', 10), entry('air-squat', 'Air Squat', 20)],
                transition: { kind: 'direct' },
              },
            ],
          });
          tx.oncomplete = () => res();
          tx.onerror = () => rej(tx.error);
        };
      }),
  );
  await page.goto('./#/start/e2e-cap');
  await page.reload();
  await page.getByRole('button', { name: 'Starten', exact: true }).click();
  // Keine Runde getippt, das Cap beendet das Workout.
  await page.clock.runFor(75_000);
  await expect(page.getByRole('heading', { name: 'Geschafft' })).toBeVisible();
  await expect(page.getByText('Cap erreicht')).toBeVisible();

  const done = page.getByRole('button', { name: /Anpassen$/ });
  await expect(done).toContainText('0 Ring Row');
  await page.getByRole('button', { name: 'Runden mehr' }).click();
  const extra = page.getByRole('group', { name: '+ Wdh in Runde 2' });
  await extra.getByRole('textbox').fill('99');
  await extra.getByRole('textbox').press('Enter');
  // Mehr als eine Runde hat, geht nicht.
  await expect(extra.getByRole('textbox')).toHaveValue('30');
  await extra.getByRole('textbox').fill('15');
  await extra.getByRole('textbox').press('Enter');
  await expect(done).toContainText('20 Ring Row');
  await expect(done).toContainText('25 Air Squat');

  await done.click();
  const sheet = page.getByRole('dialog', { name: 'Geschafft' });
  // Die Runden stehen schon auf der Karte.
  await expect(sheet.getByRole('group', { name: 'Runden' })).toHaveCount(0);
  const row = sheet.getByRole('group', { name: 'Ring Row', exact: true });
  await expect(row).toContainText('aus den Runden');
  for (let i = 0; i < 2; i++) await row.getByRole('button', { name: 'Ring Row weniger' }).click();
  await expect(row).toContainText('2 weniger');
  await sheet.getByRole('button', { name: 'Fertig' }).click();
  await expect(done).toContainText('18 Ring Row statt 20');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);

  await page.getByRole('radiogroup', { name: 'Sterne' }).getByRole('radio', { name: '4 von 5' }).click();
  await page.getByRole('button', { name: 'Speichern' }).click();
  await page.goto('./#/kalender/2026-12-23/fortschritt');
  await expect(page.getByRole('button', { name: /^Pull/ })).toHaveAccessibleName('Pull 1 18 Wdh');
  await expect(page.getByRole('button', { name: /^Squat/ })).toHaveAccessibleName('Squat 1 25 Wdh');

  // Ansehen und Bearbeiten zeigen dieselben Zahlen.
  await page.getByRole('button', { name: /^Pull/ }).click();
  await page.getByRole('button', { name: /^Cap Test/ }).click();
  await expect(page.getByText('18 Ring Row statt 20')).toBeVisible();
  await page.getByRole('button', { name: 'Bearbeiten' }).click();
  await expect(page.getByRole('group', { name: 'Runden' }).getByRole('textbox')).toHaveValue('1');
  await expect(done).toContainText('18 Ring Row statt 20');
});

test('For Time: Ende nicht getippt, die Zeit unter „Anpassen“ eintragen; sie gilt überall und lässt sich zurücknehmen (E-043, E-257)', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.clock.install({ time: new Date('2026-12-23T12:00:00+01:00') });
  await openSquats(page, 'e2e-zeit', { kind: 'forTime', rounds: 3, capSec: 900 });
  await page.getByRole('button', { name: 'Starten', exact: true }).click();
  // Längst fertig, aber nichts getippt: Der Timer läuft bis zum Cap.
  await page.clock.fastForward(915_000);
  const card = page.locator('section.card').first();
  await expect(card).toContainText('15:00 · Cap erreicht');
  await expect(card).toContainText('0 Air Squat');

  await card.getByRole('button', { name: /Anpassen$/ }).click();
  const sheet = page.getByRole('dialog', { name: 'Geschafft' });
  const min = sheet.getByRole('textbox', { name: 'Zeit (min)' });
  const sec = sheet.getByRole('textbox', { name: 'Zeit (s)' });
  await expect(min).toHaveValue('15');
  await expect(sheet.getByRole('button', { name: 'Zeit (min) mehr' })).toBeDisabled();
  await min.fill('12');
  await sec.fill('5');
  await sheet.getByRole('button', { name: 'Fertig' }).click();
  await expect(card).toContainText('12:05');
  await expect(card).toContainText('Timer 15:00');
  await expect(card).not.toContainText('Cap erreicht');
  await expect(card).toContainText('60 Air Squat');
  await expect(page.getByText('Squat Test · Brutto 12:05')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);

  // Auch neu geladen, bevor es gespeichert ist (E-206).
  await page.reload();
  await page.getByRole('button', { name: 'Bewerten' }).click();
  await expect(card).toContainText('12:05');
  await page.getByRole('radiogroup', { name: 'Sterne' }).getByRole('radio', { name: '4 von 5' }).click();
  await page.getByRole('button', { name: 'Speichern' }).click();

  await page.goto('./#/kalender/2026-12-23');
  await page.getByRole('button', { name: /^Squat Test Brutto 12:05/ }).click();
  await expect(page.locator('p.big')).toHaveText('12:05');
  await expect(page.locator('dl')).toContainText('12:05');

  await page.getByRole('button', { name: 'Bearbeiten' }).click();
  await card.getByRole('button', { name: /Anpassen$/ }).click();
  await min.fill('0');
  await sec.fill('0');
  await sheet.getByRole('button', { name: 'Fertig' }).click();
  await expect(card).toContainText('15:00 · Cap erreicht');
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(page.locator('p.big')).toHaveText('Cap erreicht');
});

test('For Time unter einer Minute eintragen, auch wenn der Timer genau 1:00 zeigt; Runden bleiben, bis eine Zeit dasteht (E-257)', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2026-12-23T12:00:00+01:00') });
  await openSquats(page, 'e2e-kurz', { kind: 'forTime', rounds: 3, capSec: 60 });
  await page.getByRole('button', { name: 'Starten', exact: true }).click();
  await page.clock.fastForward(75_000);
  const card = page.locator('section.card').first();
  await expect(card).toContainText('1:00 · Cap erreicht');
  await card.getByRole('button', { name: 'Runden mehr' }).click();
  await card.getByRole('button', { name: '+ Wdh in Runde 2 mehr' }).click();
  await expect(card).toContainText('21 Air Squat');
  await card.getByRole('button', { name: /Anpassen$/ }).click();
  const sheet = page.getByRole('dialog', { name: 'Geschafft' });
  const min = sheet.getByRole('textbox', { name: 'Zeit (min)' });
  const sec = sheet.getByRole('textbox', { name: 'Zeit (s)' });
  // Länger als das Cap geht nicht.
  await expect(sheet.getByRole('button', { name: 'Zeit (s) mehr' })).toBeDisabled();
  await min.fill('0');
  await min.press('Enter');
  await expect(card).toContainText('21 Air Squat');
  await sec.fill('45');
  await sec.press('Enter');
  await expect(min).toHaveValue('0');
  await expect(sec).toHaveValue('45');
  await expect(card).toContainText('60 Air Squat');
  await sec.fill('0');
  await sec.press('Enter');
  await expect(card).toContainText('1:00 · Cap erreicht');
  await expect(card).toContainText('21 Air Squat');
  await sec.fill('45');
  await sheet.getByRole('button', { name: 'Fertig' }).click();
  await expect(card).toContainText('0:45');
  await expect(card).toContainText('Timer 1:00');

  // Auch neu geladen kommen die Runden wieder, wenn man die Zeit zurücknimmt.
  await page.reload();
  await page.getByRole('button', { name: 'Bewerten' }).click();
  await expect(card).toContainText('60 Air Squat');
  await card.getByRole('button', { name: /Anpassen$/ }).click();
  await sec.fill('0');
  await sheet.getByRole('button', { name: 'Fertig' }).click();
  await expect(card).toContainText('1:00 · Cap erreicht');
  await expect(card).toContainText('21 Air Squat');
});

test('Scheitert das Speichern im Verlauf, bleibt Danach mit allen Eingaben offen; der zweite Versuch speichert einmal (B-142)', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2026-12-23T12:00:00+01:00') });
  await openSquats(page, 'e2e-fehler', { kind: 'amrap', durationSec: 60 });
  await page.getByRole('button', { name: 'Starten', exact: true }).click();
  await page.clock.runFor(75_000);
  await expect(page.getByRole('heading', { name: 'Geschafft' })).toBeVisible();
  // Genau eintippen geht auch hier (E-320).
  await page.getByRole('textbox', { name: 'Runden' }).fill('2');
  await page.getByRole('button', { name: 'Runden mehr' }).click();
  await page.getByRole('radiogroup', { name: 'Sterne' }).getByRole('radio', { name: '4 von 5' }).click();

  await failHistoryOnce(page);
  const save = page.getByRole('button', { name: 'Speichern' });
  await save.click();
  await expect(page.getByRole('alert')).toContainText('Das Workout ließ sich nicht im Verlauf speichern');
  await expect(page.getByRole('alert')).toBeInViewport();
  await expect(page.getByRole('heading', { name: 'Geschafft' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Anpassen$/ })).toContainText('60 Air Squat');

  await save.click();
  await expect(page.getByRole('heading', { name: 'Geschafft' })).toHaveCount(0);
  await page.goto('./#/kalender/2026-12-23/verlauf');
  await expect(page.getByText('1 Workout gemacht')).toBeVisible();
  await expect(page.getByRole('button', { name: /Squat Test.*3 Runden/ })).toBeVisible();
});

test('Versehentlich beendet: eine Minute lang führt „Workout fortsetzen“ zurück, ohne dass etwas fehlt (E-345)', async ({ page }) => {
  await page.clock.install();
  await openSquats(page, 'e2e-zurueck', { kind: 'amrap', durationSec: 600 });
  await page.getByRole('button', { name: 'Starten', exact: true }).click();
  await page.clock.runFor(30_000);
  await page.getByRole('button', { name: 'Runde +1' }).click();
  const end = async () => {
    await page.getByRole('button', { name: 'Mehr' }).click();
    await page.getByRole('button', { name: 'Workout beenden' }).click();
    await expect(page.getByRole('heading', { name: 'Geschafft' })).toBeVisible();
  };
  await end();
  const back = page.getByRole('button', { name: 'Workout fortsetzen' });
  await expect(back).toBeInViewport();
  await page.clock.runFor(20_000);
  await back.click();
  await expect(page.getByText('Runde 2', { exact: true })).toBeVisible();
  // Die Uhr ist weitergelaufen: 10 s Vorlauf, 20 s bis zum Ende, 20 s in Danach.
  await expect(page.getByLabel('Uhr', { exact: true })).toContainText(/9:(1|20)/);

  await end();
  // Auch am schmalen Handy passt es neben den Titel, und nichts springt, wenn es geht.
  await page.setViewportSize({ width: 360, height: 740 });
  // Gescrollt steht es ganz in der festen Zeile, frei vom Namen darunter (E-346, B-347).
  await page.locator('.phead .about span:first-child').evaluate((e) => {
    e.textContent = 'Ein Workout mit einem richtig langen Namen';
  });
  await page.evaluate(() => scrollTo(0, 300));
  await expect.poll(async () => Math.round((await back.boundingBox())?.y ?? -99)).toBe(4);
  const words = (sel: string) => page.locator(sel).evaluate((e) => e.getBoundingClientRect().right);
  expect(await words('.phead .about span:last-child')).toBeLessThan((await back.boundingBox())?.x ?? 0);
  await back.click({ trial: true });
  await page.evaluate(() => scrollTo(0, 0));
  const top = () => page.getByText(/Brutto/).evaluate((el) => el.getBoundingClientRect().top);
  const before = await top();
  await page.clock.runFor(61_000);
  await expect(back).toHaveCount(0);
  expect(await top()).toBe(before);
});

test('War die Zeit inzwischen um, führt „Workout fortsetzen“ zu einem frischen Ergebnis (B-343)', async ({ page }) => {
  await page.clock.install();
  await openSquats(page, 'e2e-abgelaufen', { kind: 'amrap', durationSec: 60 });
  await page.getByRole('button', { name: 'Starten', exact: true }).click();
  await page.clock.runFor(60_000);
  await page.getByRole('button', { name: 'Mehr' }).click();
  await page.getByRole('button', { name: 'Workout beenden' }).click();
  await expect(page.getByText(/vorzeitig/)).toBeVisible();
  const star = page.getByRole('radio', { name: /^4/ });
  await star.click();
  await expect(star).toBeChecked();
  await page.clock.runFor(20_000);
  await page.getByRole('button', { name: 'Workout fortsetzen' }).click();
  await expect(page.getByText(/vorzeitig/)).toHaveCount(0);
  await expect(star).not.toBeChecked();
});

test('Während des Speicherns sind Zurücknehmen, Verwerfen und Zurück gesperrt, nach einem Fehler wieder frei (B-142)', async ({ page }) => {
  await page.clock.install();
  await openSquats(page, 'e2e-sperre', { kind: 'forTime', rounds: 1 });
  await page.getByRole('button', { name: 'Starten', exact: true }).click();
  await page.clock.fastForward(15_000);
  await page.getByRole('button', { name: 'Fertig', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Geschafft' })).toBeVisible();
  await page.getByRole('radiogroup', { name: 'Sterne' }).getByRole('radio', { name: '4 von 5' }).click();
  const save = page.getByRole('button', { name: 'Speichern' });
  const discard = page.getByRole('button', { name: 'Verwerfen' });
  const undo = page.getByRole('button', { name: 'Runde zurück' });
  await expect(undo).toBeEnabled();

  const fail = await holdHistory(page);
  await save.click();
  await expect(save).toBeDisabled();
  await expect(discard).toBeDisabled();
  await expect(undo).toBeDisabled();
  await page.goBack();
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await fail();
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(discard).toBeEnabled();
  await expect(undo).toBeEnabled();
  await page.goBack();
  await expect(page.getByRole('dialog', { name: 'Ergebnis verwerfen?' })).toBeVisible();
});

test('App in Danach geschlossen: Ergebnis und Eingaben sind noch da und zählen für den Tag des Workouts (E-206)', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-23T23:50:00') });
  await openSquats(page, 'e2e-offen', { kind: 'amrap', durationSec: 60 });
  await page.getByRole('button', { name: 'Starten', exact: true }).click();
  await page.clock.runFor(75_000);
  await expect(page.getByRole('heading', { name: 'Geschafft' })).toBeVisible();
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Runden mehr' }).click();
  await page.getByRole('radiogroup', { name: 'Sterne' }).getByRole('radio', { name: '4 von 5' }).click();
  await page.getByRole('button', { name: /^Mehr bewerten/ }).click();
  await page.getByRole('textbox', { name: 'Notiz' }).fill('Beine schwer');

  await page.clock.setFixedTime(new Date('2026-12-24T00:20:00'));
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Noch nicht gespeichert' })).toBeVisible();
  await page.goto('./#/heute');
  await expect(page.getByText('Donnerstag, 24. Dezember')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Noch nicht gespeichert' })).toBeVisible();
  await expect(page.getByText('Workout läuft noch')).toHaveCount(0);
  await page.getByRole('button', { name: 'Bewerten' }).click();

  await expect(page.getByRole('heading', { name: 'Geschafft' })).toBeVisible();
  await expect(page.getByRole('radio', { name: '4 von 5' }).first()).toBeChecked();
  await expect(page.getByText('60 Air Squat')).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Notiz' })).toHaveValue('Beine schwer');
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByRole('heading', { name: 'Heute', level: 1 })).toBeVisible();
  await expect(page.getByText('Noch nicht gespeichert')).toHaveCount(0);

  await page.goto('./#/kalender/2026-12-24/verlauf');
  await page.getByText('Squat Test').click();
  await expect(page.getByText(/23\. Dez/).first()).toBeVisible();
  await page.reload();
  await page.goto('./#/heute');
  await expect(page.getByRole('heading', { name: 'Was passt heute?' })).toBeVisible();
  await expect(page.getByText('Noch nicht gespeichert')).toHaveCount(0);
});

test('Läuft die Zeit bei geschlossener App ab, bleibt das Ergebnis; ein neues Workout fragt erst nach (B-143)', async ({ page }) => {
  await page.clock.install();
  await openSquats(page, 'e2e-zu', { kind: 'amrap', durationSec: 60 });
  await page.getByRole('button', { name: 'Starten', exact: true }).click();
  await page.clock.fastForward(12_000);
  await page.getByRole('button', { name: 'Runde +1' }).click();
  await page.goto('about:blank');
  await page.clock.fastForward(120_000);
  await page.goto('./#/start');
  await expect(page.getByRole('heading', { name: 'Noch nicht gespeichert' })).toBeVisible();

  await page.getByRole('listitem').filter({ hasText: 'Squat Test' }).click();
  const start = page.getByRole('button', { name: 'Starten', exact: true });
  const ask = page.getByRole('dialog', { name: 'Ergebnis verwerfen?' });
  await start.click();
  await expect(ask).toContainText('„Squat Test“ ist noch nicht gespeichert.');
  await ask.getByRole('button', { name: 'Abbrechen' }).click();
  await expect(ask).toHaveCount(0);
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Noch nicht gespeichert' })).toBeVisible();

  await page.goForward();
  await start.click();
  await ask.getByRole('button', { name: 'Verwerfen' }).click();
  await expect(page.getByText('Gleich geht’s los')).toBeVisible();
});

test('„Verwerfen“ fragt nach: Abbrechen behält alles, erst die Bestätigung verwirft (E-209)', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-23T10:00:00') });
  await openSquats(page, 'e2e-verwerfen', { kind: 'forTime', rounds: 1 });
  await page.getByRole('button', { name: 'Starten', exact: true }).click();
  await page.clock.fastForward(15_000);
  await page.getByRole('button', { name: 'Fertig', exact: true }).click();
  const four = page.getByRole('radiogroup', { name: 'Sterne' }).getByRole('radio', { name: '4 von 5' });
  await four.click();

  const ask = page.getByRole('dialog', { name: 'Ergebnis verwerfen?' });
  await page.getByRole('button', { name: 'Verwerfen' }).click();
  await expect(ask).toContainText('Es kommt nicht in den Verlauf.');
  await ask.getByRole('button', { name: 'Abbrechen' }).click();
  await expect(ask).toHaveCount(0);
  await expect(four).toBeChecked();

  await page.getByRole('button', { name: 'Verwerfen' }).click();
  await ask.getByRole('button', { name: 'Verwerfen' }).click();
  await expect(page.getByRole('heading', { name: 'Geschafft' })).toHaveCount(0);
  await page.goto('./#/kalender/2026-12-23/verlauf');
  await expect(page.getByText('Noch nichts gemacht.')).toBeVisible();
});

test('„Verwerfen“ auf der Weiter-Karte fragt nach (E-209)', async ({ page }) => {
  await page.clock.install();
  await openSquats(page, 'e2e-karte', { kind: 'amrap', durationSec: 60 });
  await page.getByRole('button', { name: 'Starten', exact: true }).click();
  await page.clock.fastForward(12_000);
  await page.getByRole('button', { name: 'Runde +1' }).click();
  await page.reload();
  await page.goto('./#/heute');
  const card = page.getByRole('region', { name: 'Workout läuft noch' });
  const ask = page.getByRole('dialog', { name: 'Workout verwerfen?' });
  await card.getByRole('button', { name: 'Verwerfen' }).click();
  await ask.getByRole('button', { name: 'Abbrechen' }).click();
  await expect(ask).toHaveCount(0);
  await expect(card).toBeVisible();

  await card.getByRole('button', { name: 'Verwerfen' }).click();
  await ask.getByRole('button', { name: 'Verwerfen' }).click();
  await expect(card).toHaveCount(0);
  await expect(ask).toHaveCount(0);
  // Kein Rest des Blatts in der Geschichte: Die Navigation geht weiter wie immer.
  await page.getByRole('button', { name: 'Profil' }).click();
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Heute', level: 1 })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Heute', level: 1 })).toBeVisible();
  await expect(card).toHaveCount(0);
});

test('Leichter trainiert: echtes Gewicht unter „Anpassen“, Vorschlag, Ergebnis und Steckbrief nehmen es (E-213, B-165)', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.clock.install({ time: new Date('2026-12-23T12:00:00+01:00') });
  await page.goto('./#/start');
  await expect(page.getByRole('heading', { name: 'Start', level: 1 })).toBeVisible();
  await page.evaluate(
    () =>
      new Promise<void>((res, rej) => {
        const r = indexedDB.open('workout-builder');
        r.onerror = () => rej(r.error);
        r.onsuccess = () => {
          const tx = r.result.transaction(['exercises', 'workouts'], 'readwrite');
          const ex = tx.objectStore('exercises');
          const g = ex.get('front-squat');
          g.onsuccess = () => ex.put({ ...g.result, weights: { heavy: 60 } });
          const entry = (id: string, name: string, load?: object) => ({
            id,
            exerciseId: id,
            name,
            measure: 'reps',
            dose: { mode: 'fixed', value: 5 },
            ...(load ? { load } : {}),
          });
          tx.objectStore('workouts').put({
            id: 'e2e-gewicht',
            name: 'Squat Test',
            status: 'saved',
            updatedAt: 1,
            v: 1,
            modules: [
              {
                id: 'm',
                role: 'Hauptteil',
                title: '',
                format: { kind: 'forTime', rounds: 1 },
                entries: [entry('front-squat', 'Front Squat', { range: 'Heavy', fromRange: true, kg: 60 }), entry('pull-up', 'Pull-up')],
                transition: { kind: 'direct' },
              },
            ],
          });
          tx.oncomplete = () => res();
          tx.onerror = () => rej(tx.error);
        };
      }),
  );
  await page.goto('./#/start/e2e-gewicht');
  await page.reload();
  await page.getByRole('button', { name: 'Starten', exact: true }).click();
  await page.clock.fastForward(15_000);
  await page.getByRole('button', { name: 'Fertig', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Geschafft' })).toBeVisible();
  await expect(page.getByText('Gemacht wie geplant')).toHaveCount(0);

  const done = page.getByRole('button', { name: /Anpassen$/ });
  await expect(done).toContainText('5 Front Squat · 60 kg');
  await done.click();
  const sheet = page.getByRole('dialog', { name: 'Geschafft' });
  const weight = sheet.getByRole('group', { name: 'Gewicht Front Squat' });
  await expect(weight).toContainText('wie geplant');
  await weight.getByRole('button', { name: 'Gewicht Front Squat weniger' }).click();
  await expect(weight.getByRole('textbox')).toHaveValue('57,5');
  await weight.getByRole('textbox').fill('50');
  await weight.getByRole('textbox').press('Enter');
  await expect(weight).toContainText('leichter, geplant 60 kg');
  const extra = sheet.getByRole('group', { name: 'Zusatz Pull-up' });
  const added = extra.getByRole('textbox');
  await expect(added).toHaveValue('BW');
  for (let i = 0; i < 4; i++) await extra.getByRole('button', { name: 'Zusatz Pull-up mehr' }).click();
  await expect(added).toHaveValue('BW + 10 kg');
  // Genau eintippen (E-320): Ohne Vorzeichen bleibt es bei der Seite, die dasteht; „BW“ und ein Minus gehen auch.
  for (const [typed, shown] of [
    ['12,5', 'BW + 12,5 kg'],
    ['-25', 'BW − 25 kg'],
    ['30', 'BW − 30 kg'],
    ['bw', 'BW'],
    ['10', 'BW + 10 kg'],
  ] as const) {
    await added.fill(typed);
    await added.press('Enter');
    await expect(added).toHaveValue(shown);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await sheet.getByRole('button', { name: 'Fertig' }).click();
  await expect(done).toContainText('5 Front Squat · 50 kg statt 60 kg');
  await expect(done).toContainText('5 Pull-up · BW + 10 kg');

  // Ohne 1RM ist das Ziel @7: Mit 50 kg passt es, also senken; nie „60 → 62,5 kg“.
  const rpe = page.getByRole('radiogroup', { name: 'RPE Front Squat' });
  await rpe.getByRole('radio', { name: 'RPE 7, Ziel' }).click();
  const next = page.getByRole('group', { name: 'Nächstes Mal Front Squat' });
  await expect(next).toContainText('5 Wdh · 60 kg');
  await expect(next.getByRole('button')).toHaveText(['50 kg']);
  await rpe.getByRole('radio', { name: 'RPE 6', exact: true }).click();
  await next.getByRole('button', { name: '52,5 kg', exact: true }).click();
  await page.getByRole('radiogroup', { name: 'Sterne' }).getByRole('radio', { name: '4 von 5' }).click();
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByRole('heading', { name: 'Geschafft' })).toHaveCount(0);

  await page.goto('./#/bibliothek/uebung/front-squat');
  await expect(page.getByText('52,5 kg').first()).toBeVisible();
  await page.getByRole('button', { name: /Squat Test.*50 kg/ }).click();
  await expect(page.getByText('5 Front Squat · 50 kg statt 60 kg')).toBeVisible();
  await expect(page.getByText('Heavy · 50 kg')).toBeVisible();

  // Zurück auf den Plan: die Abweichung ist weg.
  await page.getByRole('button', { name: 'Bearbeiten' }).click();
  await done.click();
  await weight.getByRole('textbox').fill('60');
  await weight.getByRole('textbox').press('Enter');
  await expect(weight).toContainText('wie geplant');
  await sheet.getByRole('button', { name: 'Fertig' }).click();
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByText('Heavy · 60 kg')).toBeVisible();
  await expect(page.getByText('statt 60 kg')).toHaveCount(0);
});

test('Nächstes Mal: mehr Wdh und eine Runde mehr ändern das Workout und den künftigen Plan (E-288)', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.clock.install({ time: new Date('2026-12-23T12:00:00Z') });
  await openSquats(page, 'e2e-next', { kind: 'forTime', rounds: 2 });
  /** Legt eine Kopie auf den 30.12. bzw. liest „Runden × Wdh“ aus Workout und Plan. */
  const store = (put: boolean) =>
    page.evaluate(
      (put) =>
        new Promise<string[]>((res, rej) => {
          const r = indexedDB.open('workout-builder');
          r.onerror = () => rej(r.error);
          r.onsuccess = () => {
            const tx = r.result.transaction(['workouts', 'plans'], 'readwrite');
            const own = tx.objectStore('workouts').get('e2e-next');
            const plans = tx.objectStore('plans');
            own.onsuccess = () => {
              const { id, name, modules } = own.result;
              if (put) plans.put({ id: 'p', date: '2026-12-30', workout: { id, name, modules }, createdAt: 1, v: 1 });
              const plan = plans.get('p');
              const text = (m: typeof modules) => `${m[0].format.rounds} × ${m[0].entries[0].dose.value}`;
              plan.onsuccess = () => res([text(modules), text(plan.result.workout.modules)]);
            };
          };
        }),
      put,
    );
  expect(await store(true)).toEqual(['2 × 20', '2 × 20']);
  await page.getByRole('button', { name: 'Starten', exact: true }).click();
  await page.clock.fastForward(60_000);
  await page.getByRole('button', { name: 'Runde fertig' }).click();
  await page.clock.fastForward(50_000);
  await page.getByRole('button', { name: 'Runde fertig' }).click();
  await expect(page.getByRole('heading', { name: 'Geschafft' })).toBeVisible();

  // Ohne RPE gibt es nichts vorzuschlagen.
  await expect(page.getByRole('heading', { name: 'Nächstes Mal' })).toHaveCount(0);
  await page.getByRole('radiogroup', { name: 'Gesamt-RPE' }).getByRole('radio', { name: 'RPE 6', exact: true }).click();
  await page.getByRole('radiogroup', { name: 'RPE Air Squat' }).getByRole('radio', { name: 'RPE 6', exact: true }).click();
  const rounds = page.getByRole('group', { name: 'Nächstes Mal Runden' }).getByRole('button', { name: '3 Runden', exact: true });
  const reps = page.getByRole('group', { name: 'Nächstes Mal Air Squat' }).getByRole('button', { name: '22 Wdh', exact: true });
  await expect(rounds).toHaveAttribute('aria-pressed', 'false');
  // Ein zweiter Tipp nimmt die Wahl zurück.
  await reps.click();
  await expect(reps).toHaveAttribute('aria-pressed', 'true');
  await reps.click();
  await expect(reps).toHaveAttribute('aria-pressed', 'false');
  await reps.click();
  await rounds.click();
  await page.getByRole('button', { name: 'Erklärung: Nächstes Mal' }).click();
  await expect(page.getByRole('dialog', { name: 'Nächstes Mal' })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);

  // Die Wahl übersteht das Schließen der App (E-206); geändert wird erst beim Speichern.
  await page.reload();
  await page.getByRole('button', { name: 'Bewerten' }).click();
  await expect(reps).toHaveAttribute('aria-pressed', 'true');
  await expect(rounds).toHaveAttribute('aria-pressed', 'true');
  expect(await store(false)).toEqual(['2 × 20', '2 × 20']);
  await page.getByRole('radiogroup', { name: 'Sterne' }).getByRole('radio', { name: '4 von 5' }).click();
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByRole('heading', { name: 'Geschafft' })).toHaveCount(0);
  expect(await store(false)).toEqual(['3 × 22', '3 × 22']);

  // Entwicklung (E-297): Bescheid, Unterschied zum letzten Mal und zurück auf den Stand von damals.
  const bar = page.getByRole('status');
  await expect(bar).toContainText('Nächstes Mal: 3 Runden, Air Squat 22 Wdh, auch am 30. Dez');
  await page.goto('./#/start/e2e-next');
  await expect(page.getByText('Seit dem letzten Mal: 2 → 3 Runden · Air Squat 20 → 22 Wdh')).toBeVisible();
  await page.getByRole('button', { name: /^Mi 23. Dez 2026/ }).click();
  await expect(page.getByRole('heading', { name: 'Seitdem geändert' })).toBeVisible();
  await page.getByRole('button', { name: 'Auf diesen Stand zurück' }).click();
  await expect(bar).toContainText('Zurück auf dem Stand vom 23. Dez');
  await expect(page.getByRole('heading', { name: 'Seitdem geändert' })).toHaveCount(0);
  expect(await store(false)).toEqual(['2 × 20', '2 × 20']);
  await bar.getByRole('button', { name: 'Rückgängig' }).click();
  await expect(page.getByRole('heading', { name: 'Seitdem geändert' })).toBeVisible();
  expect(await store(false)).toEqual(['3 × 22', '3 × 22']);

  // Wer nichts antippt, behält sein Workout, wie es ist.
  await page.goto('./#/start/e2e-next');
  await page.getByRole('button', { name: 'Starten', exact: true }).click();
  for (let i = 0; i < 3; i++) {
    await page.clock.fastForward(60_000);
    await page.getByRole('button', { name: 'Runde fertig' }).click();
  }
  await page.getByRole('radiogroup', { name: 'Gesamt-RPE' }).getByRole('radio', { name: 'RPE 6', exact: true }).click();
  await page.getByRole('radiogroup', { name: 'RPE Air Squat' }).getByRole('radio', { name: 'RPE 6', exact: true }).click();
  await expect(page.getByText('ohne Tipp bleibt alles')).toBeVisible();
  // Mit 22 statt 20 Wdh ist es eine neue Aufgabe, also noch kein zweites Mal (E-295).
  await expect(page.getByText('zum 2. Mal zu leicht')).toHaveCount(0);
  await page.getByRole('radiogroup', { name: 'Sterne' }).getByRole('radio', { name: '4 von 5' }).click();
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByRole('heading', { name: 'Geschafft' })).toHaveCount(0);
  expect(await store(false)).toEqual(['3 × 22', '3 × 22']);
  await page.goto('./#/start/e2e-next');
  await page.getByRole('button', { name: 'Starten', exact: true }).click();
  for (let i = 0; i < 3; i++) {
    await page.clock.fastForward(60_000);
    await page.getByRole('button', { name: 'Runde fertig' }).click();
  }
  await page.getByRole('radiogroup', { name: 'RPE Air Squat' }).getByRole('radio', { name: 'RPE 5', exact: true }).click();
  await expect(page.getByRole('group', { name: 'Nächstes Mal Air Squat' })).toContainText('zum 2. Mal zu leicht');
});

test('Nächstes Mal: 21-15-9 wächst als Ganzes (E-296)', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.clock.install({ time: new Date('2026-12-23T12:00:00Z') });
  await openSquats(page, 'e2e-schema', { kind: 'forTime', rounds: 3 }, false, [21, 15, 9]);
  const train = async () => {
    await page.goto('./#/start/e2e-schema');
    await page.getByRole('button', { name: 'Starten', exact: true }).click();
    for (let i = 0; i < 3; i++) {
      await page.clock.fastForward(65_000);
      await page.getByRole('button', { name: 'Runde fertig' }).click();
    }
    await page.getByRole('radiogroup', { name: 'Gesamt-RPE' }).getByRole('radio', { name: 'RPE 6', exact: true }).click();
    await page.getByRole('radiogroup', { name: 'RPE Air Squat' }).getByRole('radio', { name: 'RPE 6', exact: true }).click();
    await page.getByRole('radiogroup', { name: 'Sterne' }).getByRole('radio', { name: '4 von 5' }).click();
  };
  const schema = page.getByRole('group', { name: 'Nächstes Mal Schema' });
  const save = async () => {
    await page.getByRole('button', { name: 'Speichern' }).click();
    await expect(page.getByRole('heading', { name: 'Geschafft' })).toHaveCount(0);
  };
  await train();
  await expect(schema).toContainText('21-15-9, dann ≈ 4 statt 3 min');
  await save();
  // Nichts angetippt: keine Leiste, und beim nächsten Mal steht dasselbe da.
  await expect(page.getByRole('button', { name: 'Rückgängig' })).toHaveCount(0);
  await train();
  await schema.getByRole('button', { name: '24-18-12', exact: true }).click();
  await save();
  await page.goto('./#/start/e2e-schema');
  await expect(page.getByText('Seit dem letzten Mal: 21-15-9 → 24-18-12')).toBeVisible();
  // Doch nicht: „Rückgängig“ direkt nach dem Speichern (E-297).
  await expect(page.getByRole('status')).toContainText('Nächstes Mal: 24-18-12');
  await page.getByRole('status').getByRole('button', { name: 'Rückgängig' }).click();
  await expect(page.getByText('Seit dem letzten Mal')).toHaveCount(0);
});

test('Nächstes Mal im EMOM: Passen zwei Vorschläge nur einzeln ins Fenster, nimmt der zweite den ersten zurück (B-263)', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2026-12-23T12:00:00Z') });
  await page.goto('./#/start');
  await expect(page.getByRole('heading', { name: 'Start', level: 1 })).toBeVisible();
  const hold = (id: string, name: string, value: number) => ({
    id,
    exerciseId: id,
    name,
    measure: 'seconds',
    dose: { mode: 'fixed', value },
  });
  const format = { kind: 'everyX', intervalSec: 60, rounds: 1 };
  const entries = [hold('plank', 'Plank', 30), hold('wall-sit', 'Wall Sit', 25)];
  const modules = [{ id: 'm', role: 'Hauptteil', title: '', format, entries, transition: { kind: 'direct' } }];
  await putRows(page, 'workouts', [{ id: 'e2e-emom', name: 'Halten', status: 'saved', updatedAt: 1, v: 1, modules }]);
  await page.goto('./#/start/e2e-emom');
  await page.reload();
  await page.getByRole('button', { name: 'Starten', exact: true }).click();
  await page.clock.runFor(75_000);
  await expect(page.getByRole('heading', { name: 'Geschafft' })).toBeVisible();
  for (const name of ['Plank', 'Wall Sit'])
    await page
      .getByRole('radiogroup', { name: `RPE ${name}` })
      .getByRole('radio')
      .first()
      .click();
  const plank = page.getByRole('button', { name: '35 s', exact: true });
  const wall = page.getByRole('button', { name: '30 s', exact: true });
  await plank.click();
  await wall.click();
  await expect(wall).toHaveAttribute('aria-pressed', 'true');
  await expect(plank).toHaveAttribute('aria-pressed', 'false');
  // Was gewichen ist, kommt nicht von selbst wieder.
  await wall.click();
  await expect(wall).toHaveAttribute('aria-pressed', 'false');
  await expect(plank).toHaveAttribute('aria-pressed', 'false');
});

test('Übung gelöscht oder umgestellt: das Gewicht von damals bleibt ein Gewicht und änderbar (B-167)', async ({ page }) => {
  await page.goto('./#/start');
  await expect(page.getByRole('heading', { name: 'Start', level: 1 })).toBeVisible();
  await page.evaluate(
    () =>
      new Promise<void>((res, rej) => {
        const r = indexedDB.open('workout-builder');
        r.onerror = () => rej(r.error);
        r.onsuccess = () => {
          const tx = r.result.transaction('history', 'readwrite');
          const entry = { id: 'e', exerciseId: 'weg', name: 'Alte Übung', measure: 'reps', dose: { mode: 'fixed', value: 5 } };
          // Heute eine Übung mit Körpergewicht, damals mit Gewicht in der Hand.
          const changed = { ...entry, id: 'p', exerciseId: 'pull-up', name: 'Pull-up', load: { kg: 20 } };
          const format = { kind: 'forTime', rounds: 1 };
          const modules = [{ id: 'm', role: 'Hauptteil', title: '', format, entries: [entry, changed], transition: { kind: 'direct' } }];
          tx.objectStore('history').put({
            id: 'h',
            workoutId: 'w',
            date: '2026-12-01',
            endedAt: 1,
            grossMs: 60_000,
            results: [{ moduleIndex: 0, startMs: 0, endMs: 60_000, splitsMs: [], rounds: 1, capped: false, skipped: false }],
            workout: { id: 'w', name: 'Alt', modules },
            review: { stars: 4, rpe: {}, extraReps: {}, loads: { '0|e': { kg: 40 } } },
            v: 1,
          });
          tx.oncomplete = () => res();
          tx.onerror = () => rej(tx.error);
        };
      }),
  );
  await page.goto('./#/kalender/ergebnis/h/bearbeiten');
  await page.reload();
  const done = page.getByRole('button', { name: /Anpassen$/ });
  await expect(done).toContainText('5 Alte Übung · 40 kg');
  await done.click();
  const field = page.getByRole('dialog').getByRole('group', { name: 'Gewicht Alte Übung' }).getByRole('textbox');
  await field.fill('45');
  await field.press('Enter');
  await page.getByRole('button', { name: 'Fertig' }).click();
  await expect(done).toContainText('5 Alte Übung · 45 kg');
  await done.click();
  await page.getByRole('button', { name: 'Gewicht Pull-up mehr' }).click();
  await page.getByRole('button', { name: 'Fertig' }).click();
  await expect(done).toContainText('5 Pull-up · 22,5 kg statt 20 kg');
});

test('Warm-up hat eine eigene RPE, die Belastung ist die Summe der Teile (E-280)', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-23T12:00:00') });
  await openSquats(page, 'e2e-warm', { kind: 'amrap', durationSec: 120 }, true);
  await page.getByRole('button', { name: 'Starten', exact: true }).click();
  await page.clock.fastForward(300_000);
  await expect(page.getByRole('heading', { name: 'Geschafft' })).toBeVisible();
  await expect(page.getByText('ohne Warm-up', { exact: true })).toBeVisible();
  await expect(page.getByText('Ohne Angabe zählt die Gesamt-RPE.')).toBeVisible();

  const warm = page.getByRole('radiogroup', { name: 'RPE Warm-up · AMRAP 2:00' });
  await expect(warm.getByRole('radio')).toHaveText(['≤2', '3', '4', '5', '6', '≥7']);
  await warm.getByRole('radio', { name: 'RPE 2' }).click();
  await page.getByRole('radiogroup', { name: 'Gesamt-RPE' }).getByRole('radio', { name: 'RPE 9' }).click();
  await page.getByRole('radiogroup', { name: 'Sterne' }).getByRole('radio', { name: '4 von 5' }).click();
  await page.getByRole('button', { name: 'Erklärung: Gesamt-RPE' }).click();
  await expect(page.getByRole('dialog').getByRole('listitem')).toHaveCount(9);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);

  // Auch neu geladen, bevor es gespeichert ist (E-206).
  await page.reload();
  await page.getByRole('button', { name: 'Bewerten' }).click();
  await expect(warm.getByRole('radio', { name: 'RPE 2' })).toBeChecked();
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByRole('heading', { name: 'Geschafft' })).toHaveCount(0);

  await page.goto('./#/kalender/2026-12-23/verlauf');
  await page.getByRole('button', { name: /Squat Test/ }).click();
  const facts = page.locator('dl');
  await expect(facts).toContainText('4:00');
  await expect(facts.locator('> div').filter({ hasText: 'Belastung' })).toContainText('22');
  await expect(page.getByText('RPE ≤2')).toBeVisible();
  // Bearbeiten: dieselbe Reihe, eine andere Wahl rechnet neu.
  await page.getByRole('button', { name: 'Bearbeiten' }).click();
  await warm.getByRole('radio', { name: 'RPE 6' }).click();
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(facts.locator('> div').filter({ hasText: 'Belastung' })).toContainText('30');
});
