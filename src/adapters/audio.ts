import type { SoundLevel } from '../core/settings';
import type { Cue } from '../core/timer/cues';

// Klangschema (Doku 06, E-051): je Ereignis ein eigener, gut unterscheidbarer Ton.
// Erzeugt mit Web Audio statt Dateien: nichts zu laden, funktioniert offline.
const TONES: Record<Cue, readonly { f: number; at: number; dur: number }[]> = {
  tick: [{ f: 880, at: 0, dur: 0.12 }],
  go: [{ f: 1320, at: 0, dur: 0.5 }],
  // Wie der Startton, aber zweistufig nach oben: sofort als Start erkennbar und doch anders (E-260).
  lastRound: [
    { f: 1320, at: 0, dur: 0.15 },
    { f: 1760, at: 0.2, dur: 0.5 },
  ],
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
  // Tief, kurz und dicht hintereinander: klingt wie Klopfen, nicht wie 3-2-1 oder die Pause.
  finalPush: [
    { f: 440, at: 0, dur: 0.06 },
    { f: 440, at: 0.12, dur: 0.06 },
    { f: 440, at: 0.24, dur: 0.06 },
  ],
  // Tief, lang und steigend: Gleich beginnt etwas anderes, nicht die nächste Runde (E-264).
  insertSoon: [
    { f: 330, at: 0, dur: 0.35 },
    { f: 495, at: 0.42, dur: 0.45 },
  ],
  done: [
    { f: 880, at: 0, dur: 0.18 },
    { f: 1100, at: 0.22, dur: 0.18 },
    { f: 1320, at: 0.44, dur: 0.5 },
  ],
};

/** Lautstärke je Stufe (E-199), etwa 10 dB auseinander: deutlich hörbar verschieden. */
const GAIN: Record<SoundLevel, number> = { off: 0, quiet: 0.08, normal: 0.25, loud: 0.75 };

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

/** Hörprobe im Profil: Beim ersten Tipp läuft der Ton erst einen Moment später an. */
export async function preview(cue: Cue, level: SoundLevel): Promise<void> {
  unlockAudio();
  try {
    await ctx?.resume();
  } catch (err) {
    console.warn('Audio nicht verfügbar', err);
  }
  play(cue, level);
}

export function play(cue: Cue, level: SoundLevel): void {
  if (level === 'off' || !ctx) return;
  if (ctx.state !== 'running') {
    // Anruf oder Wechsel des Kopfhörers können den Ton anhalten; ohne das hier bliebe der Rest des Workouts stumm (B-160).
    ctx.resume().catch((err: unknown) => console.warn('Audio nicht verfügbar', err));
    return;
  }
  const loud = GAIN[level];
  const t0 = ctx.currentTime;
  for (const tone of TONES[cue]) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.value = tone.f;
    // Kurze Hüllkurve gegen Knacken.
    gain.gain.setValueAtTime(0, t0 + tone.at);
    gain.gain.linearRampToValueAtTime(loud, t0 + tone.at + 0.01);
    gain.gain.setValueAtTime(loud, t0 + tone.at + tone.dur - 0.03);
    gain.gain.linearRampToValueAtTime(0, t0 + tone.at + tone.dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0 + tone.at);
    osc.stop(t0 + tone.at + tone.dur + 0.02);
  }
}
