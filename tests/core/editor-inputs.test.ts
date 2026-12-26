import { describe, expect, it } from 'vitest';
import type { Exercise } from '../../src/core/library/exercise';
import { START_EXERCISES } from '../../src/core/library/start-exercises';
import { resolveDose, turnOf } from '../../src/core/timer/dose';
import { buildPlan, replay } from '../../src/core/timer/engine';
import type { Entry, Format, Module } from '../../src/core/timer/model';
import { balance, estimatedRounds, moduleSecAt, workoutSec } from '../../src/core/workout/balance';
import {
  copyModule,
  entryFrom,
  FORMAT_KINDS,
  insertEntry,
  MAX_ENTRIES,
  newModule,
  newWorkout,
  problems,
  sideTurns,
  withFormat,
  withSchema,
} from '../../src/core/workout/edit';
import { parseStoredWorkout, type StoredWorkout } from '../../src/core/workout/schema';
import { type ParsedText, parseWorkoutText, workoutToText } from '../../src/core/workout/text';
import { entryDoseLabel, entrySide } from '../../src/i18n/de';

// Durchsicht des Editors mit allen Eingaben (E-184, B-103 bis B-113).
const lib = new Map(START_EXERCISES.map((e) => [e.id, e]));
const exercise = (name: string) => {
  const ex = START_EXERCISES.find((e) => e.name === name);
  if (!ex) throw new Error(name);
  return ex;
};
const from = (name: string, m: Module, over: Partial<Entry> = {}): Entry => ({
  ...entryFrom(exercise(name), name, m, undefined, () => undefined),
  ...over,
});
const mod = (format: Format, over: Partial<Module> = {}): Module => ({ ...newModule('m'), format, ...over });
const wo = (...modules: Module[]): StoredWorkout => ({ ...newWorkout('w', 'x', 0), name: 'T', modules });
let n = 0;
const read = (text: string, before: readonly Module[] = []): ParsedText =>
  parseWorkoutText(text, { exercises: START_EXERCISES, equipLabel: () => undefined, newId: () => `i${n++}`, before });

const LADDER = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const fixed = (value: number) => ({ mode: 'fixed' as const, value });

describe('Bilanz: Schätzungen', () => {
  it('AMRAP mit Leiter zählt jede Stufe mit ihrer Menge, nicht alle wie die erste (B-103)', () => {
    const m = mod({ kind: 'amrap', durationSec: 720 }, { schema: LADDER });
    const w = wo({ ...m, entries: [from('Push-up', m)] });
    // 12 min bei 6 Wdh je 10 s und 40 % Pause ergeben rund 259 Wdh; vorher war es ein Vielfaches.
    const total = balance(w, lib).find((t) => t.family === 'push')?.amount.reps ?? 0;
    expect(total).toBeGreaterThan(250);
    expect(total).toBeLessThan(270);
    expect(estimatedRounds(w, 0, lib)).toBeLessThan(60);
  });
  it('Max im Intervall ist alles, was in die Zeit passt: einseitig je Seite die Hälfte (B-104, E-031)', () => {
    const m = mod({ kind: 'intervals', workSec: 20, restSec: 10, rounds: 8, skipLastRest: true });
    const reps = (sides?: Entry['sides']) => {
      const { sides: _, ...e } = from('Push-up', m, { dose: { mode: 'max' } });
      return balance(wo({ ...m, entries: [sides ? { ...e, sides } : e] }), lib)[0]?.amount.reps ?? 0;
    };
    expect(reps('sequential')).toBe(reps() / 2);
    expect(reps('alternating')).toBe(reps() / 2);
  });
  it('AMRAP in der Restzeit: eine Pause davor zählt in die gemeinsame Uhr (B-105)', () => {
    const ft = mod({ kind: 'forTime', rounds: 1, capSec: 600 }, { id: 'a', transition: { kind: 'rest', sec: 60 } });
    const w = wo({ ...ft, entries: [from('Push-up', ft)] }, mod({ kind: 'amrapUntilCap' }, { id: 'b' }));
    expect(workoutSec(w, lib)).toBe(600);
    expect(moduleSecAt(w, 1, lib)).toBeLessThan(540);
    // Der Timer hält es genauso: 40 s For Time, 60 s Pause, dann bis zur Cap.
    const plan = buildPlan(w, 0);
    const events = [
      { type: 'start', at: 0 },
      { type: 'round', at: 40_000 },
    ] as const;
    expect(replay(w, plan, events, 599_000).status).toBe('running');
    expect(replay(w, plan, events, 601_000)).toMatchObject({ status: 'done', workoutMs: 600_000 });
  });
  it('Module nur mit Haltezeiten laufen von selbst und bekommen keinen Pausenanteil (B-103)', () => {
    const m = mod({ kind: 'forTime', rounds: 3 });
    expect(workoutSec(wo({ ...m, entries: [from('Plank', m)] }), lib)).toBe(90);
  });
});

