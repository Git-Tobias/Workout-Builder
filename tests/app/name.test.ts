import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

// Name der App (E-197, E-198): überall MetCon Buddy, auch unter dem Symbol. Adresse und Speicher bleiben, sonst wären die Daten weg.
const read = (path: string) => readFileSync(path, 'utf8');

test('Browser-Tab und Manifest nennen die App MetCon Buddy', () => {
  const html = read('index.html');
  const config = read('vite.config.ts');
  expect(html).toContain('<title>MetCon Buddy</title>');
  expect(config).toContain("name: 'MetCon Buddy',");
  expect(config).toContain("short_name: 'MetCon Buddy',");
  expect(html + config).not.toContain('Workout Builder');
});

test('Adresse und Speicher behalten ihren Namen', () => {
  expect(read('vite.config.ts')).toContain("base: '/Workout-Builder/',");
  expect(read('src/adapters/db.ts')).toContain("name = 'workout-builder'");
});
