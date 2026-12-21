import { describe, expect, it } from 'vitest';
import { resetToStandard, withFocus } from '../../src/core/library/edit';
import { type Exercise, ownKind } from '../../src/core/library/exercise';
import { filterExercises, NO_FILTER } from '../../src/core/library/filter';
import { START_EXERCISES } from '../../src/core/library/start-exercises';
import { equipTagOf, focusOf, suggestedFocus } from '../../src/core/library/tags';

const ex = (over: Partial<Exercise>): Exercise => ({
  id: 'x',
  name: 'X',
  secondary: [],
  tempi: ['reps'],
  equipmentCount: 1,
  unilateral: false,
  tempo: {},
  mine: false,
  source: 'own',
  v: 1,
  ...over,
});

describe('Body Focus (E-169)', () => {
  it('Vorschlag aus den Mustern: Region des Hauptmusters, Ober- und Unterkörper zusammen Full', () => {
    expect(suggestedFocus(ex({ primary: 'hinge', secondary: [{ pattern: 'core', factor: 0.5 }] }))).toBe('lower');
    expect(suggestedFocus(ex({ primary: 'squat', secondary: [{ pattern: 'pushV', factor: 1 }] }))).toBe('full');
    expect(suggestedFocus(ex({ primary: 'pullV' }))).toBe('upper');
    expect(suggestedFocus(ex({ primary: 'core', secondary: [{ pattern: 'pullV', factor: 0.5 }] }))).toBe('core');
    expect(suggestedFocus(ex({ primary: 'carry' }))).toBe('full');
    expect(suggestedFocus(ex({}))).toBeUndefined();
  });
  it('eigene Wahl geht vor; der Vorschlag selbst wird nicht gemerkt und folgt weiter den Mustern', () => {
    const own = withFocus(ex({ primary: 'hinge' }), 'full');
    expect(focusOf(own)).toBe('full');
    const back = withFocus(own, 'lower');
    expect('focus' in back).toBe(false);
    expect(focusOf({ ...back, primary: 'pushH' })).toBe('upper');
  });
  it('jede Startübung hat einen Body Focus, auch Ergometer ohne Muster', () => {
    for (const e of START_EXERCISES) expect(focusOf(e), e.name).toBeDefined();
  });
  it('„Auf Standard zurücksetzen“ holt auch den Body Focus zurück', () => {
    const clean = START_EXERCISES.find((e) => e.id === 'power-clean') as Exercise;
    expect(focusOf(resetToStandard(withFocus(clean, 'upper'), clean))).toBe('full');
  });
});

describe('Equipment-Tag (E-169)', () => {
  it('folgt aus dem Equipment der Übung', () => {
    const tag = (equipment?: Exercise['equipment'], ownWeights?: boolean) =>
      equipTagOf({ ...(equipment ? { equipment } : { equipment: undefined }), ...(ownWeights === undefined ? {} : { ownWeights }) });
    expect(tag()).toBe('bodyweight');
    expect(tag('pullupBar')).toBe('bodyweight');
    expect(tag('kettlebell')).toBe('kettlebell');
    expect(tag('slamBall')).toBe('ball');
    expect(tag('sled')).toBe('oddObject');
    expect(tag('rower')).toBe('erg');
    expect(tag(ownKind('Keg'), true)).toBe('oddObject');
    expect(tag(ownKind('Turnmatte'))).toBe('bodyweight');
  });
});

describe('Filter der Übungen (E-169)', () => {
  const names = (f: Partial<typeof NO_FILTER>) => filterExercises(START_EXERCISES, { ...NO_FILTER, ...f }).map((e) => e.name);
  it('innerhalb einer Kategorie reicht ein Tag, über Kategorien hinweg müssen alle passen', () => {
    const both = names({ focus: ['upper', 'full'], equip: ['kettlebell'] });
    expect(both).toEqual(expect.arrayContaining(['Single Arm KB Row', 'KB Thruster']));
    expect(both).not.toContain('KB Swing');
    expect(both).not.toContain('Push-up');
    expect(names({ equip: ['erg'] })).toEqual(['Airbike', 'BikeErg', 'Row', 'SkiErg']);
  });
});
