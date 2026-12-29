import { describe, expect, it } from 'vitest';
import { fromPace, paceUnit, toPace } from '../../src/core/rules/pace';
import { readClock, typeClock } from '../../src/core/timer/format';
import { readExtra } from '../../src/core/workout/body';

// Genaue Werte eintippen (E-318), Sätze aus docs/spezifikation/bibliothek.md „Zahlen eingeben“.
describe('Genaue Werte eintippen (E-318)', () => {
  it('Uhr: Die letzten zwei Ziffern sind Sekunden, eine oder zwei allein Minuten, über der Grenze Sekunden', () => {
    const read = (t: string) => readClock(t, 1200);
    expect(['2:07', '207', '2,07', '2.07'].map(read)).toEqual([127, 127, 127, 127]);
    expect(['5', '20', '45', '90', '1130', '0:45'].map(read)).toEqual([300, 1200, 45, 90, 690, 45]);
    expect(['', 'abc', ':'].map(read)).toEqual([undefined, undefined, undefined]);
  });
  it('Uhr: Der Doppelpunkt kommt beim Tippen von selbst', () => {
    expect(['2', '20', '205', '2:0', '2:055', '1130'].map(typeClock)).toEqual(['2', '20', '2:05', '20', '20:55', '11:30']);
  });
  it('cal/min: gespeichert ist genau, was dasteht, auf eine Stelle', () => {
    const cal = paceUnit('calories');
    for (const v of [17.5, 18.3, 21.7]) expect(toPace(cal, fromPace(cal, v))).toBe(v);
    expect(fromPace(cal, 18.26)).toBe(fromPace(cal, 18.3));
  });
  it('Zusatz: Ein Vorzeichen gilt, sonst bleibt es bei Gewicht oder Hilfe', () => {
    expect(['12,5', '+ 10', 'BW + 10 kg', '-25', 'BW − 25 kg'].map((t) => readExtra(t, 1))).toEqual([12.5, 10, 10, -25, -25]);
    expect(['30', '+5', '0'].map((t) => readExtra(t, -1))).toEqual([-30, 5, 0]);
    expect(['BW', '', 'x'].map((t) => readExtra(t, 1))).toEqual([0, undefined, undefined]);
  });
});
