import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, parseSettings } from '../../src/core/settings';

describe('Einstellungen lesen (E-199)', () => {
  it('ohne Gespeichertes gelten die Standards', () => {
    expect(parseSettings(null)).toEqual({
      theme: 'auto',
      sound: 'normal',
      finalPush: true,
      vibration: true,
      calendarStart: 'woche',
      leadInSec: 10,
      holdPrepSec: 3,
      newWorkoutPlace: '',
      suggestMode: 'goal',
      suggestDays: [0, 1, 2, 3, 4, 5, 6],
      suggestMinutes: 0,
    });
  });

  it('liest, was gespeichert wurde', () => {
    const s = {
      theme: 'dark',
      sound: 'off',
      finalPush: false,
      vibration: false,
      calendarStart: 'planen',
      leadInSec: 0,
      holdPrepSec: 5,
      newWorkoutPlace: 'h',
      suggestMode: 'free',
      suggestDays: [0, 2],
      suggestMinutes: 30,
    } as const;
    expect(parseSettings(JSON.stringify(s))).toEqual(s);
  });

  it('ein unbekannter Wert fällt allein auf den Standard zurück', () => {
    expect(parseSettings('{"theme":"rosa","sound":"loud","finalPush":"nein","vibration":1}')).toEqual({
      ...DEFAULT_SETTINGS,
      sound: 'loud',
    });
  });

  it('Sekunden außerhalb der Grenzen gelten nicht', () => {
    for (const bad of [-1, 61, 2.5, '10', null]) expect(parseSettings(JSON.stringify({ leadInSec: bad })).leadInSec).toBe(10);
    expect(parseSettings('{"holdPrepSec":11}').holdPrepSec).toBe(3);
  });

  it('Tage der Vorschläge: nur Mo bis So, keiner ist erlaubt; Dauer nur aus der Liste (E-217)', () => {
    expect(parseSettings('{"suggestDays":[]}').suggestDays).toEqual([]);
    for (const bad of [[7], ['Mo'], 3, null]) expect(parseSettings(JSON.stringify({ suggestDays: bad })).suggestDays).toHaveLength(7);
    expect(parseSettings('{"suggestMinutes":17}').suggestMinutes).toBe(0);
  });

  it.each(['', '{', 'null', '5', '[]', '"dark"'])('Unlesbares (%s) ergibt die Standards', (raw) => {
    expect(parseSettings(raw)).toEqual(DEFAULT_SETTINGS);
  });
});
