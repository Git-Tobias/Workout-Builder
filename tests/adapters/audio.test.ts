import { beforeEach, describe, expect, it, vi } from 'vitest';

/** Nur, was die Klänge brauchen; der Zustand lässt sich von außen stören wie durch einen Anruf. */
class FakeAudio {
  static last: FakeAudio;
  state = 'running';
  currentTime = 0;
  destination = {};
  tones = 0;
  constructor() {
    FakeAudio.last = this;
  }
  resume() {
    this.state = 'running';
    return Promise.resolve();
  }
  createOscillator() {
    this.tones++;
    return { type: '', frequency: { value: 0 }, connect: (node: unknown) => node, start: () => {}, stop: () => {} };
  }
  createGain() {
    const gain = { setValueAtTime: () => {}, linearRampToValueAtTime: () => {} };
    return { gain, connect: (node: unknown) => node };
  }
}

describe('Klänge', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubGlobal('AudioContext', FakeAudio);
  });

  it('kommen nach einer Unterbrechung wieder, statt bis zum Ende stumm zu bleiben (B-160)', async () => {
    const { play, unlockAudio } = await import('../../src/adapters/audio');
    unlockAudio();
    play('go', 'normal');
    expect(FakeAudio.last.tones).toBe(1);
    FakeAudio.last.state = 'interrupted';
    play('tick', 'normal');
    play('go', 'normal');
    expect(FakeAudio.last.tones).toBe(2);
  });

  it('Aus bleibt aus und weckt den Ton nicht', async () => {
    const { play, unlockAudio } = await import('../../src/adapters/audio');
    unlockAudio();
    FakeAudio.last.state = 'suspended';
    play('go', 'off');
    expect(FakeAudio.last).toMatchObject({ state: 'suspended', tones: 0 });
  });
});
