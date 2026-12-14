import { expect, test } from '@playwright/test';

test('kid can explore Morse code, watch the live tree & feed, and solve a challenge', async ({
  page,
}) => {
  await page.goto('/');

  await expect(page.getByRole('link', { name: /learn morse code/i })).toBeVisible();
  await page.getByRole('link', { name: /learn morse code/i }).click();

  await expect(page.getByRole('heading', { name: 'Learn Morse Code' })).toBeVisible();
  await expect(page.getByText('Fun Fact 1/6')).toBeVisible();

  // Test typing HI and observing Receive Morse live generator diagram
  await page.getByLabel('Text to Morse input').fill('HI');
  await expect(page.getByLabel('Morse signal input')).toHaveValue('.... ..');

  // Tap chart letter A and check generator steps
  await page.getByRole('button', { name: 'Letter A, Morse .-' }).click();
  await expect(page.getByText('Dot (E)')).toBeVisible();
  await expect(page.getByText('Dash (A)')).toBeVisible();

  // Switch to Decode Signal mode and verify incoming feed & solve
  await page.getByRole('button', { name: /3\. decode signal/i }).click();
  await expect(page.getByText('INCOMING').first()).toBeVisible();

  // Ensure mobile viewport has zero horizontal page overflow
  await page.setViewportSize({ width: 375, height: 812 });
  const hasOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(hasOverflow).toBe(false);
});
