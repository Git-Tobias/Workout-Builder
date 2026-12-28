import { describe, expect, it } from 'vitest';
import { finish } from '../../src/core/library/edit';
import { type Exercise, hasHowTo } from '../../src/core/library/exercise';
import { START_EXERCISES } from '../../src/core/library/start-exercises';
import { VideoSchema, videoFrom, videoLink } from '../../src/core/library/video';

const ID = 'aB3_-xYz901';

describe('YouTube-Link (E-305)', () => {
  it.each([
    `https://youtu.be/${ID}`,
    `https://youtu.be/${ID}?si=AbC123`,
    `https://www.youtube.com/watch?v=${ID}`,
    `https://m.youtube.com/watch?app=desktop&v=${ID}&list=PL1`,
    `youtube.com/shorts/${ID}?feature=share`,
    `https://www.youtube.com/live/${ID}`,
    `https://www.youtube-nocookie.com/embed/${ID}`,
    `  https://youtu.be/${ID}  `,
  ])('erkennt %s', (link) => expect(videoFrom(link)).toEqual({ id: ID }));

  it.each([
    ['?t=90', 90],
    ['?t=90s', 90],
    ['?si=x&t=1m30s', 90],
    ['?t=1h2m3s', 3723],
    ['?start=12', 12],
  ])('Startzeit %s', (tail, start) => expect(videoFrom(`https://youtu.be/${ID}${tail}`)).toEqual({ id: ID, start }));

  it.each([
    '',
    'KB Swing',
    ID,
    'https://youtu.be/kurz',
    `https://youtu.be/${ID}zulang`,
    'https://www.youtube.com/@CrossFit',
    `https://example.com/watch?v=${ID}`,
    `https://youtube.com.example.com/watch?v=${ID}`,
    `javascript:alert(1)//youtu.be/${ID}`,
  ])('weist „%s“ ab', (text) => expect(videoFrom(text)).toBeUndefined());

  it('unbrauchbare Startzeit: Video von vorn', () => {
    for (const t of ['0', 'abc', '999999999']) expect(videoFrom(`https://youtu.be/${ID}?t=${t}`)).toEqual({ id: ID });
  });

  it('der gezeigte Link führt zum selben Video', () => {
    for (const video of [{ id: ID }, { id: ID, start: 12 }]) expect(videoFrom(videoLink(video))).toEqual(video);
  });

  it('gespeichert wird nur eine echte Kennung', () => {
    expect(VideoSchema.safeParse({ id: ID, start: 12 }).success).toBe(true);
    for (const id of ['', '"><script>x', `${ID}?autoplay=1`]) expect(VideoSchema.safeParse({ id }).success).toBe(false);
  });
});

describe('Beschreibung und Bewegungsstandard (E-305)', () => {
  const swing = START_EXERCISES.find((e) => e.id === 'kb-swing') as Exercise;

  it('Speichern räumt auf: leere Zeilen, Ränder und Aufzählungszeichen weg', () => {
    const e = finish({ ...swing, description: '  Aus der Hüfte. ', standard: '- Unten: tief\n\n • Oben: gestreckt \n-5 kg geht auch' });
    expect(e.description).toBe('Aus der Hüfte.');
    expect(e.standard).toBe('Unten: tief\nOben: gestreckt\n-5 kg geht auch');
  });

  it('leer heißt: Feld fehlt', () => {
    const e = finish({ ...swing, description: ' ', standard: '\n - \n' });
    expect('description' in e || 'standard' in e).toBe(false);
  });

  it('Standardübungen sind schon aufgeräumt', () => {
    for (const e of START_EXERCISES) expect(finish(e)).toEqual(e);
  });

  it('die Zeile gibt es, sobald etwas eingetragen ist', () => {
    expect(hasHowTo({})).toBe(false);
    for (const x of [{ cue: 'a' }, { description: 'a' }, { standard: 'a' }, { video: { id: ID } }]) expect(hasHowTo(x)).toBe(true);
  });
});