describe('Intervalle', () => {
  const tabata = mod({ kind: 'intervals', workSec: 20, restSec: 10, rounds: 8, skipLastRest: true });
  it('„Seite je Runde“ wechselt mit jedem Einsatz der Übung, auch reihum mit einer zweiten (B-106)', () => {
    const m = { ...tabata, entries: [from('Push-up', tabata, { sides: 'perRound' }), from('Sit-up', tabata)] };
    const e = m.entries[0] as Entry;
    expect([1, 3, 5, 7].map((round) => entrySide(e, turnOf(m, round)))).toEqual(['L', 'R', 'L', 'R']);
    // Andere Formate zählen weiter ihre Runden.
    expect(turnOf(mod({ kind: 'forTime', rounds: 5 }), 3)).toBe(3);
  });
  it('neue Übungen starten mit Max; Zeit-Übungen dauern so lange wie die Arbeit (B-107)', () => {
    expect(from('KB Swing', tabata).dose).toEqual({ mode: 'max' });
    const plank = from('Plank', tabata, { dose: fixed(30) });
    expect(resolveDose(plank, tabata, 1)).toEqual({ value: 20, measure: 'seconds' });
    expect(entryDoseLabel(plank, tabata)).toBe('20 s');
    const amrap = newModule('a');
    expect(entryDoseLabel({ ...plank, dose: { mode: 'max' } }, amrap)).toBe('Max Zeit');
  });
});

describe('Schema und Format wechseln', () => {
  const m = mod({ kind: 'forTime', rounds: 1 });
  const filled: Module = { ...m, entries: [from('Push-up', m), from('Row', m, { measure: 'calories', dose: fixed(15) }), from('Run', m)] };
  it('ein neues Schema gilt für alle Übungen mit Wdh oder Kalorien; Strecke und Max behalten ihre Menge (B-108)', () => {
    const s = withSchema(filled, [21, 15, 9]);
    expect(s.entries.map((e) => e.dose.mode)).toEqual(['schema', 'schema', 'fixed']);
    // Danach gewählte eigene Mengen bleiben, wenn sich das Schema ändert.
    const own = { ...s, entries: s.entries.map((e, i) => (i === 0 ? { ...e, dose: fixed(5) } : e)) };
    expect(withSchema(own, [15, 12, 9]).entries[0]?.dose).toEqual(fixed(5));
    expect(from('Run', s).dose).toEqual(fixed(200));
    expect(from('KB Swing', s).dose).toEqual({ mode: 'schema', factor: 1 });
  });
  it('ohne Schema bekommt jede Übung ihre mittlere Menge, nichts sperrt den Start (B-108)', () => {
    const none = withSchema(withSchema(filled, [21, 15, 9]), undefined);
    expect(none.schema).toBeUndefined();
    expect(none.entries.map((e) => e.dose)).toEqual([fixed(15), fixed(15), fixed(200)]);
    expect(problems(wo(none))).toEqual([]);
  });
  it('Intervalle kennen kein Schema; zurück gibt es wieder Mengen (B-108)', () => {
    const i = withFormat(withSchema(filled, [21, 15, 9]), 'intervals');
    expect(i.schema).toBeUndefined();
    expect(i.entries[0]?.dose).toEqual({ mode: 'max' });
    expect(withFormat(i, 'amrap').entries[0]?.dose).toEqual(fixed(10));
  });
  it('Rolle „Pause“ gehört genau zum Timer Pause (B-109)', () => {
    const rest = withFormat(filled, 'rest');
    expect(rest.role).toBe('Pause');
    expect(withFormat(rest, 'amrap').role).toBe('Hauptteil');
    expect(withFormat({ ...filled, role: 'Finisher' }, 'amrap').role).toBe('Finisher');
  });
  it('jede Folge von Wechseln bleibt speicherbar und startbar', () => {
    for (const a of FORMAT_KINDS)
      for (const b of FORMAT_KINDS)
        for (const schema of [undefined, [21, 15, 9]]) {
          const next = withFormat(withFormat(withSchema(filled, schema), a), b);
          const w = wo(next);
          expect(parseStoredWorkout(w).ok).toBe(true);
          expect(problems(w).map((p) => p.kind)).not.toContain('schemaWithoutSchema');
        }
  });
});

