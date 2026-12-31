import { expect, test } from '@playwright/test';

test('kid can use Pen, Soft Box, inline Words box, variable +/- brush size, and Start over confirm', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/paint-studio');

  await expect(page.getByRole('heading', { name: 'Brainy Paint' })).toBeVisible();
  for (const label of ['Pencil', 'Brush', 'Pen', 'Soft Box', 'Words', 'Pick', 'Star']) {
    await expect(page.getByRole('button', { name: label, exact: true })).toBeVisible();
  }

  // Variable brush size +/-
  await page.getByRole('button', { name: 'Bigger brush' }).click();
  await expect(page.getByLabel('Brush size 20')).toBeVisible();

  // Inline Words textbox on canvas
  await page.getByRole('button', { name: 'Words', exact: true }).click();
  const canvas = page.getByLabel('Drawing paper');
  const box = await canvas.boundingBox();
  await page.mouse.click(box!.x + box!.width * 0.4, box!.y + box!.height * 0.4);
  const inlineInput = page.getByLabel('Type your words on the paper');
  await expect(inlineInput).toBeVisible();
  await inlineInput.fill('Hello!');
  await page.getByRole('button', { name: 'Place words' }).click();
  await expect(inlineInput).not.toBeVisible();

  // Start over confirm
  await page.getByRole('button', { name: 'Start over' }).click();
  await expect(page.getByRole('alertdialog', { name: 'Start over?' })).toBeVisible();
  await page.getByRole('button', { name: 'Keep it' }).click();

  for (const width of [1280, 768, 390]) {
    await page.setViewportSize({ width, height: 720 });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
  }
});
