import { expect, it } from 'vitest';
import type { Entry, Module } from '../../src/core/timer/model';
import { boardDose, ED, editorTitle, entriesLine, moduleHead, shortSchema, TODAY, WL } from '../../src/i18n/de';

const m = (over: Partial<Module>): Module => ({
  id: 'm',
  role: 'Hauptteil',
  title: '',
  format: { kind: 'forTime', rounds: 3 },
  entries: [],
  transition: { kind: 'direct' },
  ...over,
});

it('Kopfzeile in Briefing und Danach nennt die Runden eines For Time (B-117)', () => {
  expect(moduleHead(m({}))).toBe('Hauptteil · For Time · 3 Runden');
  expect(moduleHead(m({ title: 'Helen', format: { kind: 'forTime', rounds: 3, capSec: 720 } }))).toBe(
    'Hauptteil · Helen · For Time · Cap 12:00 · 3 Runden',
  );
  expect(moduleHead(m({ format: { kind: 'forTime', rounds: 1 } }))).toBe('Hauptteil · For Time');
  // Steht es schon im Titel oder im Schema, nicht noch einmal.
  expect(moduleHead(m({ title: '3 Runden For Time' }))).toBe('Hauptteil · 3 Runden For Time');
  expect(moduleHead(m({ schema: [21, 15, 9] }))).toBe('Hauptteil · For Time · 21-15-9');
  expect(moduleHead(m({ format: { kind: 'amrap', durationSec: 720 } }))).toBe('Hauptteil · AMRAP 12:00');
  // „Pause · Pause 2:00“ sagt es doppelt.
  expect(moduleHead(m({ role: 'Pause', format: { kind: 'rest', durationSec: 120 } }))).toBe('Pause 2:00');
});

it('EMOM im Wechsel heißt überall so, darunter steht, wie oft jede Übung drankommt (E-255)', () => {
  const emom = m({ format: { kind: 'everyX', intervalSec: 60, rounds: 16, turns: true } });
  expect(moduleHead(emom)).toBe('Hauptteil · EMOM × 16 im Wechsel');
  expect(editorTitle(emom)).toBe('EMOM × 16 im Wechsel');
  expect(ED.takeTurns(16, 2)).toBe('Reihum: jede Übung 8×.');
  expect(ED.takeTurns(16, 3)).toBe('Reihum: die erste 6×, die anderen je 5×.');
  expect(ED.takeTurns(8, 3)).toBe('Reihum: die ersten 2 je 3×, die andere 2×.');
  expect(ED.takeTurns(10, 4)).toBe('Reihum: die ersten 2 je 3×, die anderen je 2×.');
  expect(ED.takeTurns(1, 3)).toBe('Reihum: nur die erste von 3 kommt dran.');
  expect(ED.takeTurns(2, 3)).toBe('Reihum: nur die ersten 2 von 3 kommen dran.');
});

it('Leitern mit gleichem Schritt stehen ab sechs Stufen kurz da, alle anderen ganz (E-254)', () => {
  const head = (schema: number[]) => moduleHead(m({ schema })).split(' · ').at(-1);
  const up = Array.from({ length: 20 }, (_, i) => i + 1);
  expect(head(up)).toBe('1-2-3 … 20');
  expect(head([10, 9, 8, 7, 6, 5, 4, 3, 2, 1])).toBe('10-9-8 … 1');
  expect(head([12, 10, 8, 6, 4, 2])).toBe('12-10-8 … 2');
  for (const all of [
    [50, 40, 30, 20, 10],
    [1, 2, 3, 4, 5, 4, 3, 2, 1],
    [10, 10, 10, 10, 10, 10],
    [21, 18, 15, 12, 9, 6, 2],
  ])
    expect(head(all)).toBe(all.join('-'));
  const run: Entry = { id: 'r', name: 'Run', measure: 'meters', dose: { mode: 'schema', factor: 10 } };
  expect(boardDose(run, m({ schema: up }))).toBe('10-20-30 … 200 m');
  // Im Titel des Editors ab zehn Stufen immer, denn bei der Übung steht es ganz.
  expect(shortSchema([1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1])).toBe('1-2-3 … 1');
});

it('Blatt „Ablauf“ lässt die Menge nur weg, wenn das Schema sie genau so nennt (E-210, B-162)', () => {
  const entry = (name: string, over: Partial<Entry> = {}): Entry => ({
    id: name,
    name,
    measure: 'reps',
    dose: { mode: 'schema', factor: 1 },
    ...over,
  });
  const line = (e: Entry) => entriesLine(m({ schema: [21, 15, 9], entries: [e] }));
  expect(line(entry('Thruster', { load: { kg: 30 } }))).toBe('Thruster 30 kg');
  expect(line(entry('Double Under', { dose: { mode: 'schema', factor: 2 } }))).toBe('42-30-18 Double Under');
  expect(line(entry('Plank', { measure: 'seconds' }))).toBe('20-15-10 s Plank');
  expect(line(entry('Row', { measure: 'calories' }))).toBe('21-15-9 cal Row');
  expect(line(entry('Lunge', { dose: { mode: 'fixed', value: 10 }, side: 'L' }))).toBe('10 Lunge (Links)');
});

it('„zuletzt“ nennt in einem anderen Jahr das Jahr (B-185)', () => {
  const last = (iso: string) => WL.usageLong({ count: 1, last: iso }, '2026-12-25');
  expect(last('2026-10-24')).toBe('1× gemacht, zuletzt am 24. Okt');
  expect(last('2025-12-27')).toBe('1× gemacht, zuletzt am 27. Dez 2025');
});

it('Wochenblock nennt Verpasstes getrennt (B-184)', () => {
  expect(TODAY.weekDone(3, 3, 1)).toBe('3 gemacht · 3 geplant · 1 verpasst');
  expect(TODAY.weekDone(0, 0, 0)).toBe('noch nichts geplant');
});
