import { describe, expect, it } from 'vitest';
import {
  blankExercise,
  editProblems,
  finish,
  freeSecondary,
  isChanged,
  resetToStandard,
  toggleTempo,
  withStandard,
} from '../../src/core/library/edit';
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
      tempi: [],
    };
    // Ohne Tempo geht die Übung nur nach Zeit, das ist erlaubt (E-160).
    expect(editProblems(bad, START_EXERCISES)).toEqual(['secondaryIsPrimary', 'secondaryTwice']);
  });
  it('räumt beim Speichern auf: Ränder, leere Hinweise, Seitenablauf nur bei einseitig', () => {
    const out = finish({ ...swing, name: '  KB Swing ', cue: '  ', sides: 'alternating', unilateral: false, aliases: [' a ', ''] });
    expect(out.name).toBe('KB Swing');
    expect(out).not.toHaveProperty('cue');
    expect(out).not.toHaveProperty('sides');
    expect(out.aliases).toEqual(['a']);
    expect(finish({ ...swing, unilateral: true }).sides).toBe('sequential');
  });
  it('setzt auf Standard zurück und behält das Tempo (E-159)', () => {
    const own = { ...swing, tempo: { reps: 9 }, cue: 'x' };
    expect(isChanged(own, swing)).toBe(true);
    expect(isChanged({ ...swing, tempo: { reps: 9 } }, swing)).toBe(false);
    const back = resetToStandard(own, swing);
    expect(back).toMatchObject({ tempo: { reps: 9 }, cue: swing.cue });
    expect(isChanged(back, swing)).toBe(false);
    // Reihenfolge der Felder spielt keine Rolle.
    const { name, ...rest } = swing;
    expect(isChanged({ ...rest, name }, swing)).toBe(false);
  });
  it('zählt 1RM, Arbeitsgewichte und eigenes Tempo nicht als Änderung und behält sie beim Zurücksetzen', () => {
    const own = {
      ...swing,
      cue: 'x',
      oneRm: { kg: 40, date: '2026-12-17' },
      bwOneRm: { kg: 110, date: '2026-12-22' },
      weights: { heavy: 32 },
      tempoByRange: { reps: { heavy: 3 } },
    };
    expect(isChanged({ ...swing, weights: { light: 16 } }, swing)).toBe(false);
    expect(resetToStandard(own, swing)).toMatchObject({
      cue: swing.cue,
      oneRm: own.oneRm,
      bwOneRm: own.bwOneRm,
      weights: own.weights,
      tempoByRange: own.tempoByRange,
    });
  });
  it('Standard-Tempo rückt nach vorn, die anderen behalten ihre Reihenfolge (E-159, E-160)', () => {
    expect(withStandard(['calories', 'split500', 'reps'], 'split500')).toEqual(['split500', 'calories', 'reps']);
    expect(withStandard(['reps'], 'reps')).toEqual(['reps']);
  });
  it('ein Tempo ersetzt ein anderes derselben Einheit, sonst an- und abwählen (E-160, E-169)', () => {
    expect(toggleTempo(['calories', 'split500'], 'pace')).toEqual(['calories', 'pace']);
    // Je Einheit höchstens eins; das neue übernimmt die Stelle, also auch die Vorwahl (E-169).
    expect(toggleTempo(['calories', 'split500'], 'calHour')).toEqual(['calHour', 'split500']);
    expect(toggleTempo(['calories'], 'reps')).toEqual(['calories', 'reps']);
    expect(toggleTempo(['calories', 'reps'], 'calories')).toEqual(['reps']);
  });
  it('bietet nur freie Nebenmuster an', () => {
    expect(freeSecondary(swing, PATTERNS)).not.toContain('hinge');
    expect(freeSecondary(swing, PATTERNS)).not.toContain('core');
  });
});
