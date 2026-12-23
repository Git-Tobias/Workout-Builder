import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, parseSettings } from '../../src/core/settings';

describe('Einstellungen lesen (E-199)', () => {
  it('ohne Gespeichertes gelten die Standards', () => {
    expect(parseSettings(null)).toEqual({
      theme: 'auto',
      sound: 'normal',
      finalPush: true,
      calendarStart: 'woche',
      leadInSec: 10,
      holdPrepSec: 3,
      newWorkoutPlace: '',
    });
  });

  it('liest, was gespeichert wurde', () => {
    const s = {
      theme: 'dark',
      sound: 'off',
      finalPush: false,
      calendarStart: 'planen',
      leadInSec: 0,
      holdPrepSec: 5,
      newWorkoutPlace: 'h',
    } as const;
    expect(parseSettings(JSON.stringify(s))).toEqual(s);
  });

  it('ein unbekannter Wert fällt allein auf den Standard zurück', () => {
    expect(parseSettings('{"theme":"rosa","sound":"loud","finalPush":"nein"}')).toEqual({ ...DEFAULT_SETTINGS, sound: 'loud' });
  });

  it('Sekunden außerhalb der Grenzen gelten nicht', () => {
    for (const bad of [-1, 61, 2.5, '10', null]) expect(parseSettings(JSON.stringify({ leadInSec: bad })).leadInSec).toBe(10);
    expect(parseSettings('{"holdPrepSec":11}').holdPrepSec).toBe(3);
  });

  it.each(['', '{', 'null', '5', '[]', '"dark"'])('Unlesbares (%s) ergibt die Standards', (raw) => {
    expect(parseSettings(raw)).toEqual(DEFAULT_SETTINGS);
  });
});
