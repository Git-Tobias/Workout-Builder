import { test as base, type Page } from '@playwright/test';

export { expect, type Page } from '@playwright/test';

/** Legt Zeilen direkt in die Datenbank, die schon offen war; die App liest sie nach dem Neuladen. */
export const putRows = (page: Page, table: string, rows: readonly object[]) =>
  page.evaluate(
    ([table, rows]) =>
      new Promise<void>((res, rej) => {
        const r = indexedDB.open('workout-builder');
        r.onerror = () => rej(r.error);
        r.onsuccess = () => {
          const tx = r.result.transaction(table, 'readwrite');
          for (const row of rows) tx.objectStore(table).put(row);
          tx.oncomplete = () => res();
          tx.onerror = () => rej(tx.error);
        };
      }),
    [table, rows] as const,
  );

/** Blätter und Timer sind Schritte der Browser-Geschichte (E-190). `goto` wartet, bis alle Blätter hinausgeglitten sind (E-235) und die App angekommen ist. */
export const test = base.extend({
  page: async ({ page }, use) => {
    const goto = page.goto.bind(page);
    page.goto = async (url, options) => {
      if (page.url() !== 'about:blank')
        await page.waitForFunction(() => {
          const timer = document.querySelector('.timer') ? 10 : 0;
          return !document.querySelector('.sheet') && (history.state?.layers ?? 0) === timer;
        });
      return goto(url, options);
    };
    await use(page);
  },
});
