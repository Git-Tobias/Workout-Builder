import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vitest/config';

// GitHub Pages liefert die App unter /Workout-Builder/ aus (E-029).
export default defineConfig({
  base: '/Workout-Builder/',
  plugins: [svelte()],
  build: { target: 'es2022', sourcemap: true },
  test: { include: ['tests/core/**/*.test.ts'], environment: 'node' },
});
