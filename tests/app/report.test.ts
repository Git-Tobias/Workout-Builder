import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { REPORT } from '../../src/i18n/de';

// Sätze aus docs/spezifikation/profil.md „Fehlerbericht“ (E-331).
beforeEach(() => {
  vi.resetModules();
  vi.stubGlobal('location', { hash: '#/start', origin: 'https://beispiel.de' });
});
afterEach(() => vi.unstubAllGlobals());

const load = () => import('../../src/app/problems');
const version = { pr: '267', commit: 'abc1234', at: '2026-12-31T18:40:00' };

describe('Version', () => {
  it('nennt Nummer und Tag, ohne Nummer die Kurzkennung', () => {
    expect(REPORT.version(version)).toBe('Version 267 · 31. Dez');
    expect(REPORT.version({ commit: 'abc1234', at: version.at })).toBe('Version abc1234 · 31. Dez');
  });
});

describe('Die letzten Fehler', () => {
  it('höchstens fünf, der neueste zuletzt', async () => {
    const { problem, problems } = await load();
    for (const n of [1, 2, 3, 4, 5, 6]) problem('Speichern ging nicht:', new Error(`Fall ${n}`));
    expect(problems().map((p) => p.text.slice(-6))).toEqual(['Fall 2', 'Fall 3', 'Fall 4', 'Fall 5', 'Fall 6']);
  });

  it('derselbe auf derselben Seite zählt hoch und verdrängt keinen anderen', async () => {
    const { problem, problems } = await load();
    problem('Laden ging nicht:', new Error('A'));
    for (let i = 0; i < 20; i++) problem('Laden ging nicht:', new Error('B'));
    problem('Laden ging nicht:', new Error('A'));
    expect(problems().map((p) => [p.text, p.times])).toEqual([
      ['Laden ging nicht: B', 20],
      ['Laden ging nicht: A', 2],
    ]);
    location.hash = '#/profil';
    problem('Laden ging nicht:', new Error('A'));
    expect(problems().map((p) => p.page)).toEqual(['#/start', '#/start', '#/profil']);
  });

  it('liest die Stellen auch, wie Firefox sie schreibt', async () => {
    const { problem, problems } = await load();
    const e = new Error('kaputt');
    e.stack = 'save@https://beispiel.de/assets/index.js:1:42\nasync*once@https://beispiel.de/assets/index.js:1:99\n';
    problem('Meldung:', e);
    expect(problems()[0]?.stack).toEqual(['save@/assets/index.js:1:42', 'async*once@/assets/index.js:1:99']);
  });

  it('nennt höchstens vier Stellen im Code, ohne die Adresse der App', async () => {
    const { problem, problems } = await load();
    const e = new Error('kaputt');
    e.stack = ['Error: kaputt', ...[1, 2, 3, 4, 5].map((n) => `    at f${n} (https://beispiel.de/assets/index.js:1:${n})`)].join('\n');
    problem('Meldung:', e);
    problem('Meldung:', 'nur ein Text');
    expect(problems().map((p) => p.stack)).toEqual([[1, 2, 3, 4].map((n) => `at f${n} (/assets/index.js:1:${n})`), []]);
  });
});

describe('Text des Berichts', () => {
  const base = { at: new Date(2026, 11, 31, 19, 2).getTime(), version, browser: 'Chrome 161', width: 412, height: 839 };

  it('ohne Fehler sagt er das', () => {
    expect(REPORT.text({ ...base, dark: true, installed: true, problems: [] })).toBe(
      [
        'MetCon Buddy, Fehlerbericht vom 31.12.2026, 19:02',
        'Version 267 vom 31.12.2026, 18:40 (abc1234)',
        'Ansicht: 412 × 839, dunkel, installiert',
        'Browser: Chrome 161',
        'Fehler seit dem Öffnen: keine',
      ].join('\n'),
    );
  });

  it('mit Fehlern nennt er Uhrzeit, Seite, Anzahl, Meldung und Stelle', () => {
    const at = new Date(2026, 11, 31, 19, 1).getTime();
    const problems = [
      { text: 'Laden ging nicht: A', page: '', at, times: 1, stack: [] },
      { text: 'Meldung: kaputt', page: '#/start', at, times: 3, stack: ['at f (/assets/index.js:1:2)'] },
    ];
    expect(
      REPORT.text({ ...base, dark: false, installed: false, problems })
        .split('\n')
        .slice(2),
    ).toEqual([
      'Ansicht: 412 × 839, hell, im Browser',
      'Browser: Chrome 161',
      'Fehler seit dem Öffnen:',
      '31.12.2026, 19:01 · #/',
      'Laden ging nicht: A',
      '31.12.2026, 19:01 · #/start · 3-mal',
      'Meldung: kaputt',
      'at f (/assets/index.js:1:2)',
    ]);
  });
});
