import { describe, expect, it } from 'vitest';
import { cuesBetween } from '../../src/core/timer/cues';
import { entryHold, resolveDose, splitSides, withHoldPrep } from '../../src/core/timer/dose';
import { buildPlan, replay, type TimerEvent } from '../../src/core/timer/engine';
import { formatClock } from '../../src/core/timer/format';
import type { Module, Workout } from '../../src/core/timer/model';
import { SAMPLE_WORKOUTS } from '../../src/core/timer/samples';
import { formatLabel, kgLabel } from '../../src/i18n/de';

const S = 1000;
const MIN = 60 * S;
const T0 = 1_700_000_000_000; // beliebiger Epoch-Bezug

function sample(id: string): Workout {
  const w = SAMPLE_WORKOUTS.find((x) => x.id === id);
  if (!w) throw new Error(`Beispiel fehlt: ${id}`);
  return w;
}

function run(workout: Workout, events: TimerEvent[], now: number, prepMs = 0) {
  // Wie im echten Ablauf: nur Ereignisse, die bis `now` passiert sind.
  return replay(
    workout,
    buildPlan(workout, prepMs),
    events.filter((e) => e.at <= now),
    now,
  );
}

const at = (ms: number) => T0 + ms;

const hold = (id: string, sec: number) => ({ id, name: id, measure: 'seconds', dose: { mode: 'fixed', value: sec } }) as const;
const reps = (id: string, n: number) => ({ id, name: id, measure: 'reps', dose: { mode: 'fixed', value: n } }) as const;

/** Feste Testdaten statt Beispiel-Workout, damit geänderte Beispiele die Tests nicht brechen. */
const CORE_HOLD: Workout = {
  id: 'core',
  name: 'E2MOM Core',
  modules: [
    {
      id: 'm1',
      role: 'Hauptteil',
      title: 'E2MOM × 4',
      format: { kind: 'everyX', intervalSec: 120, rounds: 4 },
      transition: { kind: 'direct' },
      entries: [hold('Plank', 40), hold('Hollow Hold', 30), hold('Wall Sit', 30)],
    },
  ],
};

describe('Dosis mit Schema (E-102)', () => {
  const m = sample('sample-21-15-9-finisher').modules[0] as Module;
  it('liest das Schema je Runde, mit Faktor und fester Dosis', () => {
    const [squat, , du, run200] = m.entries;
    if (!squat || !du || !run200) throw new Error('Einträge fehlen');
    expect([1, 2, 3].map((r) => resolveDose(squat, m, r).value)).toEqual([21, 15, 9]);
    expect([1, 2, 3].map((r) => resolveDose(du, m, r).value)).toEqual([42, 30, 18]);
    expect(resolveDose(run200, m, 2)).toEqual({ value: 200, measure: 'meters' });
  });
  it('rundet Faktoren auf ganze Wdh und Sekunden auf 5 s', () => {
    const mod: Module = { ...m, schema: [21, 15, 9] };
    const reps = { id: 'x', name: 'X', measure: 'reps', dose: { mode: 'schema', factor: 1.5 } } as const;
    const secs = { id: 'y', name: 'Y', measure: 'seconds', dose: { mode: 'schema', factor: 1.5 } } as const;
    expect(resolveDose(reps, mod, 1).value).toBe(32);
    expect(resolveDose(secs, mod, 3).value).toBe(15);
  });
});

describe('Uhr ohne Abdrift', () => {
  it('rechnet die Zeit aus der Uhr, nicht aus Ticks', () => {
    const w = sample('sample-kb-hinge-push');
    const v = run(w, [{ type: 'start', at: at(0) }], at(10 * MIN + 7));
    expect(v.activeMs).toBe(10 * MIN + 7);
  });
  it('zählt Pausen nicht als Arbeitszeit (E-043)', () => {
    const w = sample('sample-kb-hinge-push');
    const events: TimerEvent[] = [
      { type: 'start', at: at(0) },
      { type: 'pause', at: at(10 * S) },
      { type: 'resume', at: at(70 * S) },
    ];
    const v = run(w, events, at(75 * S));
    expect(v.activeMs).toBe(15 * S);
    expect(v.status).toBe('running');
  });
});

