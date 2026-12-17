import type { Cue } from '../core/timer/cues';

// Klangschema (Doku 06, E-051): je Ereignis ein eigener, gut unterscheidbarer Ton.
// Erzeugt mit Web Audio statt Dateien: nichts zu laden, funktioniert offline.
const TONES: Record<Cue, readonly { f: number; at: number; dur: number }[]> = {
  tick: [{ f: 880, at: 0, dur: 0.12 }],
  go: [{ f: 1320, at: 0, dur: 0.5 }],
  rest: [
    { f: 660, at: 0, dur: 0.15 },
    { f: 660, at: 0.22, dur: 0.15 },
  ],
  holdTick: [{ f: 660, at: 0, dur: 0.08 }],
  holdStart: [{ f: 1100, at: 0, dur: 0.25 }],
  holdEnd: [
    { f: 1100, at: 0, dur: 0.12 },
    { f: 880, at: 0.16, dur: 0.3 },
  ],
  done: [
    { f: 880, at: 0, dur: 0.18 },
    { f: 1100, at: 0.22, dur: 0.18 },
    { f: 1320, at: 0.44, dur: 0.5 },
  ],
};

let ctx: AudioContext | undefined;

/** Muss aus einer Nutzer-Geste heraus aufgerufen werden (Start-Taste), sonst bleibt der Ton am Handy stumm. */
export function unlockAudio(): void {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
  } catch (err) {
    console.warn('Audio nicht verfügbar', err);
  }
}

export function play(cue: Cue): void {
  if (ctx?.state !== 'running') return;
  const t0 = ctx.currentTime;
  for (const tone of TONES[cue]) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.value = tone.f;
    // Kurze Hüllkurve gegen Knacken.
    gain.gain.setValueAtTime(0, t0 + tone.at);
    gain.gain.linearRampToValueAtTime(0.25, t0 + tone.at + 0.01);
    gain.gain.setValueAtTime(0.25, t0 + tone.at + tone.dur - 0.03);
    gain.gain.linearRampToValueAtTime(0, t0 + tone.at + tone.dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0 + tone.at);
    osc.stop(t0 + tone.at + tone.dur + 0.02);
  }
}
