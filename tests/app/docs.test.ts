// Doku im Repo (E-087): Links, Anker, Nummern und genannte Dateien müssen stimmen, sonst führt sie in die Irre.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import { describe, expect, it } from 'vitest';

const LOG = 'docs/entscheidungen/README.md';
const QUESTIONS = 'docs/offene-fragen.md';
const BUGS = 'docs/fehlerlog.md';
const NEEDS = 'docs/grundlagen/07-anforderungen.md';

const read = (path: string) => readFileSync(path, 'utf8');
const files = (dir: string, end: RegExp): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = join(dir, d.name);
    return d.isDirectory() ? files(p, end) : end.test(p) ? [p] : [];
  });

const DOCS = [...files('docs', /\.md$/), 'README.md', 'AGENTS.md', 'CLAUDE.md'];
const CODE = [...files('src', /\.(ts|svelte|css)$/), ...files('tests', /\.ts$/)];

const withoutCode = (s: string) => s.replace(/```[\s\S]*?```/g, '');

/** Anker einer Überschrift, wie GitHub ihn bildet. */
const anchorOf = (heading: string) =>
  [
    ...heading
      .trim()
      .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/[`*]/g, '')
      .toLowerCase(),
  ]
    .map((c) => (c === ' ' ? '-' : /[\p{L}\p{N}_-]/u.test(c) ? c : ''))
    .join('');

function anchors(path: string): Set<string> {
  const seen = new Map<string, number>();
  const out = new Set<string>();
  for (const [, heading = ''] of withoutCode(read(path)).matchAll(/^#{1,6} (.*)$/gm)) {
    const a = anchorOf(heading);
    const n = seen.get(a) ?? 0;
    seen.set(a, n + 1);
    out.add(n === 0 ? a : `${a}-${n}`);
  }
  return out;
}

const brokenLinks = (path: string): string[] =>
  [...withoutCode(read(path)).matchAll(/\]\(([^)\s]+)\)/g)].flatMap(([, link = '']) => {
    if (/^(https?|mailto):/.test(link)) return [];
    const [file = '', anchor = ''] = link.split('#');
    const target = file ? normalize(join(dirname(path), decodeURIComponent(file))) : path;
    if (!existsSync(target)) return [`${path}: ${link}`];
    return anchor && target.endsWith('.md') && !anchors(target).has(decodeURIComponent(anchor)) ? [`${path}: ${link}`] : [];
  });

/** Nummern der ersten Tabellenspalte, z. B. alle „E-…“ im Entscheidungslog. */
const rows = (path: string, prefix: string): string[] =>
  [...read(path).matchAll(new RegExp(`^\\| \\**(${prefix}-\\d+[a-z]?)\\**`, 'gm'))].map((m) => m[1] ?? '');

const repeated = (list: readonly string[]) => list.filter((x, i) => list.indexOf(x) !== i);

describe('Doku', () => {
  it('jeder Link und jeder Anker führt irgendwohin', () => {
    expect(DOCS.flatMap(brokenLinks)).toEqual([]);
  });

  it.each([
    ['E', LOG],
    ['F', QUESTIONS],
    ['B', BUGS],
    ['P', BUGS],
    ['FA', NEEDS],
    ['NFA', NEEDS],
  ])('%s-Nummern: jede gibt es genau einmal, keine genannte fehlt', (prefix, source) => {
    const known = rows(source, prefix);
    expect(known.length).toBeGreaterThan(10);
    expect(repeated(known)).toEqual([]);
    const cited = new RegExp(`(?<![\\w-])${prefix}-\\d{2,3}(?!\\d)`, 'g');
    const missing = [...DOCS, ...CODE].flatMap((p) =>
      [...new Set(read(p).match(cited) ?? [])].filter((n) => !known.includes(n)).map((n) => `${p}: ${n}`),
    );
    expect(missing).toEqual([]);
  });

  it('jede Zeile im Fehlerlog hat alle Spalten', () => {
    const table = read(BUGS)
      .split('\n')
      .filter((l) => /^\| B-\d+/.test(l));
    expect(table.filter((l) => l.replace(/\\\|/g, '').split('|').length !== 9).map((l) => l.slice(0, 40))).toEqual([]);
  });

  it('jede Prüfregel nennt einen Test, den es gibt, oder sagt „Von Hand“ (E-336)', () => {
    const rules = read(BUGS)
      .split('\n')
      .filter((l) => /^\| P-\d+/.test(l));
    const how = (l: string) => l.split(' | ').at(-1) ?? '';
    expect(rules.filter((l) => !/`tests\/[\w/.-]+`|\*\*Von Hand/.test(how(l))).map((l) => l.slice(2, 6))).toEqual([]);
    const missing = rules.flatMap((l) => [...how(l).matchAll(/`(tests\/[\w/.-]+)`/g)].map((m) => m[1] ?? '').filter((f) => !existsSync(f)));
    expect(missing).toEqual([]);
  });

  // Entscheidungslog und Fehlerlog erzählen die Geschichte, dort dürfen alte Dateien stehen.
  it('jede genannte Datei gibt es', () => {
    const missing = DOCS.filter((p) => p !== LOG && p !== BUGS).flatMap((p) =>
      [...read(p).matchAll(/`((?:src|tests|docs|experiments|public|\.github)\/[\w./*-]+)`/g)]
        .map((m) => m[1] ?? '')
        .filter((f) => !f.includes('*') && !existsSync(f))
        .map((f) => `${p}: ${f}`),
    );
    expect(missing).toEqual([]);
  });

  it('jeder Abschnitt, den ein Kommentar im Code nennt, steht in der Doku', () => {
    const plain = new Map(DOCS.map((p) => [p, read(p).replace(/[*`]/g, '')]));
    const byNumber = (n: string) => DOCS.find((p) => p.startsWith(`docs/grundlagen/${n}-`)) ?? `Doku ${n}`;
    const missing = CODE.flatMap((p) =>
      [...read(p).matchAll(/(?:Doku (\d\d)|(docs\/[\w/.-]+\.md)),? „([^“]+)“/g)]
        .map(([, n = '', path, section = '']) => ({ doc: path ?? byNumber(n), section }))
        .filter(({ doc, section }) => !plain.get(doc)?.includes(section))
        .map(({ doc, section }) => `${p}: ${doc} „${section}“`),
    );
    expect(missing).toEqual([]);
  });

  it('liest wirklich Dateien', () => {
    expect(DOCS.length).toBeGreaterThan(30);
    expect(CODE.every((p) => statSync(p).isFile())).toBe(true);
  });
});