describe('Tabata, Übergang, AMRAP, Buy-out', () => {
  const w = sample('sample-kb-hinge-push');
  it('führt Vorlauf, Arbeit und Pause mit Countdown', () => {
    const plan = buildPlan(w, 10 * S);
    const v1 = replay(w, plan, [{ type: 'start', at: at(0) }], at(4 * S));
    expect(v1.segment?.kind).toBe('prep');
    expect(formatClock(v1.clockMs, v1.countsDown)).toBe('0:06');
    const v2 = replay(w, plan, [{ type: 'start', at: at(0) }], at(10 * S + 25 * S));
    expect(v2.segment).toMatchObject({ kind: 'rest', round: 1 });
    expect(formatClock(v2.clockMs, v2.countsDown)).toBe('0:05');
  });
  it('streicht die letzte Tabata-Pause und geht in die Übergangspause', () => {
    // 8 × 20 s Arbeit + 7 × 10 s Pause = 230 s, dann 60 s Übergang
    const v = run(w, [{ type: 'start', at: at(0) }], at(231 * S));
    expect(v.segment).toMatchObject({ kind: 'between', moduleIndex: 1 });
    expect(v.results[0]).toMatchObject({ moduleIndex: 0, endMs: 230 * S, capped: false });
  });
  it('zählt AMRAP-Runden per Tippen', () => {
    const start = 290 * S;
    const events: TimerEvent[] = [
      { type: 'start', at: at(0) },
      ...[1, 2, 3].map((i) => ({ type: 'round' as const, at: at(start + i * MIN) })),
    ];
    const v = run(w, events, at(start + 4 * MIN));
    expect(v.segment).toMatchObject({ kind: 'work', moduleIndex: 1 });
    expect(v.amrapRounds).toBe(3);
    expect(formatClock(v.clockMs, v.countsDown)).toBe('16:00');
  });
  it('beendet das Buy-out per Runde und dann das Workout', () => {
    const buyoutStart = 290 * S + 20 * MIN + 30 * S;
    const events: TimerEvent[] = [
      { type: 'start', at: at(0) },
      { type: 'round', at: at(buyoutStart + 70 * S) },
    ];
    const v = run(w, events, at(buyoutStart + 80 * S));
    expect(v.status).toBe('done');
    expect(v.activeMs).toBe(buyoutStart + 70 * S);
    expect(v.results.at(-1)).toMatchObject({ moduleIndex: 2, splitsMs: [70 * S], capped: false });
  });
  it('beendet das Buy-out beim Cap', () => {
    const buyoutStart = 290 * S + 20 * MIN + 30 * S;
    const v = run(w, [{ type: 'start', at: at(0) }], at(buyoutStart + 4 * MIN));
    expect(v.status).toBe('done');
    expect(v.results.at(-1)).toMatchObject({ moduleIndex: 2, capped: true, endMs: buyoutStart + 3 * MIN });
  });
});

describe('For Time mit Schema und AMRAP in der Restzeit (E-102)', () => {
  const w = sample('sample-21-15-9-finisher');
  it('zählt hoch, zeigt Cap-Rest und Splits je Stufe', () => {
    const events: TimerEvent[] = [
      { type: 'start', at: at(0) },
      { type: 'round', at: at(4 * MIN) },
      { type: 'round', at: at(7 * MIN) },
    ];
    const v = run(w, events, at(8 * MIN));
    expect(v.segment).toMatchObject({ kind: 'work', moduleIndex: 0, round: 3 });
    expect(v.countsDown).toBe(false);
    expect(formatClock(v.clockMs, false)).toBe('8:00');
    expect(v.capRemainingMs).toBe(7 * MIN);
  });
  it('läuft nach dem Hauptteil als AMRAP bis zum gemeinsamen Cap', () => {
    const events: TimerEvent[] = [
      { type: 'start', at: at(0) },
      { type: 'round', at: at(4 * MIN) },
      { type: 'round', at: at(7 * MIN) },
      { type: 'round', at: at(9 * MIN) },
      { type: 'round', at: at(11 * MIN) },
    ];
    const v = run(w, events, at(12 * MIN));
    expect(v.segment).toMatchObject({ kind: 'work', moduleIndex: 1 });
    expect(v.amrapRounds).toBe(1);
    expect(formatClock(v.clockMs, true)).toBe('3:00');
    expect(v.results[0]).toMatchObject({ splitsMs: [4 * MIN, 7 * MIN, 9 * MIN], capped: false });
    const end = run(w, events, at(16 * MIN));
    expect(end.status).toBe('done');
    expect(end.results[1]).toMatchObject({ moduleIndex: 1, capped: true, endMs: 15 * MIN, rounds: 1 });
  });
  it('lässt das AMRAP entfallen, wenn der Hauptteil den Cap reißt', () => {
    const v = run(w, [{ type: 'start', at: at(0) }], at(16 * MIN));
    expect(v.status).toBe('done');
    expect(v.results[0]).toMatchObject({ capped: true, endMs: 15 * MIN });
    expect(v.results[1]).toMatchObject({ capped: true, startMs: 15 * MIN, endMs: 15 * MIN });
  });
});

