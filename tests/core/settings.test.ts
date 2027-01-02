import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, parseSettings } from '../../src/core/settings';

describe('Einstellungen lesen (E-199)', () => {
  it('ohne Gespeichertes gelten die Standards', () => {
    expect(parseSettings(null)).toEqual({
      theme: 'auto',
      timerColors: 'blue',
      sound: 'normal',
      finalPush: true,
      vibration: true,
      calendarStart: 'woche',
      figure: 'male',
      leadInSec: 10,
      holdPrepSec: 3,
      restPercent: 'auto',
      suggestMode: 'goal',
      suggestDays: [0, 1, 2, 3, 4, 5, 6],
      suggestMinutes: 0,
      hiddenCollections: [],
      pauses: [],
    });
  });

  it('liest, was gespeichert wurde', () => {
    const s = {
      theme: 'dark',
      timerColors: 'greenRed',
      sound: 'off',
      finalPush: false,
      vibration: false,
      calendarStart: 'planen',
      figure: 'female',
      leadInSec: 0,
      holdPrepSec: 5,
      restPercent: 45,
      suggestMode: 'free',
      suggestDays: [0, 2],
      suggestMinutes: 30,
      hiddenCollections: ['heroes'],
      pauses: [{ kind: 'pattern', id: 'pushV', from: '2026-12-28', until: '2027-01-10' }],
    } as const;
    expect(parseSettings(JSON.stringify(s))).toEqual(s);
  });

  it('ein unbekannter Wert fällt allein auf den Standard zurück', () => {
    expect(parseSettings('{"theme":"rosa","timerColors":"pink","sound":"loud","finalPush":"nein","vibration":1}')).toEqual({
      ...DEFAULT_SETTINGS,
      sound: 'loud',
    });
  });

  it('ein früher gewählter „Ort für neue Workouts“ wirkt nicht mehr (E-271)', () => {
    expect(parseSettings('{"newWorkoutPlace":"h"}')).toEqual(DEFAULT_SETTINGS);
  });

  it('ausgeblendet werden nur mitgelieferte Sammlungen, die es gibt (E-274)', () => {
    const read = (hiddenCollections: unknown) => parseSettings(JSON.stringify({ hiddenCollections })).hiddenCollections;
    expect(read(['heroes', 'own', 'weg', 'kb'])).toEqual(['kb', 'heroes']);
    expect(read('heroes')).toEqual([]);
  });

  it('Sekunden außerhalb der Grenzen gelten nicht', () => {
    for (const bad of [-1, 61, 2.5, '10', null]) expect(parseSettings(JSON.stringify({ leadInSec: bad })).leadInSec).toBe(10);
    expect(parseSettings('{"holdPrepSec":11}').holdPrepSec).toBe(3);
  });

  it('Pausenanteil: 0 bis 80 in ganzen Prozent oder aus Ergebnissen (E-266)', () => {
    const read = (restPercent: unknown) => parseSettings(JSON.stringify({ restPercent })).restPercent;
    expect([0, 49, 80, 'auto'].map(read)).toEqual([0, 49, 80, 'auto']);
    expect([-1, 81, 44.5, '40', null].map(read)).toEqual(Array(5).fill('auto'));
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
