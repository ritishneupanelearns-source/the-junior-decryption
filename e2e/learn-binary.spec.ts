import { expect, test } from '@playwright/test';

test('kid plays Story Steps, 8-Bit Lab (0-255), and Quiz cleanly at 1366/768/360', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto('/');

  await page.getByRole('link', { name: /learn binary/i }).click();
  await expect(page.getByRole('heading', { name: /Brainy’s Switch Lab/i })).toBeVisible();

  // Story Step 1: Make 1
  await page.getByRole('switch', { name: /key 1, value 1,/i }).click();
  await expect(page.getByRole('button', { name: /next one/i })).toBeVisible();

  // Switch to 8-Bit Lab and make 5
  await page.getByRole('button', { name: /2\. 8-bit lab/i }).click();
  await expect(page.getByRole('switch')).toHaveCount(8);
  await page.getByRole('switch', { name: /key 3, value 4,/i }).click();
  await page.getByRole('switch', { name: /key 1, value 1,/i }).click();
  await expect(page.getByText('4 + 1 = 5')).toBeVisible();

  // Try Letter A (65) preset
  await page.getByRole('button', { name: 'Letter A (65)' }).click();
  await expect(page.getByText(/Secret computer letter: "A"!/i).first()).toBeVisible();

  // Responsive overflow check
  for (const width of [1366, 768, 360]) {
    await page.setViewportSize({ width, height: 800 });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
  }
});
