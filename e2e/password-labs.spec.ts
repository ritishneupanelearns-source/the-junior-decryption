import { expect, test } from '@playwright/test';

test('kid can build a strong password in Password Monster and check responsive widths', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 800 });
  await page.goto('/');

  await page.getByRole('link', { name: /password monster/i }).click();
  await expect(page.getByRole('heading', { name: 'Password Monster' })).toBeVisible();
  await expect(page.getByRole('button', { name: /sound off/i })).toHaveAttribute(
    'aria-pressed',
    'false',
  );

  // Weak password -> monster munches
  await page.getByRole('button', { name: /cat/i }).click();
  await page.getByRole('button', { name: /feed the monster a strong password/i }).click();
  await expect(page.getByText('Add one more word!')).toBeVisible();

  // Strong password -> monster cannot bite it, star shown
  await page.getByRole('button', { name: /moon/i }).click();
  await page.getByRole('button', { name: /kite/i }).click();
  await page.getByRole('button', { name: /^7$/i }).click();
  await page.getByRole('button', { name: /^!$/i }).click();
  await page.getByRole('button', { name: /feed the monster a strong password/i }).click();
  await expect(page.getByLabel(/you earned a gold star/i)).toBeVisible();

  for (const width of [1366, 768, 390]) {
    await page.setViewportSize({ width, height: 800 });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
  }
});