describe('Grenzen und Kopien', () => {
  it('mehr Übungen als speicherbar nimmt ein Modul nicht an (B-110)', () => {
    let w = wo(newModule('m'));
    for (let i = 0; i < MAX_ENTRIES + 5; i++)
      w = insertEntry(w, { ...from('Push-up', newModule('m')), id: `e${i}` }, { moduleId: 'm', index: i });
    expect(w.modules[0]?.entries).toHaveLength(MAX_ENTRIES);
    expect(parseStoredWorkout(w).ok).toBe(true);
  });
  it('Modul duplizieren: gleicher Inhalt, neue Kennungen, direkt dahinter', () => {
    const m = { ...newModule('m'), entries: [from('Push-up', newModule('m'))] };
    let k = 0;
    const w = copyModule(wo(m, newModule('z')), 'm', () => `n${k++}`);
    expect(w.modules.map((x) => x.id)).toEqual(['m', 'n0', 'z']);
    expect(w.modules[1]?.entries[0]).toEqual({ ...m.entries[0], id: 'n1' });
  });
  it('„Seite je Runde“: wie oft die Übung drankommt (E-127)', () => {
    const e = from('Push-up', newModule('m'), { sides: 'perRound' });
    expect(sideTurns(e, mod({ kind: 'forTime', rounds: 3 }, { entries: [e] }))).toBe(3);
    expect(sideTurns(e, mod({ kind: 'amrap', durationSec: 600 }, { entries: [e] }))).toBeUndefined();
    const t = mod({ kind: 'intervals', workSec: 20, restSec: 10, rounds: 8, skipLastRest: true });
    expect(sideTurns(e, { ...t, entries: [e, from('Sit-up', t), from('Air Squat', t)] })).toBe(3);
  });
});

describe('Als Text: jede Eingabe bleibt speicherbar (B-111)', () => {
  const lines = [
    'For Time\n- 0 Push-up',
    'AMRAP 0\n10 Push-up',
    '500 Runden\n10 Push-up',
    'EMOM x 0\n5 Push-up',
    'EMOM x 500\n5 Push-up',
    '0 x 20/10\nPush-up',
    '8 x 0/10\nPush-up',
    'For Time 0-0-0\nPush-up',
    'For Time 21-15-9\n- 0-0-0 Push-up',
    'For Time 21-15-9\n- 2100-1500-900 Push-up',
    'AMRAP 2000\n10 Push-up',
    '10x Push-up w/ 0kg',
    '10x KB Swing w/ 900kg',
    '10x KB Swing w/ 9x24kg',
    'For Time, Cap 0\n10 Push-up',
    'For Time, Cap 9999\n10 Push-up',
    '999999999 Push-up',
    `For Time ${Array.from({ length: 60 }, (_, i) => i + 1).join('-')}\nPush-up`,
    `10 ${'Langername'.repeat(12)}`,
    `AMRAP 10\n${Array(45).fill('5 Push-up').join('\n')}`,
    Array(25).fill('AMRAP 5\n5 Push-up').join('\n'),
  ];
  it.each(lines)('%s', (text) => {
    const r = parseStoredWorkout(wo(...read(text).modules));
    expect(r.ok ? '' : r.error).toBe('');
  });
  it('0 kg ist keine Last, Cap 0 kein Cap', () => {
    expect(read('10x Push-up w/ 0kg').modules[0]?.entries[0]?.load).toBeUndefined();
    expect(read('For Time, Cap 0\n10 Push-up').modules[0]?.format).toEqual({ kind: 'forTime', rounds: 1 });
  });
});

