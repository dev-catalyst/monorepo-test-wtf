import { expect, test } from '@playwright/test';

test('must show Forbidden on home page', async ({ page }) => {
  await page.goto('/');

  // Expect h1 to contain a substring.
  expect(await page.locator('h1').innerText()).toContain('Forbidden');
});
