import { expect, test } from '@playwright/test';

test('kid can send SOS without opening help, solve modes, and use 360/768/1366 widths', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto('/');

  await page.getByRole('link', { name: /learn morse code/i }).click();
  await expect(page.getByRole('heading', { name: 'Learn Morse Code' })).toBeVisible();
  await expect(page.getByText('Your message')).toBeVisible();

  // New user taps Clear then builds SOS via Dot/Dash/Space and plays without opening Help
  await page.getByRole('button', { name: /^clear$/i }).click();
  for (const s of ['dot', 'dot', 'dot']) {
    await page.getByRole('button', { name: new RegExp(s, 'i') }).click();
  }
  await page.getByRole('button', { name: /^space$/i }).click();
  for (const s of ['dash', 'dash', 'dash']) {
    await page.getByRole('button', { name: new RegExp(s, 'i') }).click();
  }
  await page.getByRole('button', { name: /^space$/i }).click();
  for (const s of ['dot', 'dot', 'dot']) {
    await page.getByRole('button', { name: new RegExp(s, 'i') }).click();
  }

  await page.getByRole('button', { name: /play/i }).click();

  // Help (?) opens guide & fun facts cleanly
  await page.getByRole('button', { name: /help and fun facts/i }).click();
  await expect(page.getByText('Fun Fact 1/6')).toBeVisible();
  await page.getByRole('button', { name: /close help/i }).click();

  // Check More expands History and Numbers
  await page.getByRole('button', { name: /more/i }).click();
  await expect(page.getByLabel('History')).toBeVisible();

  // Check Make & Decode modes work
  await page.getByRole('button', { name: /2\. make/i }).click();
  await expect(page.getByText(/make morse for:/i)).toBeVisible();

  await page.getByRole('button', { name: /3\. decode/i }).click();
  await expect(page.getByLabel('Decoded Morse guess')).toBeVisible();

  // Responsive overflow check at 1366px, 768px, 360px
  for (const width of [1366, 768, 360]) {
    await page.setViewportSize({ width, height: 800 });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
  }
});