describe('Als Text: gängige Schreibweisen (B-112)', () => {
  it.each<[string, Format]>([
    ['EMOM 12 min', { kind: 'everyX', intervalSec: 60, rounds: 12 }],
    ['E2MOM 20 min', { kind: 'everyX', intervalSec: 120, rounds: 10 }],
    ['E2MOM x 10', { kind: 'everyX', intervalSec: 120, rounds: 10 }],
    ['E1:30MOM x 5', { kind: 'everyX', intervalSec: 90, rounds: 5 }],
    ['For Time 2 Runden', { kind: 'forTime', rounds: 2 }],
    ['For Time: 5 Runden, Cap 12', { kind: 'forTime', rounds: 5, capSec: 720 }],
    ['Tabata 6 Runden', { kind: 'intervals', workSec: 20, restSec: 10, rounds: 6, skipLastRest: true }],
    // B-164
    ['5 Runden 40/20', { kind: 'intervals', workSec: 40, restSec: 20, rounds: 5, skipLastRest: true }],
    ['Hauptteil: 5 rounds of 40s/20s', { kind: 'intervals', workSec: 40, restSec: 20, rounds: 5, skipLastRest: true }],
    ['5x40s/20s', { kind: 'intervals', workSec: 40, restSec: 20, rounds: 5, skipLastRest: true }],
    ['Intervalle 40/20 x 5 Runden', { kind: 'intervals', workSec: 40, restSec: 20, rounds: 5, skipLastRest: true }],
    ['Intervalle 5 x 40/20', { kind: 'intervals', workSec: 40, restSec: 20, rounds: 5, skipLastRest: true }],
    ['15 min AMRAP', { kind: 'amrap', durationSec: 900 }],
    ['15:00 AMRAP', { kind: 'amrap', durationSec: 900 }],
    ['AMRAP15', { kind: 'amrap', durationSec: 900 }],
    ['20 min EMOM', { kind: 'everyX', intervalSec: 60, rounds: 20 }],
    ['20 min E2MOM', { kind: 'everyX', intervalSec: 120, rounds: 10 }],
    ['EMOM12', { kind: 'everyX', intervalSec: 60, rounds: 12 }],
    ['RFT 3', { kind: 'forTime', rounds: 3 }],
    ['21-15-9 For Time', { kind: 'forTime', rounds: 3 }],
  ])('%s', (head, format) => {
    const p = read(`${head}\n10 Push-up`);
    expect(p.modules.map((m) => m.format)).toEqual([format]);
    expect(p.modules[0]?.entries.map((e) => e.name)).toEqual(['Push-up']);
    expect(p.unknown).toEqual([]);
  });
});

it('Als Text: eine Übung mit zwei Mengen in der Kopfzeile ist kein Intervall (B-164)', () => {
  const [m] = read('5 Runden 15/12 cal Airbike').modules;
  expect(m?.format).toEqual({ kind: 'forTime', rounds: 5 });
});

