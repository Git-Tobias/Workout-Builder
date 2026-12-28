import { describe, expect, it } from 'vitest';
import {
  blankExercise,
  editProblems,
  finish,
  isChanged,
  resetExercises,
  resetToStandard,
  toggleTempo,
  withCategories,
  withMine,
  withStandard,
} from '../../src/core/library/edit';
import { byId, type Exercise } from '../../src/core/library/exercise';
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
  it('kein Muster doppelt; ohne Tempo geht die Übung nur nach Zeit, das ist erlaubt (E-160)', () => {
    expect(editProblems({ ...swing, patterns: ['hinge', 'hinge'] }, START_EXERCISES)).toEqual(['invalid']);
    expect(editProblems({ ...swing, tempi: [] }, START_EXERCISES)).toEqual([]);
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
});

describe('Alle Standardübungen zurücksetzen (E-274)', () => {
  const start = (id: string) => START_EXERCISES.find((e) => e.id === id) as Exercise;
  it('nennt nur Geänderte; Gewicht und Tempo zählen nicht als Änderung', () => {
    const swing = { ...start('kb-swing'), cue: 'eigener' };
    const row = { ...start('row'), tempo: { calories: 9 } };
    expect(resetExercises([swing, row, start('burpee'), blankExercise('neu')], START_EXERCISES)).toEqual([start('kb-swing')]);
  });
  it('heißt eine eigene Übung so, bleibt der geänderte Name, der Rest ist Standard', () => {
    const swing = { ...start('kb-swing'), name: 'Schwung', cue: 'eigener' };
    const own = { ...blankExercise('neu'), name: start('kb-swing').name.toUpperCase() };
    const [back] = resetExercises([swing, own], START_EXERCISES);
    expect(back).toEqual({ ...start('kb-swing'), name: 'Schwung' });
    expect(resetExercises([back as Exercise, own], START_EXERCISES)).toEqual([]);
  });
  it('kein Name steht danach zweimal da, auch wenn Namen im Kreis getauscht sind (B-253)', () => {
    const swing = { ...start('kb-swing'), name: 'Schwung' };
    const burpee = { ...start('burpee'), name: start('kb-swing').name };
    const own = { ...blankExercise('neu'), name: start('burpee').name };
    const names = (...list: Exercise[]) => {
      const back = byId(resetExercises(list, START_EXERCISES));
      return list.map((e) => (back.get(e.id) ?? e).name);
    };
    for (const list of [
      [swing, burpee, own],
      [own, burpee, swing],
    ])
      expect(new Set(names(...list)).size).toBe(3);
    // Ohne die eigene Übung geht jeder Name zurück.
    expect(names(swing, burpee)).toEqual([start('kb-swing').name, start('burpee').name]);
  });
});

describe('Meine Übungen (E-279)', () => {
  it('Lesezeichen an und aus lässt den Rest der Übung unverändert', () => {
    const marked = withMine(swing, true);
    expect(marked).toEqual({ ...swing, mine: true });
    expect(withMine(marked, false)).toEqual(swing);
  });
  it('gilt nicht als Änderung und bleibt beim Zurücksetzen, beim Speichern ebenso', () => {
    const marked = withMine(swing, true);
    expect(isChanged(marked, swing)).toBe(false);
    expect(resetExercises([marked], START_EXERCISES)).toEqual([]);
    expect(resetExercises([{ ...marked, cue: 'Hüfte' }], START_EXERCISES)).toEqual([marked]);
    expect(finish(marked).mine).toBe(true);
  });
});

describe('Kategorien wählen (E-278, E-304)', () => {
  const plain = blankExercise('x');
  it('stehen immer in derselben Reihenfolge; ohne Wahl bleibt kein leeres Feld', () => {
    const both = withCategories(plain, ['grip', 'warmup']);
    expect(both.categories).toEqual(['warmup', 'grip']);
    expect(withCategories(both, [])).toEqual(plain);
  });
  it('gehören zum Steckbrief: geändert zählt als geändert, Zurücksetzen holt sie zurück', () => {
    const standard = withCategories(plain, ['skill']);
    const changed = withCategories(standard, ['grip']);
    expect(isChanged(changed, standard)).toBe(true);
    expect(resetToStandard(changed, standard)).toEqual(standard);
  });
  it('der Startbestand hält sich an die Reihenfolge', () => {
    for (const e of START_EXERCISES) expect(withCategories(e, e.categories ?? [])).toEqual(e);
  });
});
