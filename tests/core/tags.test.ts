import { describe, expect, it } from 'vitest';
import { resetToStandard, withFocus } from '../../src/core/library/edit';
import { type Exercise, familyOf, ownKind, parseExercise } from '../../src/core/library/exercise';
import { filterExercises, NO_FILTER } from '../../src/core/library/filter';
import { START_EXERCISES } from '../../src/core/library/start-exercises';
import { equipTagOf, focusOf, mainFocusOf, suggestedFocus, toggleFocus, togglePattern } from '../../src/core/library/tags';

const ex = (over: Partial<Exercise>): Exercise => ({
  id: 'x',
  name: 'X',
  patterns: [],
  tempi: ['reps'],
  equipmentCount: 1,
  unilateral: false,
  tempo: {},
  source: 'own',
  v: 1,
  ...over,
});

describe('Body Focus (E-169, E-193)', () => {
  it('Vorschlag aus den Mustern, der Hauptfokus aus dem ersten', () => {
    expect(suggestedFocus(ex({ patterns: ['hinge', 'core'] }))).toEqual(['lower', 'core']);
    expect(suggestedFocus(ex({ patterns: ['pushV', 'pullV'] }))).toEqual(['upper']);
    expect(suggestedFocus(ex({ patterns: ['pullV'] }))).toEqual(['upper']);
    expect(suggestedFocus(ex({ patterns: ['lunge', 'jump'] }))).toEqual(['lower']);
    expect(suggestedFocus(ex({}))).toEqual([]);
  });
  it('Full steht allein: Ober- und Unterkörper zusammen, Carry auch mit Core', () => {
    expect(suggestedFocus(ex({ patterns: ['squat', 'pushV', 'core'] }))).toEqual(['full']);
    expect(suggestedFocus(ex({ patterns: ['core', 'carry'] }))).toEqual(['full']);
  });
  it('eigene Wahl geht vor; der Vorschlag selbst wird nicht gemerkt und folgt weiter den Mustern', () => {
    const own = withFocus(ex({ patterns: ['hinge'] }), ['full']);
    expect(focusOf(own)).toEqual(['full']);
    const back = withFocus(own, ['lower']);
    expect('focus' in back).toBe(false);
    expect(focusOf({ ...back, patterns: ['pushH'] })).toEqual(['upper']);
    expect('focus' in withFocus(own, [])).toBe(false);
  });
  it('Hauptfokus bleibt vorn, die weiteren stehen in fester Reihenfolge', () => {
    const e = withFocus(ex({ patterns: ['hinge'] }), ['core', 'lower', 'upper']);
    expect(e.focus).toEqual(['core', 'upper', 'lower']);
    expect(mainFocusOf(e)).toBe('core');
  });
  it('An- und Abwählen: Full wählt die anderen ab und umgekehrt', () => {
    expect(toggleFocus(['lower', 'core'], 'full')).toEqual(['full']);
    expect(toggleFocus(['full'], 'upper')).toEqual(['upper']);
    expect(toggleFocus(['upper'], 'core')).toEqual(['upper', 'core']);
    expect(toggleFocus(['upper', 'core'], 'upper')).toEqual(['core']);
    expect(toggleFocus(['full'], 'full')).toEqual([]);
  });
  it('gespeichert wird nur Gültiges: nicht leer, nichts doppelt, Full nur allein', () => {
    const ok = (focus: Exercise['focus']) => parseExercise({ ...ex({}), focus }).ok;
    expect(ok(['upper', 'core'])).toBe(true);
    expect(ok(['full'])).toBe(true);
    expect(ok([])).toBe(false);
    expect(ok(['core', 'core'])).toBe(false);
    expect(ok(['full', 'core'])).toBe(false);
  });
  it('jede Startübung ist gültig und hat einen Hauptfokus, auch Ergometer ohne Muster', () => {
    for (const e of START_EXERCISES) {
      expect(parseExercise(e).ok, e.name).toBe(true);
      expect(mainFocusOf(e), e.name).toBeDefined();
    }
  });
  it('„Auf Standard zurücksetzen“ holt auch den Body Focus zurück', () => {
    const clean = START_EXERCISES.find((e) => e.id === 'power-clean') as Exercise;
    expect(focusOf(resetToStandard(withFocus(clean, ['upper']), clean))).toEqual(['full']);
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

describe('Bewegungsmuster wählen: bei Push und Pull nur eine Richtung (E-268)', () => {
  it('die eine Richtung wählt die andere ab, in beide Richtungen', () => {
    expect(togglePattern(['pushH'], 'pushV')).toEqual(['pushV']);
    expect(togglePattern(['pushV'], 'pushH')).toEqual(['pushH']);
    expect(togglePattern(['pullH'], 'pullV')).toEqual(['pullV']);
    expect(togglePattern(['pullV'], 'pullH')).toEqual(['pullH']);
  });
  it('verschiedene Muster bleiben frei kombinierbar, in fester Reihenfolge', () => {
    expect(togglePattern(['pushV', 'pullH'], 'squat')).toEqual(['squat', 'pushV', 'pullH']);
    expect(togglePattern(['squat', 'pushH', 'pullH'], 'pushV')).toEqual(['squat', 'pushV', 'pullH']);
  });
  it('nochmal tippen wählt ab, auch das letzte', () => {
    expect(togglePattern(['hinge', 'pushH'], 'pushH')).toEqual(['hinge']);
    expect(togglePattern(['pushH'], 'pushH')).toEqual([]);
  });
  it('ältere Übung mit beiden: Abwählen lässt die andere stehen, ein anderes Muster ändert daran nichts', () => {
    expect(togglePattern(['pushH', 'pushV'], 'pushH')).toEqual(['pushV']);
    expect(togglePattern(['pushH', 'pushV'], 'squat')).toEqual(['squat', 'pushH', 'pushV']);
  });
  it('mitgelieferte Übungen haben je Muster höchstens eine Richtung', () => {
    const twice = START_EXERCISES.filter((e) => new Set(e.patterns.map(familyOf)).size < e.patterns.length);
    expect(twice.map((e) => e.name)).toEqual([]);
  });
});

describe('Filter der Übungen: alles Gewählte muss passen (E-193)', () => {
  const names = (f: Partial<typeof NO_FILTER>) => filterExercises(START_EXERCISES, { ...NO_FILTER, ...f }).map((e) => e.name);
  it('Bewegungsmuster: Squat und Push findet Thruster, nicht Air Squat oder Push-up', () => {
    const hits = names({ families: ['squat', 'push'] });
    expect(hits).toContain('Thruster');
    expect(hits).not.toContain('Air Squat');
    expect(hits).not.toContain('Push-up');
  });
  it('Body Focus: alle gewählten, auch die weiteren zählen', () => {
    const hits = names({ focus: ['upper', 'core'] });
    expect(hits).toEqual(expect.arrayContaining(['Push-up', 'Toes-to-Bar']));
    expect(hits).not.toContain('Pull-up');
    expect(hits).not.toContain('Thruster');
    expect(names({ focus: ['upper'] })).not.toContain('Thruster');
  });
  it('Upper, Lower und Core zusammen ist der ganze Körper, also Full', () => {
    expect(names({ focus: ['upper', 'lower', 'core'] })).toEqual(names({ focus: ['full'] }));
  });
  it('Upper und Lower zusammen findet auch Full', () => {
    expect(names({ focus: ['upper', 'lower'] })).toEqual(expect.arrayContaining(['Push Press', 'Thruster', 'Row']));
    expect(names({ focus: ['upper', 'lower'] })).not.toContain('Push-up');
  });
  it('Equipment: eines der gewählten reicht, über Kategorien hinweg müssen alle passen', () => {
    expect(names({ equip: ['erg'] })).toEqual(['Airbike', 'BikeErg', 'Row', 'SkiErg']);
    const hits = names({ focus: ['upper'], equip: ['kettlebell', 'dumbbell'] });
    expect(hits).toEqual(expect.arrayContaining(['Single Arm KB Row', 'Renegade Row']));
    expect(hits).not.toContain('KB Swing');
    expect(hits).not.toContain('Push-up');
  });
});
