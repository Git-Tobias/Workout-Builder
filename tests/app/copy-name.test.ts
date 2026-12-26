import { expect, test } from 'vitest';
import { ED, PLACES } from '../../src/i18n/de';

test('Eine Kopie ist am Namen zu erkennen, auch wenn der Name die Grenze ausschöpft (E-252)', () => {
  expect(ED.copyName('Fran')).toBe('Fran (Kopie)');
  expect(ED.copyName('x'.repeat(80))).toBe(`${'x'.repeat(72)} (Kopie)`);
  expect(PLACES.copyOf('Home Gym')).toBe('Home Gym (Kopie)');
  expect(PLACES.copyOf(`${'x'.repeat(31)} Garage`)).toBe(`${'x'.repeat(31)} (Kopie)`);
});

test('Ohne Namen bleibt auch die Kopie ohne Namen (E-252)', () => {
  expect(ED.copyName('')).toBe('');
  expect(ED.copyName('  ')).toBe('');
});