describe('EMOM/EXMOM und Steuerung', () => {
  const w = sample('sample-e3mom-pull-core');
  it('wechselt das Fenster automatisch und setzt den Fokus zurück', () => {
    const events: TimerEvent[] = [
      { type: 'start', at: at(0) },
      { type: 'focus', at: at(30 * S) },
      { type: 'focus', at: at(60 * S) },
    ];
    expect(run(w, events, at(90 * S)).focusIndex).toBe(2);
    const v = run(w, events, at(3 * MIN + 1));
    expect(v.segment?.round).toBe(2);
    expect(v.focusIndex).toBe(0);
  });
  it('macht den Rest des Fensters nach „Runde fertig“ zur Pause (E-039)', () => {
    const events: TimerEvent[] = [
      { type: 'start', at: at(0) },
      { type: 'round', at: at(100 * S) },
    ];
    expect(run(w, events, at(90 * S)).phase).toBe('work');
    const v = run(w, events, at(120 * S));
    expect(v.segment?.round).toBe(1);
    expect(v.phase).toBe('rest');
    expect(run(w, events, at(3 * MIN + 1)).phase).toBe('work');
  });
  it('beendet vorzeitig mit Finish (E-043)', () => {
    const v = run(
      w,
      [
        { type: 'start', at: at(0) },
        { type: 'finish', at: at(5 * MIN) },
      ],
      at(9 * MIN),
    );
    expect(v.status).toBe('done');
    expect(v.activeMs).toBe(5 * MIN);
    expect(v.results[0]).toMatchObject({ skipped: true, endMs: 5 * MIN });
  });
  it('überspringt ein Modul', () => {
    const k = sample('sample-kb-hinge-push');
    const v = run(
      k,
      [
        { type: 'start', at: at(0) },
        { type: 'skip', at: at(30 * S) },
      ],
      at(31 * S),
    );
    expect(v.segment).toMatchObject({ kind: 'between', moduleIndex: 1 });
    expect(v.results[0]).toMatchObject({ skipped: true, endMs: 30 * S });
  });
  it('ignoriert Ereignisse vor dem Start und doppelten Start', () => {
    const v = run(
      w,
      [
        { type: 'round', at: at(0) },
        { type: 'start', at: at(0) },
        { type: 'start', at: at(MIN) },
      ],
      at(2 * MIN),
    );
    expect(v.activeMs).toBe(2 * MIN);
  });
});

describe('Klänge (E-050, E-051)', () => {
  const w = sample('sample-kb-hinge-push');
  const plan = buildPlan(w, 10 * S);
  const v = (ms: number) => replay(w, plan, [{ type: 'start', at: at(0) }], at(ms));
  it('piept 3-2-1 vor dem Start und gibt das Startsignal einmal', () => {
    expect(cuesBetween(v(6900), v(7000))).toEqual(['tick']);
    expect(cuesBetween(v(7000), v(7500))).toEqual([]);
    expect(cuesBetween(v(9999), v(10_000))).toEqual(['go']);
  });
  it('meldet Pause und Ende', () => {
    expect(cuesBetween(v(29_999), v(30_000))).toEqual(['rest']);
    const idle = replay(w, plan, [], at(0));
    const done = replay(
      w,
      plan,
      [
        { type: 'start', at: at(0) },
        { type: 'finish', at: at(MIN) },
      ],
      at(MIN),
    );
    expect(cuesBetween(idle, done)).toEqual(['done']);
    expect(cuesBetween(done, done)).toEqual([]);
  });
});

describe('Anzeige der Uhr', () => {
  it('rundet Countdown auf und Hochzählen ab', () => {
    expect(formatClock(59_001, true)).toBe('1:00');
    expect(formatClock(59_999, false)).toBe('0:59');
    expect(formatClock(-5, true)).toBe('0:00');
  });
});

describe('Fehlkonfigurationen', () => {
  const entry = { id: 'e', name: 'Burpee', measure: 'reps', dose: { mode: 'fixed', value: 10 } } as const;
  const mod = (id: string, format: Module['format'], extra: Partial<Module> = {}): Module => ({
    id,
    role: 'main',
    title: id,
    format,
    entries: [entry],
    transition: { kind: 'direct' },
    ...extra,
  });

  it('nimmt bei leerem Schema die Rundenzahl des Formats', () => {
    const w: Workout = { id: 'w', name: 'W', modules: [mod('ft', { kind: 'forTime', rounds: 3 }, { schema: [] })] };
    expect(buildPlan(w, 0).filter((s) => s.kind === 'work')).toHaveLength(3);
  });

  it('lehnt AMRAP in der Restzeit ohne For Time mit Cap davor ab', () => {
    const w: Workout = { id: 'w', name: 'W', modules: [mod('ft', { kind: 'forTime', rounds: 1 }), mod('rest', { kind: 'amrapUntilCap' })] };
    expect(() => buildPlan(w, 0)).toThrow(/Cap/);
  });
});

