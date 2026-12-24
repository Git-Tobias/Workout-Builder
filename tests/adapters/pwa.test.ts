import { beforeEach, expect, it, vi } from 'vitest';

interface Options {
  onNeedRefresh(): void;
  onNeedReload(): void;
}
const sw = vi.hoisted(() => ({ options: undefined as unknown, update: vi.fn() }));
vi.mock('virtual:pwa-register', () => ({
  registerSW: (options: unknown) => {
    sw.options = options;
    return sw.update;
  },
}));

const reload = vi.fn();
beforeEach(() => {
  vi.resetModules();
  vi.clearAllMocks();
  vi.stubGlobal('navigator', { serviceWorker: {} });
  vi.stubGlobal('location', { reload });
});

async function start() {
  const { setAppBusy, setupPwa } = await import('../../src/adapters/pwa');
  setupPwa();
  return { setAppBusy, on: sw.options as Options };
}

it('eine neue Version wartet, bis die App frei ist, und greift dann einmal (B-003, B-159)', async () => {
  const { setAppBusy, on } = await start();
  setAppBusy(true);
  on.onNeedRefresh();
  expect(sw.update).not.toHaveBeenCalled();
  setAppBusy(false);
  setAppBusy(false);
  expect(sw.update).toHaveBeenCalledOnce();
});

it('kommt das Neuladen erst später, wartet es auf ein inzwischen offenes Formular (B-161)', async () => {
  const { setAppBusy, on } = await start();
  on.onNeedRefresh();
  expect(sw.update).toHaveBeenCalledOnce();
  setAppBusy(true);
  on.onNeedReload();
  expect(reload).not.toHaveBeenCalled();
  setAppBusy(false);
  expect(reload).toHaveBeenCalledOnce();
});
