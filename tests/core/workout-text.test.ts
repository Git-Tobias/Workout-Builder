import { describe, expect, it } from 'vitest';
import { findExercise, similarExercises } from '../../src/core/library/match';
import { START_EXERCISES } from '../../src/core/library/start-exercises';
import type { Entry } from '../../src/core/timer/model';
import { SAMPLE_WORKOUTS } from '../../src/core/timer/samples';
import { linkExercises, newModule, newWorkout } from '../../src/core/workout/edit';
import { parseStoredWorkout } from '../../src/core/workout/schema';
import { startWorkouts } from '../../src/core/workout/start-workouts';
import { parseWorkoutText, workoutToText } from '../../src/core/workout/text';

const exercises = START_EXERCISES;
let n = 0;
const opts = { exercises, equipLabel: () => 'Gerät', newId: () => `id${++n}` };

describe('Übungen beim Namen finden', () => {
  it('Schreibweise, Mehrzahl, Wortfolge und bekannte Zusätze', () => {
    expect(findExercise('Push Ups', exercises)?.name).toBe('Push-up');
    expect(findExercise('pull up', exercises)?.name).toBe('Pull-up');
    expect(findExercise('Air Bike', exercises)?.name).toBe('Airbike');
    expect(findExercise('KB Snatch (Single Arm)', exercises)?.name).toBe('KB Snatch');
    expect(findExercise('Kettlebell Swing', exercises)?.name).toBe('KB Swing');
  });
  it('rät nicht: andere Wörter bleiben unbekannt, mit ähnlichen Vorschlägen', () => {
    expect(findExercise('KB Side-Swing Halo', exercises)).toBeUndefined();
    expect(similarExercises('KB Side-Swing Halo', exercises).map((e) => e.name)).toContain('KB Swing');
    // Viele Übungen teilen nur „Squat“: dann entscheidet die Schreibweise.
    expect(similarExercises('Gobblet Squat', exercises)[0]?.name).toBe('Goblet Squat');
  });
});

