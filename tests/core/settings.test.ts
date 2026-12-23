import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, parseSettings } from '../../src/core/settings';

describe('Einstellungen lesen (E-199)', () => {
  it('ohne Gespeichertes gelten die Standards', () => {
    expect(parseSettings(null)).toEqual({ theme: 'auto', sound: 'normal', calendarStart: 'woche' });
  });

  it('liest, was gespeichert wurde', () => {
    const s = { theme: 'dark', sound: 'off', calendarStart: 'planen' } as const;
    expect(parseSettings(JSON.stringify(s))).toEqual(s);
  });

  it('ein unbekannter Wert fällt allein auf den Standard zurück', () => {
    expect(parseSettings('{"theme":"rosa","sound":"loud"}')).toEqual({ ...DEFAULT_SETTINGS, sound: 'loud' });
  });

  it.each(['', '{', 'null', '5', '[]', '"dark"'])('Unlesbares (%s) ergibt die Standards', (raw) => {
    expect(parseSettings(raw)).toEqual(DEFAULT_SETTINGS);
  });
});
