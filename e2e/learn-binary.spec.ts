import { expect, test } from '@playwright/test';

test('kid can make 5 without opening help, use Make/Decode modes, and view at 360/768/1366', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto('/');

  await expect(page.getByRole('heading', { name: 'The Junior Decrypter' })).toBeVisible();
  await page.getByRole('link', { name: /learn binary/i }).click();
  await expect(page.getByRole('heading', { name: 'Learn Binary' })).toBeVisible();

  // New user makes 5 right away using switches 4 (Key 3) + 1 (Key 1) without opening Help
  await page.getByRole('switch', { name: /key 3, value 4,/i }).click();
  await page.getByRole('switch', { name: /key 1, value 1,/i }).click();
  await expect(page.getByText('4 + 1 = 5')).toBeVisible();
  await expect(page.getByText('00000101')).toBeVisible();

  // Switch to Make mode and solve the target
  await page.getByRole('button', { name: /2\. make/i }).click();
  const targetText = await page.locator('[class*="targetBig"]').textContent();
  const target = Number(targetText?.trim() ?? '0');
  expect(target).toBeGreaterThan(0);

  const binary = target.toString(2).padStart(8, '0');
  const switches = page.getByRole('switch');
  for (let i = 0; i < 8; i += 1) {
    if (binary[i] === '1') {
      await switches.nth(i).click();
    }
  }
  await expect(page.getByRole('button', { name: /next puzzle/i })).toBeVisible();

  // Check Decode mode loads cleanly
  await page.getByRole('button', { name: /3\. decode/i }).click();
  await expect(page.getByLabel('Decoded answer')).toBeVisible();

  // Check responsive widths 1366px, 768px, 360px have zero page horizontal overflow
  for (const width of [1366, 768, 360]) {
    await page.setViewportSize({ width, height: 800 });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
  }
});
