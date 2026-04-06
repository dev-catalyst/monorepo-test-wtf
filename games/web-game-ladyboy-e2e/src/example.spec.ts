import { expect, test } from '@playwright/test';

test('has title', async ({ page }) => {
  await page.goto('/');

  // Expect page to load successfully
  await expect(page).toHaveTitle(/Ladyboy/);
});
