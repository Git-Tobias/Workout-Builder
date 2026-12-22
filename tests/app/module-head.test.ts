import { expect, it } from 'vitest';
import type { Module } from '../../src/core/timer/model';
import { moduleHead } from '../../src/i18n/de';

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
});