describe('Text-Schnelleingabe (E-067)', () => {
  it('liest Tobis Schreibweise: Buy-in mit Übung in der Zeile, X Rounds = AMRAP, Lasten, Seiten, Buy-out', () => {
    const text = [
      'Hinge & Push',
      'Buy in: Tabata Airbike',
      'X Rounds:',
      '- 15x KB Swing w/ 24kg',
      '- 15 Push Ups',
      '- 6 Pull Ups w/ BW',
      '- 7x KB Snatch (Single Arm) w/ 12kg alternating',
      '- 10x KB Thruster w/ 2x12 kg',
      '- 8 Side Swing Halo',
      'Buy out: 20 cal Airbike',
    ].join('\n');
    const r = parseWorkoutText(text, opts);
    expect(r.name).toBe('Hinge & Push');
    expect(r.modules.map((m) => [m.role, m.format.kind])).toEqual([
      ['Buy-in', 'intervals'],
      ['Hauptteil', 'amrap'],
      ['Buy-out', 'forTime'],
    ]);
    const [buyIn, main, buyOut] = r.modules;
    expect(buyIn?.entries[0]).toMatchObject({ name: 'Airbike', measure: 'calories', dose: { mode: 'max' } });
    expect(main?.entries.map((e) => e.name)).toEqual(['KB Swing', 'Push-up', 'Pull-up', 'KB Snatch', 'KB Thruster', 'Side Swing Halo']);
    expect(main?.entries[0]).toMatchObject({ dose: { mode: 'fixed', value: 15 }, load: { range: 'Light', kg: 24 } });
    // „w/ BW“ = nur Körpergewicht mit Bereich aus den Wdh (E-157).
    expect(main?.entries[2]?.load).toEqual({ range: 'Heavy', kind: 'bodyweight' });
    expect(main?.entries[3]).toMatchObject({ sides: 'alternating', load: { kg: 12 } });
    expect(main?.entries[4]?.load).toMatchObject({ kg: 12, count: 2 });
    expect(buyOut?.entries[0]).toMatchObject({ name: 'Airbike', measure: 'calories', dose: { mode: 'fixed', value: 20 } });
    expect(r.unknown).toEqual([{ line: 9, name: 'Side Swing Halo', suggestions: expect.arrayContaining(['KB Swing']) }]);
  });
  it('Schema aus der Kopfzeile oder aus der ersten Übung; Vielfache werden zum Faktor; Cap, EMOM, Pause', () => {
    const r = parseWorkoutText(
      [
        'For Time, Cap 12',
        '21-15-9 Thruster w/ 40kg',
        '42-30-18 Double Under',
        '200 m Run',
        'Pause 2',
        'E3MOM x 5',
        '5 Burpee',
        'AMRAP 7:30',
        'max Wall Ball',
      ].join('\n'),
      opts,
    );
    const [ft, pause, emom, amrap] = r.modules;
    expect(ft?.format).toEqual({ kind: 'forTime', rounds: 3, capSec: 720 });
    expect(ft?.schema).toEqual([21, 15, 9]);
    expect(ft?.entries.map((e) => e.dose)).toEqual([
      { mode: 'schema', factor: 1 },
      { mode: 'schema', factor: 2 },
      { mode: 'fixed', value: 200 },
    ]);
    expect(ft?.entries[2]?.measure).toBe('meters');
    expect(pause?.format).toEqual({ kind: 'rest', durationSec: 120 });
    expect(emom?.format).toEqual({ kind: 'everyX', intervalSec: 180, rounds: 5 });
    expect(amrap?.format).toEqual({ kind: 'amrap', durationSec: 450 });
    expect(amrap?.entries[0]?.dose).toEqual({ mode: 'max' });
  });
  it('ohne Last nimmt sie das Arbeitsgewicht des Bereichs (E-070); Übungen vor jedem Kopf landen in einem AMRAP', () => {
    const swing = exercises.find((e) => e.name === 'KB Swing');
    const withWeights = exercises.map((e) => (e === swing ? { ...e, weights: { light: 16, moderate: 24 } } : e));
    const r = parseWorkoutText('15x KB Swing', { ...opts, exercises: withWeights });
    expect(r.name).toBeUndefined();
    expect(r.modules[0]?.format.kind).toBe('amrap');
    expect(r.modules[0]?.entries[0]?.load).toEqual({ range: 'Light', fromRange: true, kg: 16 });
  });
  it('Text hin und zurück ergibt dasselbe Workout (Beispiele)', () => {
    const strip = (m: (typeof SAMPLE_WORKOUTS)[number]['modules'][number]) => ({
      role: m.role,
      format: m.format,
      schema: m.schema,
      entries: m.entries.map((e) => ({
        name: e.name,
        measure: e.measure,
        dose: e.dose,
        kg: e.load?.kg,
        count: e.load?.count,
        sides: e.sides,
      })),
    });
    for (const w of SAMPLE_WORKOUTS) {
      const linked = linkExercises(w, exercises);
      const back = parseWorkoutText(workoutToText(linked), opts);
      expect(back.name).toBe(w.name);
      expect(back.modules.map(strip)).toEqual(linked.modules.map(strip));
    }
  });
});

describe('Startbestand der Workout-Bibliothek (E-118)', () => {
  const all = startWorkouts(exercises, () => 'Gerät');
  it('jede Vorlage liest sich vollständig: keine unbekannte Übung, mindestens ein Modul mit Übungen', () => {
    for (const s of all) {
      expect(s.unknown, s.workout.name).toEqual([]);
      expect(
        s.workout.modules.some((m) => m.entries.length > 0),
        s.workout.name,
      ).toBe(true);
    }
    expect(new Set(all.map((s) => s.workout.id)).size).toBe(all.length);
  });
  it('Stichproben: Fran, Murph mit Weste, Mary abwechselnd', () => {
    const by = (n: string) => all.find((s) => s.workout.name === n)?.workout;
    expect(by('Fran')?.modules[0]).toMatchObject({ format: { kind: 'forTime', rounds: 3 }, schema: [21, 15, 9] });
    expect(by('Fran')?.modules[0]?.entries[0]?.load).toMatchObject({ kg: 42.5 });
    expect(by('Murph')?.modules[0]?.entries.every((e) => e.load?.kind === 'added' && e.load.kg === 9)).toBe(true);
    expect(by('Mary')?.modules[0]?.entries[1]).toMatchObject({ name: 'Pistol', sides: 'alternating', dose: { mode: 'fixed', value: 5 } });
  });
});

