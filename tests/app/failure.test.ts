import Dexie from 'dexie';
import { describe, expect, it } from 'vitest';
import { failure } from '../../src/i18n/de';

// Sätze aus docs/spezifikation/README.md „Wenn etwas nicht speichert oder lädt“ (P-19, B-203).
describe('Meldung, warum etwas nicht ging', () => {
  it('ein voller Speicher steht in klaren Worten, egal wie der Browser ihn meldet', () => {
    const text = 'Speichern ging nicht: Kein Speicherplatz mehr frei.';
    expect(failure('Speichern ging nicht:', new DOMException('voll', 'QuotaExceededError'))).toBe(text);
    const aborted = new Dexie.AbortError('Transaction aborted', new DOMException('voll', 'QuotaExceededError'));
    expect(failure('Speichern ging nicht:', aborted)).toBe(text);
  });
  it('anderes steht im Wortlaut, ohne „Error:“ und nur einmal', () => {
    expect(failure('Speichern ging nicht:', new Error('Ort nicht gefunden'))).toBe('Speichern ging nicht: Ort nicht gefunden');
    expect(failure('Laden ging nicht:', new DOMException('gesperrt\n UnknownError: gesperrt', 'UnknownError'))).toBe(
      'Laden ging nicht: UnknownError: gesperrt',
    );
    expect(failure('Laden ging nicht:', 'kaputt')).toBe('Laden ging nicht: kaputt');
  });
});
