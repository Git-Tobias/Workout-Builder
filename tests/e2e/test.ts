import { test as base } from '@playwright/test';

export { expect, type Page } from '@playwright/test';

/** Blätter, Timer und Danach sind Schritte der Browser-Geschichte (E-190). `goto` wartet, bis alle Blätter zu sind und die App angekommen ist. */
export const test = base.extend({
  page: async ({ page }, use) => {
    const goto = page.goto.bind(page);
    page.goto = async (url, options) => {
      if (page.url() !== 'about:blank')
        await page.waitForFunction(() => {
          const timer = document.querySelector('.timer, .results') ? 10 : 0;
          return !document.querySelector('[role="dialog"]') && (history.state?.layers ?? 0) === timer;
        });
      return goto(url, options);
    };
    await use(page);
  },
});