describe('Zeit-Übungen mit Ladebalken (Tobis Test 16.12.)', () => {
  it('startet die Haltezeit beim Auswählen, wenn Wdh-Übungen im Modul sind', () => {
    const w = sample('sample-e3mom-pull-core');
    const events: TimerEvent[] = [{ type: 'start', at: at(0) }, ...[10, 20, 30].map((s) => ({ type: 'focus', at: at(s * S) }) as const)];
    expect(run(w, events, at(25 * S)).hold).toBeUndefined();
    const v = run(w, events, at(45 * S));
    expect(v.focusIndex).toBe(3);
    expect(v.hold).toMatchObject({ durationMs: 30 * S, elapsedMs: 15 * S, source: 'entry' });
  });

  it('wählt bei reinen Zeit-Übungen selbst weiter und macht danach Pause', () => {
    const w = CORE_HOLD;
    const v = (s: number) => run(w, [{ type: 'start', at: at(0) }], at(s * S));
    expect(v(10)).toMatchObject({ focusIndex: 0, phase: 'work', hold: { elapsedMs: 10 * S, durationMs: 40 * S } });
    expect(v(50)).toMatchObject({ focusIndex: 1, hold: { elapsedMs: 10 * S } });
    expect(v(75)).toMatchObject({ focusIndex: 2, phase: 'work' });
    expect(v(105)).toMatchObject({ focusIndex: 2, phase: 'rest' });
    expect(v(125)).toMatchObject({ focusIndex: 0, phase: 'work', segment: { round: 2 } });
  });

  it('piept zu Beginn und Ende jeder Haltezeit, ohne doppelt zum Rundenstart', () => {
    const w = CORE_HOLD;
    const plan = buildPlan(w, 0);
    const v = (ms: number) => replay(w, plan, [{ type: 'start', at: at(0) }], at(ms));
    expect(cuesBetween(v(39_950), v(40_000))).toEqual(['holdStart']);
    expect(cuesBetween(v(99_950), v(100_000))).toEqual(['holdEnd']);
    expect(cuesBetween(v(119_950), v(120_000))).toEqual(['go']);
  });

  it('schließt For Time nur mit Zeit-Übungen selbst ab und zählt AMRAP-Runden', () => {
    const base = { role: 'main', title: 'x', transition: { kind: 'direct' }, entries: [hold('a', 20), hold('b', 10)] } as const;
    const ft: Workout = { id: 'f', name: 'F', modules: [{ ...base, id: 'm', format: { kind: 'forTime', rounds: 2 } }] };
    const done = run(ft, [{ type: 'start', at: at(0) }], at(61 * S));
    expect(done.status).toBe('done');
    expect(done.results[0]?.splitsMs).toEqual([30 * S, 60 * S]);
    const am: Workout = { id: 'a', name: 'A', modules: [{ ...base, id: 'm', format: { kind: 'amrap', durationSec: 100 } }] };
    expect(run(am, [{ type: 'start', at: at(0) }], at(70 * S))).toMatchObject({ amrapRounds: 2, focusIndex: 0 });
    expect(run(am, [{ type: 'start', at: at(0) }], at(101 * S)).results[0]?.rounds).toBe(3);
  });

  it('zeigt bei Intervallen den Arbeitsabschnitt als Haltezeit', () => {
    const v = run(sample('sample-kb-hinge-push'), [{ type: 'start', at: at(0) }], at(5 * S));
    expect(v.hold).toMatchObject({ durationMs: 20 * S, elapsedMs: 5 * S, source: 'segment' });
    expect(run(sample('sample-kb-hinge-push'), [{ type: 'start', at: at(0) }], at(25 * S)).phase).toBe('rest');
  });
});

describe('Vorbereitung vor Zeit-Übungen (E-123)', () => {
  const core = withHoldPrep(CORE_HOLD, 3);
  // Mit Vorlauf 10 s, wie im echten Ablauf: Das erste Fenster beginnt nach einem 3-2-1.
  const v = (ms: number) => run(core, [{ type: 'start', at: at(0) }], at(ms + 10 * S), 10 * S);

  it('übernimmt den Standard nur, wo nichts eingestellt ist', () => {
    const own = { ...core.modules[0], entries: [{ ...core.modules[0]?.entries[0], prepSec: 0 }] };
    expect(withHoldPrep({ ...core, modules: [own as Module] }, 3).modules[0]?.entries[0]?.prepSec).toBe(0);
    expect(core.modules[0]?.entries.map((e) => e.prepSec)).toEqual([3, 3, 3]);
  });

  it('lässt die erste Übung nach dem 3-2-1 des Fensters ohne Vorbereitung, die folgenden mit', () => {
    expect(v(10 * S)).toMatchObject({ focusIndex: 0, hold: { prepMs: 0, elapsedMs: 10 * S } });
    expect(v(41 * S)).toMatchObject({ focusIndex: 1, hold: { prepMs: 3 * S, durationMs: 30 * S, elapsedMs: 1 * S } });
    // 40 + 3 + 30 + 3 + 30 = 106 s, danach Pause bis zum nächsten Fenster
    expect(v(105 * S).phase).toBe('work');
    expect(v(107 * S).phase).toBe('rest');
  });

  it('piept Ende, Vorbereitung und Beginn nacheinander', () => {
    const plan = buildPlan(core, 10 * S);
    const r = (ms: number) => replay(core, plan, [{ type: 'start', at: at(0) }], at(ms + 10 * S));
    expect(cuesBetween(r(39_950), r(40_000))).toEqual(['holdEnd']);
    expect(cuesBetween(r(40_950), r(41_000))).toEqual(['holdTick']);
    expect(cuesBetween(r(41_500), r(41_600))).toEqual([]);
    expect(cuesBetween(r(42_950), r(43_000))).toEqual(['holdStart']);
  });

  it('startet bei selbst gewählter Zeit-Übung mit Vorbereitung', () => {
    const w = withHoldPrep(sample('sample-e3mom-pull-core'), 3);
    const events: TimerEvent[] = [{ type: 'start', at: at(0) }, ...[10, 20, 30].map((s) => ({ type: 'focus', at: at(s * S) }) as const)];
    expect(run(w, events, at(32 * S)).hold).toMatchObject({ prepMs: 3 * S, durationMs: 30 * S, elapsedMs: 2 * S });
  });
});

