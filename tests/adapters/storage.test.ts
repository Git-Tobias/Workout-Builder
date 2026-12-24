import { afterEach, expect, it, vi } from 'vitest';
import { keepStorage } from '../../src/adapters/storage';

afterEach(() => vi.unstubAllGlobals());

const storage = (granted: boolean) => {
  const persist = vi.fn(async () => true);
  vi.stubGlobal('navigator', { storage: { persisted: async () => granted, persist } });
  return persist;
};

it('bittet um dauerhaften Speicher, bis er zugesagt ist (E-207)', async () => {
  const asks = storage(false);
  await keepStorage();
  expect(asks).toHaveBeenCalledOnce();
  const granted = storage(true);
  await keepStorage();
  expect(granted).not.toHaveBeenCalled();
});

it('ohne diese Funktion im Browser startet die App trotzdem', async () => {
  vi.stubGlobal('navigator', {});
  await expect(keepStorage()).resolves.toBeUndefined();
});
