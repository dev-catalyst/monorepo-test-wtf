import { expect, test } from '@playwright/test';

test('must show Forbidden on home page', async ({ page }) => {
  await page.goto('/');

  // Expect h1 to contain a substring.
  expect(await page.locator('h1').innerText()).toContain('Forbidden');
});

test('must load the Live Leagues widget (iframe present)', async ({ page }) => {
  await page.goto(
    '/?merchantId=testMerchant&userId=user1234&sessionId=session5678&gameId=0',
  );

  // Assert at least one iframe exists and is visible
  const iframe = page.locator('iframe');
  await expect(iframe.first()).toBeVisible();

  // Ensure the iframe actually attached and has a content frame
  const frame = await iframe.first().contentFrame();
  expect(frame).not.toBeNull();
});

test('must load the WTC mini game (iframe present)', async ({ page }) => {
  await page.goto(
    '/?merchantId=testMerchant&userId=user1234&sessionId=session5678&gameId=10',
  );

  // Assert at least one iframe exists and is visible
  const iframe = page.locator('iframe');
  await expect(iframe.first()).toBeVisible();

  // Ensure the iframe actually attached and has a content frame
  const frame = await iframe.first().contentFrame();
  expect(frame).not.toBeNull();
});

test('must load the STG mini game (iframe present)', async ({ page }) => {
  await page.goto(
    '/?merchantId=testMerchant&userId=user1234&sessionId=session5678&gameId=11',
  );

  // Assert at least one iframe exists and is visible
  const iframe = page.locator('iframe');
  await expect(iframe.first()).toBeVisible();

  // Ensure the iframe actually attached and has a content frame
  const frame = await iframe.first().contentFrame();
  expect(frame).not.toBeNull();
});