describe('Zusatz im Text (E-156, B-058)', () => {
  it('Zusatz-Equipment bleibt beim Text hin und zurück erhalten', () => {
    const r = parseWorkoutText('AMRAP 10\n- 5 Pull-up w/ +10kg Weight Vest\n- 5 Pull-up w/ -25kg Band\n- 5 Pull-up w/ +5kg', opts);
    const loads = r.modules[0]?.entries.map((e) => e.load);
    expect(loads).toEqual([
      { kind: 'added', kg: 10, via: 'vest' },
      { kind: 'assist', kg: 25, via: 'band' },
      { kind: 'added', kg: 5 },
    ]);
    const again = parseWorkoutText(workoutToText({ id: 'w', name: 'Test', modules: r.modules }), opts);
    expect(again.modules[0]?.entries.map((e) => e.load)).toEqual(loads);
    expect(r.modules[0]?.entries[0]?.name).toBe('Pull-up');
  });
  it('B-063, E-176: getippter Zusatz bleibt fest; was aus dem Steckbrief kam und gleich bleibt, folgt weiter', () => {
    const text = 'AMRAP 10\n- 10 Pull-up w/ +20kg\n- 10 Pull-up w/ +10kg\n- 10 Pull-up w/ BW';
    const typed = parseWorkoutText(text, { ...opts, bodyweight: 80 }).modules[0]?.entries ?? [];
    expect(typed.map((e) => e.load?.total)).toEqual([undefined, undefined, undefined]);
    // Der erste Eintrag kam aus „Heavy“ (100 kg): Bereich und Gesamtlast überstehen den Text, auch bei neuem Körpergewicht.
    const before = typed.map((e, i) =>
      i === 0 ? { ...e, load: { range: 'Heavy', fromRange: true, kind: 'added', kg: 20, total: 100 } as const } : e,
    );
    const again = parseWorkoutText(text, {
      ...opts,
      bodyweight: 75,
      before: [{ ...newModule('m'), entries: before }],
    }).modules[0]?.entries.map((e) => e.load);
    expect(again?.[0]).toMatchObject({ range: 'Heavy', kg: 20, total: 100 });
    expect(again?.slice(1).map((l) => l?.total)).toEqual([undefined, undefined]);
  });
  it('B-094: Textzeilen gehören zu ihren bisherigen Einträgen, auch wenn sich ein Gewicht an ein anderes angleicht', () => {
    const wod = (...kg: number[]) => `AMRAP 10\n${kg.map((x) => `- 10 Pull-up w/ +${x}kg`).join('\n')}`;
    /** Einträge vor dem Text; `heavy` ist der aus „Heavy“ mit 100 kg gesamt, alle anderen sind von Hand. */
    const entriesOf = (heavy: number, ...kg: number[]) =>
      (parseWorkoutText(wod(...kg), opts).modules[0]?.entries ?? []).map((e, i) =>
        i === heavy ? { ...e, load: { range: 'Heavy', fromRange: true, kind: 'added', kg: 20, total: 100 } as const } : e,
      );
    const totals = (old: Entry[], ...kg: number[]) =>
      parseWorkoutText(wod(...kg), { ...opts, before: [{ ...newModule('m'), entries: old }] }).modules[0]?.entries.map(
        (e) => e.load?.total,
      );
    // Zwei gleiche Lasten: jede bleibt, was sie war.
    expect(totals(entriesOf(0, 20, 20), 20, 20)).toEqual([100, undefined]);
    expect(totals(entriesOf(1, 20, 20), 20, 20)).toEqual([undefined, 100]);
    // Von Hand auf denselben Wert geändert.
    expect(totals(entriesOf(1, 10, 20), 20, 20)).toEqual([undefined, 100]);
    expect(totals(entriesOf(0, 20, 10), 20, 20)).toEqual([100, undefined]);
    // Zeile davor eingefügt oder gelöscht.
    expect(totals(entriesOf(1, 10, 20), 20, 10, 20)).toEqual([undefined, undefined, 100]);
    expect(totals(entriesOf(1, 10, 20), 20)).toEqual([100]);
  });
  it('nur BW bleibt als „w/ BW“ erhalten (E-157)', () => {
    const r = parseWorkoutText('AMRAP 10\n- 5 Pull-up w/ BW', opts);
    expect(r.modules[0]?.entries[0]?.load).toEqual({ range: 'Heavy', kind: 'bodyweight' });
    const text = workoutToText({ id: 'w', name: 'Test', modules: r.modules });
    expect(text).toContain('5x Pull-up w/ BW');
    expect(parseWorkoutText(text, opts).modules[0]?.entries[0]?.load).toEqual({ range: 'Heavy', kind: 'bodyweight' });
  });
});