describe('Wann das Workout endete (E-206)', () => {
  const w: Workout = {
    id: 'w',
    name: 'AMRAP',
    modules: [
      {
        id: 'm',
        role: 'Hauptteil',
        title: '',
        format: { kind: 'amrap', durationSec: 60 },
        entries: [reps('Air Squat', 20)],
        transition: { kind: 'direct' },
      },
    ],
  };
  const start: TimerEvent = { type: 'start', at: at(0) };
  const paused: TimerEvent[] = [start, { type: 'pause', at: at(20 * S) }];
  it('zählt die Uhrzeit des Endes, egal wann man nachsieht', () => {
    expect(run(w, [start], at(30 * S)).endedAt).toBeUndefined();
    expect(run(w, [start], at(90 * MIN)).endedAt).toBe(at(MIN));
  });
  it('rechnet die Pause-Taste mit', () => {
    expect(run(w, [...paused, { type: 'resume', at: at(10 * MIN) }], at(90 * MIN)).endedAt).toBe(at(10 * MIN + 40 * S));
  });
  it.each(['finish', 'skip'] as const)('mit „%s“ beendet, auch in der Pause', (type) => {
    expect(run(w, [start, { type, at: at(30 * S) }], at(90 * MIN)).endedAt).toBe(at(30 * S));
    expect(run(w, [...paused, { type, at: at(5 * MIN) }], at(90 * MIN)).endedAt).toBe(at(5 * MIN));
  });
});

describe('Runde zurücknehmen (E-123)', () => {
  const w = sample('sample-21-15-9-finisher');
  const start: TimerEvent = { type: 'start', at: at(0) };

  it('nimmt eine versehentliche Runde zurück, als wäre sie nie getippt worden', () => {
    const tapped = run(w, [start, { type: 'round', at: at(MIN) }], at(MIN + 5 * S));
    expect(tapped.segment?.round).toBe(2);
    expect(tapped.undoRef).toBe(at(MIN));
    const v = run(w, [start, { type: 'round', at: at(MIN) }, { type: 'undo', at: at(MIN + 5 * S), ref: at(MIN) }], at(MIN + 10 * S));
    expect(v.segment?.round).toBe(1);
    expect(v.clockMs).toBe(MIN + 10 * S);
    expect(v.undoRef).toBeUndefined();
  });

  it('bietet das nur eine Minute lang an', () => {
    expect(run(w, [start, { type: 'round', at: at(MIN) }], at(2 * MIN + 1)).undoRef).toBeUndefined();
  });

  it('holt auch ein versehentlich beendetes Workout zurück', () => {
    const k = sample('sample-kb-hinge-push');
    const end = 8 * 30 * S - 10 * S + 60 * S + 20 * MIN + 30 * S + 30 * S;
    const done = run(k, [start, { type: 'round', at: at(end) }], at(end));
    expect(done.status).toBe('done');
    const back = run(k, [start, { type: 'round', at: at(end) }, { type: 'undo', at: at(end + 3 * S), ref: at(end) }], at(end + 4 * S));
    expect(back.status).toBe('running');
  });

  it('bietet nach „Workout beenden“ das Ende an, nicht die Runde davor (E-345)', () => {
    const k = sample('sample-kb-hinge-push');
    const amrapEnd = 8 * 30 * S - 10 * S + 60 * S + 20 * MIN;
    const v = run(
      k,
      [start, { type: 'round', at: at(amrapEnd - 20 * S) }, { type: 'finish', at: at(amrapEnd - 10 * S) }],
      at(amrapEnd - 5 * S),
    );
    expect(v).toMatchObject({ status: 'done', undoRef: at(amrapEnd - 10 * S), undoKind: 'finish' });
  });

  describe('Modul und Workout beenden (E-345)', () => {
    const entry = { id: 'e', name: 'E', measure: 'reps', dose: { mode: 'fixed', value: 5 } } as const;
    const one = (id: string): Module => ({
      id,
      role: 'r',
      title: id,
      format: { kind: 'amrap', durationSec: 300 },
      entries: [{ ...entry, id }],
      transition: { kind: 'direct' },
    });
    const two: Workout = { id: 'w', name: 'W', modules: [one('a'), one('b')] };
    const ev = (type: 'round' | 'skip' | 'finish' | 'pause', sec: number): TimerEvent => ({ type, at: at(sec * S) });
    const undo = (sec: number, ref: number): TimerEvent => ({ type: 'undo', at: at(sec * S), ref: at(ref * S) });

    it('führt ins Modul zurück, die Runden sind noch da und die Uhr ist weitergelaufen', () => {
      const taps = [start, ev('round', 20), ev('skip', 40)];
      expect(run(two, taps, at(50 * S))).toMatchObject({ segment: { moduleIndex: 1 }, undoRef: at(40 * S), undoKind: 'skip' });
      const back = run(two, [...taps, undo(50, 40)], at(55 * S));
      expect(back).toMatchObject({ segment: { moduleIndex: 0 }, amrapRounds: 1, clockMs: 245 * S, results: [] });
      // Danach ist die Runde davor wieder das Letzte.
      expect(back).toMatchObject({ undoRef: at(20 * S), undoKind: 'round' });
    });

    it('führt ins Workout zurück; angehalten bleibt es angehalten', () => {
      expect(run(two, [start, ev('finish', 40), undo(50, 40)], at(55 * S))).toMatchObject({ status: 'running', clockMs: 245 * S });
      const paused = run(two, [start, ev('pause', 30), ev('finish', 40), undo(50, 40)], at(55 * S));
      expect(paused).toMatchObject({ status: 'paused', clockMs: 270 * S });
    });

    it('nur eine Minute lang, und nicht nach einem Ende von selbst', () => {
      expect(run(two, [start, ev('finish', 40)], at(101 * S)).undoRef).toBeUndefined();
      expect(run(two, [start, ev('round', 595)], at(601 * S))).toMatchObject({ status: 'done', undoRef: undefined });
    });

    it('endete die Zeit inzwischen von selbst, gilt dieses Ende', () => {
      const v = run(two, [start, ev('finish', 590), undo(610, 590)], at(615 * S));
      expect(v).toMatchObject({ status: 'done', endedAt: at(600 * S), results: [{ skipped: false }, { skipped: false }] });
    });
  });

  it('macht im EMOM die Pause des Fensters wieder zur Arbeit', () => {
    const e = sample('sample-e3mom-pull-core');
    const v = run(e, [start, { type: 'round', at: at(MIN) }, { type: 'undo', at: at(MIN + S), ref: at(MIN) }], at(MIN + 2 * S));
    expect(v.phase).toBe('work');
  });
});

