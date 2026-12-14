import { expect, test } from '@playwright/test';

test('kid can navigate from starting page and explore + solve binary puzzles', async ({
  page,
}) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { name: 'The Junior Decrypter' })).toBeVisible();
  await page.getByRole('link', { name: /learn binary/i }).click();

  await expect(page.getByRole('heading', { name: 'Learn Binary' })).toBeVisible();
  await page.getByRole('button', { name: /got it/i }).click();

  // Flip 1s switch and 8s switch -> 9
  await page.getByRole('switch', { name: /value 1,/i }).click();
  await page.getByRole('switch', { name: /value 8,/i }).click();
  await expect(page.getByText('8 + 1 = 9')).toBeVisible();
  await expect(page.getByText('00001001')).toBeVisible();

  // Type decimal 42 -> 00101010
  const decimalInput = page.getByLabel('Decimal number input');
  await decimalInput.fill('42');
  await expect(page.getByText('00101010')).toBeVisible();
  await expect(page.getByText('32 + 8 + 2 = 42')).toBeVisible();

  // Switch to Make Binary Number mode and solve the target
  await page.getByRole('button', { name: /2\. make binary number/i }).click();
  const targetText = await page.locator('[class*="targetNumber"]').textContent();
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
});