describe('Notiz je Übung (E-049, B-220)', () => {
  const noted = parseWorkoutText('# Notizen\nAMRAP 12\n- 15x KB Swing\n- 10x Push-up\n- 5x Burpee', opts).modules.map((m) => ({
    ...m,
    entries: m.entries.map((e) => ({ ...e, note: `Notiz zu ${e.name}` })),
  }));
  const notes = (text: string) =>
    parseWorkoutText(text, { ...opts, before: noted }).modules.flatMap((m) => m.entries.map((e) => [e.name, e.note]));

  it('steht nicht im Text und bleibt beim Übernehmen an ihrer Übung, auch mit neuer Menge und an anderer Stelle', () => {
    expect(workoutToText({ id: 'w', name: 'Notizen', modules: noted })).not.toContain('Notiz zu');
    expect(notes('AMRAP 12\n- 5x Burpee\n- 20x KB Swing\n- 10x Push-up')).toEqual([
      ['Burpee', 'Notiz zu Burpee'],
      ['KB Swing', 'Notiz zu KB Swing'],
      ['Push-up', 'Notiz zu Push-up'],
    ]);
  });
  it('eine andere Übung an derselben Stelle bekommt sie nicht', () => {
    expect(notes('AMRAP 12\n- 15x Sit-up\n- 10x Push-up')).toEqual([
      ['Sit-up', undefined],
      ['Push-up', 'Notiz zu Push-up'],
    ]);
  });
  it('passt mit bis zu 140 Zeichen in ein gespeichertes Workout', () => {
    const stored = (note: string) =>
      parseStoredWorkout({
        ...newWorkout('w', 'm', 0),
        modules: noted.map((m) => ({ ...m, entries: m.entries.map((e) => ({ ...e, note })) })),
      });
    expect(stored('x'.repeat(140))).toMatchObject({ ok: true });
    expect(stored('x'.repeat(141))).toMatchObject({ ok: false });
  });
});

describe('Ziel-Tempo im Text (E-160)', () => {
  it('liest cal/h und die Schreibweise der Oberfläche „min/500 m“ (E-169)', () => {
    const exercises = opts.exercises.map((e) => (e.name === 'Airbike' ? { ...e, tempi: ['calHour' as const] } : e));
    const r = parseWorkoutText('For Time\n- 20 cal Airbike @ 900 cal/h\n- 500m Row @ 2:00 min/500 m', { ...opts, exercises });
    expect(r.modules[0]?.entries.map((e) => e.name)).toEqual(['Airbike', 'Row']);
    expect(r.modules[0]?.entries.map((e) => e.target)).toEqual([
      { kind: 'calHour', per10: 2.5 },
      { kind: 'split500', per10: 5000 / 120 },
    ]);
    expect(workoutToText({ id: 'w', name: 'Test', modules: r.modules })).toContain('Airbike @ 900cal/h');
  });
  it('liest und schreibt „@ 2:00/500m“, „@ 5:00/km“, „@ 18cal/min“; nur, wenn die Übung dieses Tempo hat', () => {
    const r = parseWorkoutText(
      'For Time\n- 500m Row @ 2:00/500m\n- 1000m Run @ 5:00/km\n- 20 cal Airbike @ 18cal/min\n- 400m Run @ 2:00/500m',
      opts,
    );
    const targets = r.modules[0]?.entries.map((e) => e.target);
    expect(targets?.[0]).toEqual({ kind: 'split500', per10: 5000 / 120 });
    expect(targets?.[1]).toEqual({ kind: 'pace', per10: 10000 / 300 });
    expect(targets?.[2]).toEqual({ kind: 'calories', per10: 3 });
    // Run hat kein min/500 m: kein Ziel.
    expect(targets?.[3]).toBeUndefined();
    expect(r.modules[0]?.entries.map((e) => e.name)).toEqual(['Row', 'Run', 'Airbike', 'Run']);
    const text = workoutToText({ id: 'w', name: 'Test', modules: r.modules });
    expect(text).toContain('500 m Row @ 2:00/500m');
    expect(text).toContain('Run @ 5:00/km');
    expect(text).toContain('Airbike @ 18cal/min');
    expect(parseWorkoutText(text, opts).modules[0]?.entries.map((e) => e.target)).toEqual(targets);
  });
});
