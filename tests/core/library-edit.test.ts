import { describe, expect, it } from 'vitest';
import { blankExercise, editProblems, finish, freeSecondary, isChanged, resetToStandard } from '../../src/core/library/edit';
import { PATTERNS } from '../../src/core/library/exercise';
import { START_EXERCISES } from '../../src/core/library/start-exercises';

const swing = START_EXERCISES.find((e) => e.id === 'kb-swing');
if (!swing) throw new Error('KB Swing fehlt');

describe('Steckbrief bearbeiten (M2.2)', () => {
  it('meldet fehlenden und doppelten Namen, Groß-/Kleinschreibung egal', () => {
    expect(editProblems(blankExercise('n1'), START_EXERCISES)).toContain('nameMissing');
    expect(editProblems({ ...blankExercise('n1'), name: 'kb swing ' }, START_EXERCISES)).toContain('nameTaken');
    // Die eigene Übung kollidiert nicht mit sich selbst.
    expect(editProblems(swing, START_EXERCISES)).toEqual([]);
  });
  it('erkennt Nebenmuster gleich Hauptmuster, doppelte Nebenmuster und fehlende Messart', () => {
    const bad = {
      ...swing,
      secondary: [
        { pattern: 'hinge' as const, factor: 0.5 },
        { pattern: 'hinge' as const, factor: 1 },
      ],
      measures: [],
    };
    expect(editProblems(bad, START_EXERCISES)).toEqual(['secondaryIsPrimary', 'secondaryTwice', 'noMeasure']);
  });
  it('räumt beim Speichern auf: Ränder, leere Hinweise, Seitenablauf nur bei einseitig', () => {
    const out = finish({ ...swing, name: '  KB Swing ', cue: '  ', sides: 'alternating', unilateral: false, aliases: [' a ', ''] });
    expect(out.name).toBe('KB Swing');
    expect(out).not.toHaveProperty('cue');
    expect(out).not.toHaveProperty('sides');
    expect(out.aliases).toEqual(['a']);
    expect(finish({ ...swing, unilateral: true }).sides).toBe('sequential');
  });
  it('setzt auf Standard zurück und behält „Meine Übungen“ (E-058)', () => {
    const mine = { ...swing, tempo: 9, cue: 'x', mine: false };
    expect(isChanged(mine, swing)).toBe(true);
    const back = resetToStandard(mine, swing);
    expect(back).toMatchObject({ tempo: swing.tempo, cue: swing.cue, mine: false });
    expect(isChanged(back, swing)).toBe(false);
    // Reihenfolge der Felder spielt keine Rolle.
    const { name, ...rest } = swing;
    expect(isChanged({ ...rest, name }, swing)).toBe(false);
  });
  it('zählt 1RM, Arbeitsgewichte und eigenes Tempo nicht als Änderung und behält sie beim Zurücksetzen', () => {
    const own = { ...swing, cue: 'x', oneRm: { kg: 40, date: '2026-12-17' }, weights: { heavy: 32 }, tempoByRange: { heavy: 3 } };
    expect(isChanged({ ...swing, weights: { light: 16 } }, swing)).toBe(false);
    expect(resetToStandard(own, swing)).toMatchObject({
      cue: swing.cue,
      oneRm: own.oneRm,
      weights: own.weights,
      tempoByRange: own.tempoByRange,
    });
  });
  it('bietet nur freie Nebenmuster an', () => {
    expect(freeSecondary(swing, PATTERNS)).not.toContain('hinge');
    expect(freeSecondary(swing, PATTERNS)).not.toContain('core');
  });
});
