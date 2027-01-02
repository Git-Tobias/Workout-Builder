import { expect, type Page } from './test';

// Alle Seiten und die wichtigsten Blätter mit den Testdaten. Eine neue Seite oder ein neues Blatt kommt hier dazu.
export const DAY = '2026-12-25';
export const PAGES = [
  '#/heute',
  '#/bibliothek/uebungen',
  '#/bibliothek/uebung/kb-swing',
  '#/bibliothek/uebung/kb-swing/bearbeiten',
  '#/bibliothek/uebung/pull-up',
  '#/bibliothek/uebung/row',
  '#/bibliothek/workouts',
  '#/bibliothek/workout/test-w-karussell',
  '#/start',
  '#/start/test-w-karussell',
  '#/start/std-murph',
  `#/kalender/${DAY}`,
  `#/kalender/${DAY}/planen`,
  `#/kalender/${DAY}/monat`,
  `#/kalender/${DAY}/fortschritt`,
  `#/kalender/${DAY}/verlauf`,
  `#/kalender/${DAY}/ziele`,
  `#/kalender/${DAY}/nachtragen`,
  '#/kalender/ergebnis/test-mal-1',
  '#/kalender/ergebnis/test-mal-1/bearbeiten',
  '#/profil',
  '#/profil/orte',
  '#/profil/ort/test-ort-box',
  '#/profil/ort/test-ort-box/auswahl',
  '#/profil/ort/test-ort-box/equipment/eq-barbell',
  '#/profil/ort/test-ort-box/equipment/eq-kettlebell',
  '#/profil/ort/test-ort-box/scheiben/test-satz-box',
];
/** Seite und die Taste, die dort ein Blatt öffnet. */
export const SHEETS: readonly (readonly [string, string | RegExp])[] = [
  ['#/bibliothek/uebungen', 'Filter'],
  ['#/bibliothek/workouts', 'Filter'],
  ['#/bibliothek/uebung/kb-swing', /^Heavy/],
  ['#/bibliothek/uebung/kb-swing', /^Ausführung/],
  ['#/bibliothek/uebung/kb-swing', 'Pausieren'],
  ['#/bibliothek/uebung/kb-swing/bearbeiten', /^Equipment:/],
  ['#/bibliothek/workout/test-w-karussell', /^Hauptteil/],
  ['#/bibliothek/workout/test-w-karussell', /Farmer Carry/],
  ['#/bibliothek/workout/test-w-karussell', 'Als Text'],
  ['#/bibliothek/workout/test-w-rudern', 'Modul'],
  [`#/kalender/${DAY}/planen`, /^Workout hinzufügen · So/],
  [`#/kalender/${DAY}/fortschritt`, /^Zeitraum/],
  [`#/kalender/${DAY}/monat`, 'Mesozyklus anlegen'],
  ['#/start/test-plan-1', 'Umplanen'],
  ['#/profil', /^Körpergewicht/],
  ['#/profil', /^Pausiert/],
  ['#/profil', /^Standardinhalte/],
  ['#/profil', /^Fehlerbericht/],
  ['#/start/std-fran', /^Sammlungen/],
  ['#/start/std-fran', /Thruster/],
  ['#/start/test-w-karussell', 'Leichter oder schwerer'],
  ['#/profil', 'Erklärung: So wählt die App aus'],
  ['#/bibliothek/uebung/kb-swing', 'Erklärung: Last'],
  ['#/bibliothek/uebung/pull-up', 'Erklärung: Last'],
  ['#/start/test-w-karussell', 'Erklärung: So schätzt die App'],
  [`#/kalender/${DAY}`, 'Erklärung: Belastung'],
  [`#/kalender/${DAY}/nachtragen`, 'Erklärung: Gesamt-RPE'],
];

/** Uhr auf den Tag der Testdaten, dann die Testdaten laden. */
export async function loadTestData(page: Page) {
  await page.clock.install({ time: new Date(`${DAY}T10:00:00`) });
  await page.goto('./#/profil');
  await page.getByRole('button', { name: 'Testdaten laden' }).click();
  await expect(page.getByText('Geladen am 25. Dez.')).toBeVisible();
  // Die Karte liegt weit unten; ohne das hinge die Stelle der nächsten Seite davon ab, wie lang Profil ist.
  await page.evaluate(() => scrollTo(0, 0));
}

/** Öffnet das Blatt hinter der Taste `name` auf der Seite `url`. */
export async function openSheet(page: Page, [url, name]: (typeof SHEETS)[number]) {
  await page.goto(`./${url}`);
  await page
    .getByRole('main')
    .getByRole('button', { name, exact: typeof name === 'string' })
    .first()
    .click();
  await expect(page.getByRole('dialog')).toBeVisible();
}