describe('Vorbereitung nach Überspringen (E-123)', () => {
  it('gibt der ersten Zeit-Übung ihre Vorbereitung, wenn kein 3-2-1 lief', () => {
    const hold = { id: 'h', name: 'Plank', measure: 'seconds', dose: { mode: 'fixed', value: 30 }, prepSec: 3 } as const;
    const w: Workout = {
      id: 'w',
      name: 'W',
      modules: [
        { id: 'a', role: 'r', title: 'A', format: { kind: 'amrap', durationSec: 300 }, entries: [], transition: { kind: 'direct' } },
        {
          id: 'b',
          role: 'r',
          title: 'B',
          format: { kind: 'everyX', intervalSec: 60, rounds: 2 },
          entries: [hold],
          transition: { kind: 'direct' },
        },
      ],
    };
    const v = run(
      w,
      [
        { type: 'start', at: at(0) },
        { type: 'skip', at: at(10 * S) },
      ],
      at(11 * S),
    );
    expect(v.hold).toMatchObject({ prepMs: 3 * S });
    expect(run(w, [{ type: 'start', at: at(0) }], at(301 * S)).hold).toMatchObject({ prepMs: 0 });
  });
});

const mod = (format: Module['format'], entries: Module['entries']): Workout => ({
  id: 'w',
  name: 'W',
  modules: [{ id: 'm', role: 'r', title: 'T', format, entries, transition: { kind: 'direct' } }],
});
const start: TimerEvent = { type: 'start', at: at(0) };
const focus = (s: number, index?: number): TimerEvent => ({ type: 'focus', at: at(s * S), ...(index === undefined ? {} : { index }) });

describe('Nach einer Zeit-Übung von allein weiter (E-127)', () => {
  it('schließt die For-Time-Runde ab, wenn die letzte Übung eine Zeit-Übung ist', () => {
    const w = mod({ kind: 'forTime', rounds: 2 }, [reps('a', 10), hold('b', 20)]);
    const v = run(w, [start, focus(10)], at(31 * S));
    expect(v).toMatchObject({ segment: { round: 2 }, focusIndex: 0, autoSteps: 1 });
    expect(v.results).toEqual([]);
    expect(run(w, [start, focus(10)], at(30 * S)).segment?.round).toBe(2);
  });

  it('geht in der Runde zur nächsten Übung und zählt im AMRAP die Runde', () => {
    const w = mod({ kind: 'amrap', durationSec: 300 }, [hold('a', 10), reps('b', 5), hold('c', 10)]);
    expect(run(w, [start], at(11 * S))).toMatchObject({ focusIndex: 1, autoSteps: 1, amrapRounds: 0 });
    expect(run(w, [start, focus(20)], at(31 * S))).toMatchObject({ focusIndex: 0, amrapRounds: 1, autoSteps: 2 });
  });

  it('macht im EMOM den Rest des Fensters zur Pause', () => {
    const w = mod({ kind: 'everyX', intervalSec: 60, rounds: 2 }, [reps('a', 10), hold('b', 20)]);
    expect(run(w, [start, focus(10)], at(31 * S)).phase).toBe('rest');
    expect(run(w, [start, focus(10)], at(61 * S))).toMatchObject({ phase: 'work', focusIndex: 0, segment: { round: 2 } });
  });

  it('piept zum Ende, auch wenn danach eine Wdh-Übung kommt', () => {
    const w = mod({ kind: 'amrap', durationSec: 300 }, [hold('a', 10), reps('b', 5)]);
    const plan = buildPlan(w, 0);
    const r = (ms: number) => replay(w, plan, [start], at(ms));
    expect(cuesBetween(r(9_950), r(10_000))).toEqual(['holdEnd']);
    expect(cuesBetween(r(10_000), r(10_050))).toEqual([]);
  });
});

