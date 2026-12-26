import { afterEach, describe, expect, it, vi } from 'vitest';
import { canVibrate, vibrate } from '../../src/adapters/haptics';

/** Gerät mit oder ohne Vibration, mit Finger oder Maus. */
function device(finger: boolean, call?: (pattern: VibratePattern) => boolean) {
  vi.stubGlobal('navigator', call ? { vibrate: call } : {});
  vi.stubGlobal('matchMedia', () => ({ matches: finger }));
}

describe('Vibration (E-224)', () => {
  afterEach(() => vi.unstubAllGlobals());

  const lengthOf = (what: Parameters<typeof vibrate>[0]) => {
    const call = vi.fn((_: VibratePattern) => true);
    device(true, call);
    vibrate(what);
    const pattern = call.mock.calls[0]?.[0];
    return pattern === undefined ? 0 : [pattern].flat().reduce((sum, ms) => sum + ms, 0);
  };

  it('ein Tipp ist kürzer als alles, was der Timer selbst meldet', () => {
    const tap = lengthOf('tap');
    expect(tap).toBeGreaterThan(0);
    for (const cue of ['go', 'lastRound', 'rest', 'holdStart', 'holdEnd', 'finalPush', 'done'] as const)
      expect(lengthOf(cue)).toBeGreaterThan(tap * 3);
  });

  it('das Ende dauert am längsten, 3-2-1 und Vorbereitung vibrieren nicht', () => {
    for (const cue of ['go', 'lastRound', 'rest', 'holdStart', 'holdEnd', 'finalPush'] as const)
      expect(lengthOf('done')).toBeGreaterThan(lengthOf(cue));
    expect(lengthOf('tick')).toBe(0);
    expect(lengthOf('holdTick')).toBe(0);
  });

  it('nur Geräte mit Finger und Vibration können es; ohne passiert nichts', () => {
    device(true, () => true);
    expect(canVibrate()).toBe(true);
    device(false, () => true);
    expect(canVibrate()).toBe(false);
    device(true);
    expect(canVibrate()).toBe(false);
    expect(() => vibrate('go')).not.toThrow();
  });
});
