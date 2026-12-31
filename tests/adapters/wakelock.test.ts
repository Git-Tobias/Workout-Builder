import { afterEach, beforeEach, expect, it, vi } from 'vitest';

// Bildschirm bleibt an, solange das Workout läuft (docs/spezifikation/timer.md, E-033).
class Lock extends EventTarget {
  released = false;
  async release() {
    if (this.released) return;
    this.released = true;
    this.dispatchEvent(new Event('release'));
  }
}

let locks: Lock[];
let page: EventTarget & { visibilityState: DocumentVisibilityState };
const held = () => locks.filter((l) => !l.released).length;
const settle = () => vi.waitFor(() => Promise.resolve());

/** Wie der Browser: Wer den Bildschirm verlässt, verliert die Sperre. */
async function show(state: DocumentVisibilityState) {
  page.visibilityState = state;
  if (state === 'hidden') for (const l of locks) await l.release();
  page.dispatchEvent(new Event('visibilitychange'));
  await settle();
}

const load = async () => (await import('../../src/adapters/wakelock')).keepAwake;

beforeEach(() => {
  vi.resetModules();
  locks = [];
  page = Object.assign(new EventTarget(), { visibilityState: 'visible' as const });
  vi.stubGlobal('document', page);
  vi.stubGlobal('navigator', {
    wakeLock: {
      request: async () => {
        const lock = new Lock();
        locks.push(lock);
        return lock;
      },
    },
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it('hält den Bildschirm genau einmal an, auch wenn der Timer es bei jedem Schritt verlangt', async () => {
  const keepAwake = await load();
  for (let i = 0; i < 5; i++) keepAwake(true);
  await settle();
  expect(held()).toBe(1);
  keepAwake(true);
  await settle();
  expect(held()).toBe(1);
});

it('gibt ihn am Ende frei und holt ihn danach nicht zurück', async () => {
  const keepAwake = await load();
  keepAwake(true);
  await settle();
  keepAwake(false);
  await settle();
  expect(held()).toBe(0);
  await show('hidden');
  await show('visible');
  expect(held()).toBe(0);
});

it('kommt man aus einer anderen App zurück, bleibt er wieder an', async () => {
  const keepAwake = await load();
  keepAwake(true);
  await settle();
  await show('hidden');
  expect(held()).toBe(0);
  await show('visible');
  expect(held()).toBe(1);
});

it('endet das Workout, bevor der Browser geantwortet hat, bleibt nichts hängen', async () => {
  const keepAwake = await load();
  keepAwake(true);
  keepAwake(false);
  await settle();
  expect(locks).toHaveLength(1);
  expect(held()).toBe(0);
});

it('lehnt der Browser ab oder kann er es nicht, läuft das Workout weiter', async () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const keepAwake = await load();
  vi.stubGlobal('navigator', { wakeLock: { request: () => Promise.reject(new Error('Akku fast leer')) } });
  keepAwake(true);
  await vi.waitFor(() => expect(warn).toHaveBeenCalledOnce());
  vi.stubGlobal('navigator', {});
  expect(() => keepAwake(true)).not.toThrow();
});