describe('Einseitige Übungen und Double (E-127)', () => {
  const side = { ...hold('Side Plank', 20), prepSec: 3, sides: 'sequential' } as const;

  it('teilt „nacheinander“ in zwei Zeilen Links und Rechts (E-128)', () => {
    const w = splitSides(mod({ kind: 'forTime', rounds: 1 }, [reps('a', 10), side]));
    expect(w.modules[0]?.entries.map((e) => [e.id, e.side, e.sides])).toEqual([
      ['a', undefined, undefined],
      ['Side Plank-L', 'L', undefined],
      ['Side Plank-R', 'R', undefined],
    ]);
  });

  it('hält erst links, dann rechts mit Vorbereitung als Seitenwechsel', () => {
    const w = splitSides(mod({ kind: 'forTime', rounds: 1 }, [reps('a', 10), side]));
    const v = (s: number) => run(w, [start, focus(10)], at(s * S));
    expect(v(20)).toMatchObject({ focusIndex: 1, hold: { side: 'L', elapsedMs: 10 * S } });
    expect(v(34)).toMatchObject({ focusIndex: 2, autoSteps: 1, hold: { side: 'R', prepMs: 3 * S, elapsedMs: 1 * S } });
    expect(v(57).status).toBe('done');
    const plan = buildPlan(w, 0);
    const r = (ms: number) => replay(w, plan, [start, focus(10)], at(ms));
    expect(cuesBetween(r(32_950), r(33_000))).toEqual(['holdEnd']);
  });

  it('plant beide Seiten in zeitgesteuerten Modulen ein', () => {
    const w = splitSides(mod({ kind: 'forTime', rounds: 1 }, [hold('a', 10), side]));
    expect(run(w, [start], at(60 * S)).status).toBe('done');
    expect(run(w, [start], at(55 * S))).toMatchObject({ focusIndex: 2, hold: { side: 'R' } });
  });

  it('wechselt die Seite je Runde und verdoppelt abwechselnde Zeiten', () => {
    const m = mod({ kind: 'everyX', intervalSec: 60, rounds: 2 }, []).modules[0] as Module;
    expect(entryHold({ ...hold('x', 20), sides: 'perRound' }, m, 2)).toEqual({ prepMs: 0, durationMs: 20 * S, side: 'R' });
    expect(entryHold({ ...hold('x', 20), sides: 'alternating' }, m, 1)).toEqual({ prepMs: 0, durationMs: 40 * S });
    expect(entryHold(reps('x', 5), m, 1)).toBeUndefined();
  });

  it('schreibt Double als 2 × kg', () => {
    expect(kgLabel({ kg: 16, count: 2 })).toBe('2 × 16 kg');
    expect(kgLabel({ kg: 10, kind: 'assist' })).toBe('BW − 10 kg');
    expect(kgLabel({ kg: 10, kind: 'added' })).toBe('BW + 10 kg');
    expect(kgLabel({ range: 'Light', kind: 'bodyweight' })).toBe('BW');
    // B-019: Dezimalzahlen deutsch, nie „22.5 kg“.
    expect(kgLabel({ kg: 22.5 })).toBe('22,5 kg');
  });
});

describe('Antippen und Springen (E-127)', () => {
  it('setzt den Fokus direkt auf die angetippte Übung', () => {
    const w = mod({ kind: 'amrap', durationSec: 300 }, [reps('a', 5), reps('b', 5), hold('c', 30)]);
    expect(run(w, [start, focus(5, 2)], at(10 * S))).toMatchObject({ focusIndex: 2, hold: { elapsedMs: 5 * S } });
    expect(run(w, [start, focus(5, 7)], at(10 * S)).focusIndex).toBe(0);
  });

  it('lässt die Abfolge im zeitgesteuerten Modul zur angetippten Übung springen', () => {
    const v = (s: number) => run(CORE_HOLD, [start, focus(10, 2)], at(s * S));
    expect(v(15)).toMatchObject({ focusIndex: 2, hold: { elapsedMs: 5 * S }, segmentRemainingMs: 105 * S });
    expect(v(41).phase).toBe('rest');
    expect(run(CORE_HOLD, [start, focus(50, 0)], at(55 * S))).toMatchObject({ focusIndex: 0, hold: { elapsedMs: 5 * S } });
  });

  it('springt bei Timern ohne Übungen zu einem Schritt im Modul, auch zum Anfang', () => {
    const w = sample('timer-tabata');
    const jump = (s: number, index: number): TimerEvent => ({ type: 'jump', at: at(s * S), index });
    expect(run(w, [start, jump(65, 0)], at(70 * S))).toMatchObject({ segmentIndex: 0, segment: { round: 1 }, clockMs: 15 * S });
    expect(run(w, [start, jump(5, 6)], at(6 * S))).toMatchObject({ segmentIndex: 6, segment: { round: 4, kind: 'work' } });
    expect(run(w, [start, jump(5, 99)], at(6 * S)).segmentIndex).toBe(0);
  });
});

