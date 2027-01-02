import { expect, putRows, test } from './test';

// Tabelle „Tasten × Zustand“ aus docs/spezifikation/timer.md, Zeile für Zeile (P-01): In jedem Zustand steht an der Haupttaste,
// was sie tut, und sie tut genau das.
const entries = [
  { id: 'a', name: 'Push-up', measure: 'reps', dose: { mode: 'fixed', value: 10 } },
  { id: 'b', name: 'Air Squat', measure: 'reps', dose: { mode: 'fixed', value: 15 } },
];
const rest = { kind: 'rest', sec: 20 };
const module = (id: string, title: string, format: object, transition: object = rest) => ({
  id,
  role: 'Hauptteil',
  title,
  format,
  transition,
  entries: entries.map((e) => ({ ...e, id: `${id}${e.id}` })),
});
const WORKOUT = {
  id: 'tasten',
  name: 'Alle Tasten',
  status: 'saved',
  updatedAt: 1,
  v: 1,
  modules: [
    module('m1', '', { kind: 'forTime', rounds: 2, roundRestSec: 30 }),
    module('m2', '', { kind: 'amrap', durationSec: 60 }),
    module('m3', '', { kind: 'everyX', intervalSec: 60, rounds: 2 }),
    module('m4', '', { kind: 'forTime', rounds: 1 }),
    module('m5', '', { kind: 'intervals', workSec: 30, restSec: 10, rounds: 2, skipLastRest: false }, { kind: 'direct' }),
  ],
};

test('Haupttaste: Beschriftung und Wirkung in jedem Zustand (P-01)', async ({ page }) => {
  await page.clock.install();
  await page.goto('./#/start');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await putRows(page, 'workouts', [WORKOUT]);
  await page.goto('./#/start/tasten');
  await page.reload();
  await expect(page.getByRole('button', { name: 'Starten', exact: true })).toBeVisible();
  // Ab hier läuft die Uhr nur auf Befehl, sonst hinge das Ergebnis am Tempo des Rechners.
  await page.clock.pauseAt(Date.now() + 3_600_000);
  await page.getByRole('button', { name: 'Starten', exact: true }).click();

  const main = page.locator('.controls .main');
  const status = page.locator('.timer');
  // Am PC steht „Leertaste“ mit in der Taste, am Handy ist es nur versteckt.
  const sees = (label: string) => expect(main).toHaveText(new RegExp(`^${label.replace('+', '\\+')}(Leertaste)?$`));
  const wait = (sec: number) => page.clock.runFor(sec * 1000);
  /** Gleich getippt, also in der Sekunde, in der die Taste noch nichts tut (E-344). */
  const tooSoon = async (label: string) => {
    await sees(label);
    await main.click();
    await sees(label);
  };
  const press = async (label: string) => {
    await wait(1);
    await sees(label);
    await main.click();
  };

  // Vorlauf
  await expect(status).toContainText('Gleich geht’s los');
  await tooSoon('Weiter');
  await press('Weiter');
  await expect(status).toContainText('Runde 1 von 2');
  await tooSoon('Runde fertig');
  await expect(status).toContainText('Runde 1 von 2');

  // Pausiert, aus der Arbeit heraus und wieder zurück
  await sees('Runde fertig');
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  await wait(20);
  await press('Fortsetzen');
  await tooSoon('Runde fertig');
  await expect(status).toContainText('Runde 1 von 2');

  // For Time: Runde fertig → Pause; in der ersten Sekunde überspringt „Weiter“ nichts (E-186)
  await press('Runde fertig');
  await tooSoon('Weiter');
  await press('Weiter');
  await expect(status).toContainText('Runde 2 von 2');
  await press('Runde fertig');

  // Übergang zum nächsten Modul
  await wait(2);
  await expect(status).toContainText('Gleich: Hauptteil');
  await press('Weiter');

  // AMRAP zählt Runden, das Modul endet nur über die Zeit
  await press('Runde +1');
  await tooSoon('Runde +1');
  await expect(status).toContainText('Runde 2');
  await press('Runde +1');
  await expect(status).toContainText('Runde 3');
  await sees('Runde +1');
  await wait(61);
  await press('Weiter');

  // EMOM: Der Rest des Fensters ist Pause, die Taste so lange gesperrt (E-039)
  await press('Runde fertig');
  await sees('Runde fertig');
  await expect(main).toBeDisabled();
  await wait(60);
  await expect(main).toBeEnabled();
  await wait(61);
  await press('Weiter');

  // Nur eine Runde: Die Taste beendet das Modul und heißt auch so (E-301)
  await press('Fertig');
  await wait(2);
  await press('Weiter');

  // Zeitgesteuert: keine Taste; in der Pause „Weiter“, im letzten Abschnitt „Fertig“
  await expect(status).toContainText('Läuft automatisch');
  await expect(page.locator('.controls button.main')).toHaveCount(0);
  await wait(31);
  await press('Weiter');
  await expect(status).toContainText('Runde 2 von 2');
  await wait(31);
  await press('Fertig');
  await expect(page.getByRole('heading', { name: 'Geschafft' })).toBeVisible();
  await expect(page.getByText('vorzeitig beendet')).toHaveCount(0);
});