describe('Als Text: hin und zurück ändert nichts (B-113)', () => {
  it('Schema mit Einheit und Faktor', () => {
    for (const measure of ['calories', 'seconds', 'meters', 'reps'] as const)
      for (const factor of [0.5, 1, 1.5, 2, 3]) {
        // Sekunden rundet das Schema auf 5 s; mit kleinen Stufen wären die Faktoren nicht zu unterscheiden.
        const m = mod({ kind: 'forTime', rounds: 3 }, { schema: measure === 'seconds' ? [60, 45, 30] : [21, 15, 9] });
        const name = measure === 'reps' ? 'Push-up' : measure === 'seconds' ? 'Plank' : 'Row';
        const e = from(name, m, { measure, dose: { mode: 'schema', factor } });
        const back = read(workoutToText(wo({ ...m, entries: [e] }))).modules[0]?.entries[0];
        expect([name, back?.measure, back?.dose]).toEqual([name, measure, { mode: 'schema', factor }]);
      }
  });
  it('Eingetippte Faktoren: die ausgeschriebenen Mengen bleiben gleich', () => {
    const m = mod({ kind: 'forTime', rounds: 2 }, { schema: [3, 5] });
    for (let f = 1; f <= 1000; f++) {
      const e = from('Push-up', m, { dose: { mode: 'schema', factor: f / 100 } });
      const back = read(workoutToText(wo({ ...m, entries: [e] }))).modules[0];
      const amounts = (x: Entry | undefined) => x && [1, 2].map((r) => resolveDose(x, m, r).value);
      expect([f, amounts(back?.entries[0])]).toEqual([f, amounts(e)]);
    }
  });
  it('Übung mit Meter als vorgewählter Einheit, im Eintrag auf Wdh nach Schema gestellt', () => {
    const lunge = { ...exercise('Row'), id: 'x', name: 'Test Walk', tempi: ['m10s', 'reps'] } as Exercise;
    const m = mod({ kind: 'forTime', rounds: 3 }, { schema: [21, 15, 9] });
    const e: Entry = { ...entryFrom(lunge, 'e', m, undefined, () => undefined), measure: 'reps', dose: { mode: 'schema', factor: 1 } };
    const text = workoutToText(wo({ ...m, entries: [e] }));
    const back = parseWorkoutText(text, { newId: () => 'x', exercises: [lunge], equipLabel: () => undefined });
    expect(back.modules[0]?.entries[0]).toMatchObject({ measure: 'reps', dose: { mode: 'schema', factor: 1 } });
  });
  it('Große Strecken: ausgerechnete Mengen dürfen über der Grenze einer Schema-Stufe liegen', () => {
    const m = mod({ kind: 'forTime', rounds: 2 }, { schema: [2000, 1000] });
    const e = from('Row', m, { measure: 'meters', dose: { mode: 'schema', factor: 10 } });
    expect(read(workoutToText(wo({ ...m, entries: [e] }))).modules[0]?.entries[0]?.dose).toEqual({ mode: 'schema', factor: 10 });
    expect(read('For Time\n21097 m Run').modules[0]?.entries[0]?.dose).toEqual({ mode: 'fixed', value: 21097 });
  });
  it('Übergang, eigener Titel und letzte Pause bleiben, wenn das Modul bleibt', () => {
    const a = mod(
      { kind: 'intervals', workSec: 20, restSec: 10, rounds: 8, skipLastRest: false },
      { id: 'a', role: 'Buy-in', title: 'Rad', transition: { kind: 'rest', sec: 90 } },
    );
    const b = mod({ kind: 'amrap', durationSec: 600 }, { id: 'b', title: 'Grind' });
    const w = wo({ ...a, entries: [from('Airbike', a)] }, { ...b, entries: [from('Push-up', b)] });
    const [x, y] = read(workoutToText(w), w.modules).modules;
    expect(x).toMatchObject({ title: 'Rad', transition: { kind: 'rest', sec: 90 }, format: { skipLastRest: false } });
    expect(y).toMatchObject({ title: 'Grind' });
    // Ein neues Modul davor verschiebt nichts Falsches: gleiche Rolle und gleicher Timer gehören zusammen.
    const shifted = read(`Warm-up: AMRAP 3\n10 Air Squat\n\n${workoutToText({ ...w, name: '' })}`, w.modules).modules;
    expect(shifted.map((m) => m.title)).toEqual(['', 'Rad', 'Grind']);
  });
  it('gleichartige Module: ein neues oder geändertes nimmt den anderen nichts weg', () => {
    const amrap = (id: string, name: string) => {
      const m = mod({ kind: 'amrap', durationSec: 600 }, { id, title: id, transition: { kind: 'rest', sec: 60 } });
      return { ...m, entries: [from(name, m)] };
    };
    const w = wo(amrap('Eins', 'Push-up'), amrap('Zwei', 'Air Squat'));
    const text = workoutToText({ ...w, name: '' });
    const titles = (t: string) => read(t, w.modules).modules.map((m) => m.title);
    const extra = 'Hauptteil: AMRAP 10\n- 10x Burpee';
    expect(titles(`${text}\n\n${extra}`)).toEqual(['Eins', 'Zwei', '']);
    expect(titles(`${extra}\n\n${text}`)).toEqual(['', 'Eins', 'Zwei']);
    expect(titles(text.replace('10x Push-up', '12x Push-up'))).toEqual(['Eins', 'Zwei']);
    expect(titles(`${text.replace('10x Push-up', '12x Push-up')}\n\nFinisher: For Time\n- 20x Burpee`)).toEqual(['Eins', 'Zwei', '']);
  });
});