describe('Befunde aus dem Review (E-127)', () => {
  it('wechselt „Seite je Runde“ im AMRAP mit den gezählten Runden', () => {
    const w = mod({ kind: 'amrap', durationSec: 300 }, [reps('a', 5), { ...hold('b', 10), sides: 'perRound' }]);
    const round: TimerEvent = { type: 'round', at: at(20 * S) };
    expect(run(w, [start, focus(5)], at(7 * S)).hold?.side).toBe('L');
    expect(run(w, [start, round, focus(25)], at(27 * S)).hold?.side).toBe('R');
    const timed = mod({ kind: 'amrap', durationSec: 300 }, [{ ...hold('b', 10), sides: 'perRound' }]);
    expect(run(timed, [start], at(5 * S)).hold?.side).toBe('L');
    expect(run(timed, [start], at(15 * S)).hold?.side).toBe('R');
  });

  it('zählt einen Runden-Tipp direkt nach einer selbst abgeschlossenen Runde nicht', () => {
    const w = mod({ kind: 'forTime', rounds: 3 }, [reps('a', 10), hold('b', 20)]);
    const tap = (s: number): TimerEvent => ({ type: 'round', at: at(s * S) });
    expect(run(w, [start, focus(10), tap(31)], at(32 * S)).segment?.round).toBe(2);
    expect(run(w, [start, focus(10), tap(40)], at(41 * S)).segment?.round).toBe(3);
  });

  it('startet die angetippte Übung mit Vorbereitung statt mit dem Endton', () => {
    const w = withHoldPrep(CORE_HOLD, 3);
    const plan = buildPlan(w, 0);
    const r = (ms: number, ev: TimerEvent[]) => replay(w, plan, ev, at(ms));
    const tapped = [start, focus(10, 2)];
    expect(cuesBetween(r(9_950, [start]), r(10_000, tapped))).toEqual(['holdTick']);
  });
});

describe('Weiter in Pause, Vorlauf und Übergang (E-131)', () => {
  const tabata = sample('timer-tabata');
  const next = (ms: number): TimerEvent => ({ type: 'next', at: at(ms) });
  it('überspringt nur die Pause, das Workout läuft weiter', () => {
    const v = run(tabata, [start, next(22 * S)], at(23 * S));
    expect(v.status).toBe('running');
    expect(v.segment).toMatchObject({ kind: 'work', round: 2 });
    expect(v.results).toHaveLength(0);
  });
  it('überspringt den Vorlauf', () => {
    const v = run(tabata, [start, next(2 * S)], at(3 * S), 10 * S);
    expect(v.segment).toMatchObject({ kind: 'work', round: 1 });
  });
  it('lässt die Arbeit unberührt', () => {
    expect(run(tabata, [start, next(5 * S)], at(6 * S)).segment).toMatchObject({ kind: 'work', round: 1 });
  });
  it('beendet nach der letzten Pause das Workout regulär, nicht als übersprungen', () => {
    const w = mod({ kind: 'intervals', workSec: 20, restSec: 10, rounds: 2, skipLastRest: false }, []);
    const v = run(w, [start, next(52 * S)], at(53 * S));
    expect(v.status).toBe('done');
    expect(v.results[0]).toMatchObject({ skipped: false, endMs: 52 * S });
  });
});

describe('Inhaltliche Prüfung 17.12.', () => {
  it('zählt den Vorlauf nicht zur Workout-Zeit (Brutto, Gesamtzeit)', () => {
    const w = sample('timer-tabata');
    expect(run(w, [start], at(5 * S), 10 * S).workoutMs).toBe(0);
    expect(run(w, [start], at(25 * S), 10 * S).workoutMs).toBe(15 * S);
  });
  it('nimmt im AMRAP mit Schema die Stufe der getippten Runde, auch für Haltezeiten', () => {
    const base = mod({ kind: 'amrap', durationSec: 600 }, [
      { id: 'p', name: 'Plank', measure: 'seconds', dose: { mode: 'schema', factor: 1 } },
      reps('Burpee', 5),
    ]);
    const w: Workout = { ...base, modules: base.modules.map((m) => ({ ...m, schema: [20, 30] })) };
    expect(run(w, [start], at(S)).hold).toMatchObject({ durationMs: 20 * S });
    const v = run(w, [start, { type: 'round', at: at(60 * S) }, focus(61, 0)], at(62 * S));
    expect(v.hold).toMatchObject({ durationMs: 30 * S });
  });
  it('schreibt Fenster ohne volle Minuten nicht als EXMOM', () => {
    expect(formatLabel({ kind: 'everyX', intervalSec: 90, rounds: 10 })).toBe('Alle 1:30 × 10');
    expect(formatLabel({ kind: 'everyX', intervalSec: 120, rounds: 6 })).toBe('E2MOM × 6');
  });
});
