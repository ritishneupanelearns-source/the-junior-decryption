import { expect, test } from '@playwright/test';

test('kid can open Password Labs, build a strong passphrase, solve Make/Decode, and view 360/768/1366 widths', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto('/');

  await page.getByRole('link', { name: /password labs/i }).click();
  await expect(page.getByRole('heading', { name: 'Password Labs' })).toBeVisible();
  await expect(page.getByText('Hacker Crack Clock')).toBeVisible();

  // Build a strong passphrase without opening Help
  await page.getByRole('button', { name: /safe passphrase/i }).click();
  await expect(page.getByText(/unbreakable/i)).toBeVisible();

  // Toggle Hide/Show password characters
  const input = page.getByLabel('Pretend password input');
  await page.getByRole('button', { name: /^hide$/i }).click();
  await expect(input).toHaveAttribute('type', 'password');
  await page.getByRole('button', { name: /^show$/i }).click();
  await expect(input).toHaveAttribute('type', 'text');

  // Help (?) opens guide & fun facts cleanly
  await page.getByRole('button', { name: /help and fun facts/i }).click();
  await expect(page.getByText('Fun Fact 1/6')).toBeVisible();
  await page.getByRole('button', { name: /close help/i }).click();

  // More expands presets, math bits, and history
  await page.getByRole('button', { name: /more/i }).click();
  await expect(page.getByLabel('Password math breakdown')).toBeVisible();

  // Mode 2: Make
  await page.getByRole('button', { name: /2\. make/i }).click();
  await page.getByRole('button', { name: /safe passphrase/i }).click();
  await page.getByRole('button', { name: /^check$/i }).click();
  await expect(page.getByText(/cleanly beats this hacker challenge/i)).toBeVisible();

  // Mode 3: Decode
  await page.getByRole('button', { name: /3\. decode/i }).click();
  await page.getByRole('button', { name: /common word or letter swap/i }).click();
  await expect(page.getByText(/spot on!/i)).toBeVisible();

  // Responsive overflow check at 1366px, 768px, 360px
  for (const width of [1366, 768, 360]) {
    await page.setViewportSize({ width, height: 800 });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
  }
});
