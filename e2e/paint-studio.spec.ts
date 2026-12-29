import { expect, test } from '@playwright/test';

test('Acceptance Test: draws road, two cars & traffic light, animates in sequence, plays fullscreen, saves & exports video across 360/768/1366', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto('/');

  // 1. Open Simple Paint Panel directly from Home without opening Help
  await page.getByRole('link', { name: /simple paint panel/i }).click();
  await expect(page.getByRole('heading', { name: /simple paint panel/i })).toBeVisible();

  const canvas = page.getByLabel('Drawing and animation canvas');
  await expect(canvas).toBeVisible();
  const box = await canvas.boundingBox();
  expect(box).not.toBeNull();
  const cx = box!.x + box!.width / 2;
  const cy = box!.y + box!.height / 2;

  // 1b. Slim collapsed left rail auto-expands on >3s hover and tucks back on leave
  const toolsPanel = page.getByRole('complementary', { name: /tools panel/i });
  await expect(toolsPanel).toHaveAttribute('data-expanded', 'false');
  await page.mouse.move(28, 320);
  await expect(toolsPanel).toHaveAttribute('data-expanded', 'true', { timeout: 5000 });
  await page.mouse.move(cx, cy);
  await expect(toolsPanel).toHaveAttribute('data-expanded', 'false');

  // 2. Draw a road
  await page.getByRole('button', { name: /^rectangle$/i }).click();
  await page.mouse.move(cx - 200, cy + 40);
  await page.mouse.down();
  await page.mouse.move(cx + 200, cy + 110);
  await page.mouse.up();
  await expect(page.getByText('1 object')).toBeVisible();

  // 3. Stamp Car 1 -> send along road
  await page.getByRole('button', { name: /^stickers$/i }).click();
  await page.getByRole('button', { name: /sticker red car/i }).click();
  await page.mouse.click(cx - 140, cy + 65);
  await expect(page.getByText('2 objects')).toBeVisible();
  await page.getByRole('button', { name: /\+ move path/i }).click();
  await expect(page.getByLabel('Motion path editor overlay')).toContainText('START');
  await expect(page.getByLabel('Motion path editor overlay')).toContainText('END');

  // 4. Stamp Car 2 -> start after Car 1
  await page.getByRole('button', { name: /sticker blue car/i }).click();
  await page.mouse.click(cx - 140, cy + 90);
  await expect(page.getByText('3 objects')).toBeVisible();
  await page.getByRole('button', { name: /\+ move path/i }).click();
  await expect(page.getByLabel('Step 2 start option')).toHaveValue('afterPrevious');

  // 5. Stamp Traffic Light -> Fade In On click (short duration for fast E2E)
  await page.getByRole('button', { name: /sticker traffic light/i }).click();
  await page.mouse.click(cx + 140, cy + 5);
  await expect(page.getByText('4 objects')).toBeVisible();
  await page.getByRole('button', { name: /\+ fade in/i }).click();
  await page.getByLabel('Step 3 start option').selectOption('onClick');

  // Speed up all 3 step durations to 0.2s so Fullscreen + Export run briskly in E2E
  for (const stepNum of [1, 2, 3]) {
    await page.getByLabel(`Step ${stepNum} duration seconds`).fill('0.2');
  }

  // 6. Play Fullscreen and click to advance the "On click" step
  await page.getByRole('button', { name: /full screen/i }).click();
  const fsDialog = page.getByRole('dialog', { name: /fullscreen animation player/i });
  await expect(fsDialog).toBeVisible();
  await expect(fsDialog).toContainText('Step Cue 1 of 2');

  // Cue 1 finishes quickly -> Next Cue appears -> click to advance to Cue 2 (Traffic Light)
  await expect(page.getByRole('button', { name: /next cue/i })).toBeVisible({
    timeout: 5000,
  });
  await page.getByRole('button', { name: /next cue/i }).click();
  await expect(fsDialog).toContainText('Step Cue 2 of 2');
  await expect(fsDialog).toContainText('Presentation finished!', { timeout: 5000 });
  await page.getByRole('button', { name: /exit fullscreen/i }).click();

  // 7. Save reusable .paintanim.json project file
  await page.getByRole('button', { name: /^save$/i }).click();
  const saveDownloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: /download project file/i }).click();
  const projectDownload = await saveDownloadPromise;
  expect(projectDownload.suggestedFilename()).toContain('.paintanim.json');
  await page.getByRole('button', { name: /close save modal/i }).click();

  // 8. Export and download video (.webm)
  await page.getByRole('button', { name: /^export$/i }).click();
  await page.getByLabel(/pause before/i).selectOption('500');
  const videoDownloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: /export & download/i }).click();
  const videoDownload = await videoDownloadPromise;
  expect(videoDownload.suggestedFilename()).toMatch(/\.(webm|mp4)$/);
  await page.getByRole('button', { name: /close export modal/i }).click();

  // 9. Verify draggable Control Bar edge-snap & Reset Bar
  const toolbar = page.getByRole('toolbar', { name: /master studio control bar/i });
  await expect(toolbar).toHaveAttribute('data-orientation', 'horizontal');
  const grip = page.getByRole('button', { name: /drag control bar/i });
  const gripBox = await grip.boundingBox();
  expect(gripBox).not.toBeNull();
  await page.mouse.move(
    gripBox!.x + gripBox!.width / 2,
    gripBox!.y + gripBox!.height / 2,
  );
  await page.mouse.down();
  await page.mouse.move(26, 260);
  await page.mouse.up();
  await expect(toolbar).toHaveAttribute('data-orientation', 'vertical');
  await page.getByRole('button', { name: /reset bar/i }).click();
  await expect(toolbar).toHaveAttribute('data-orientation', 'horizontal');

  // Confirm no empty hint popup, expand left sidebar, assign Secondary tool, then restore Select
  await expect(page.getByText(/draw anything here/i)).toHaveCount(0);
  await expect(page.getByLabel('Bar outline color')).toBeVisible();
  await expect(page.getByLabel('Bar fill color')).toBeVisible();
  await page.getByRole('button', { name: /secondary tool \(right click\)/i }).click();
  await page.getByRole('button', { name: /delete eraser/i }).click();
  await expect(page.getByText(/R: DelErase/i)).toBeVisible();
  await page.getByRole('tab', { name: /controls/i }).click();
  await page.getByRole('button', { name: /select & transform/i }).click();
  await expect(page.getByText(/R: Select/i)).toBeVisible();
  await page.getByRole('button', { name: /primary tool \(left click\)/i }).click();

  // Control bar Collapse / Expand + Top Bar Undo/Redo/Save/Export + active tool preview
  await expect(page.getByLabel(/active tool preview/i)).toBeVisible();
  await page.getByRole('button', { name: /collapse control bar/i }).click();
  await expect(toolbar).toHaveAttribute('data-collapsed', 'true');
  await page.getByRole('button', { name: /expand control bar/i }).click();
  await expect(page.getByRole('button', { name: /^undo$/i })).toBeVisible();
  await expect(page.getByRole('button', { name: /^redo$/i })).toBeVisible();

  // Search and stamp from 2,000+ Lucide Icon Gallery
  await page.getByRole('button', { name: /icon gallery/i }).click();
  const galleryDialog = page.getByRole('dialog', { name: /vector icon gallery/i });
  await expect(galleryDialog).toBeVisible();
  await page.getByLabel('Search icon gallery').fill('Rocket');
  await page
    .getByRole('button', { name: /stamp icon rocket/i })
    .first()
    .click();
  await expect(page.getByText('5 objects')).toBeVisible();

  // Right-click canvas context menu -> Reflect Horizontal
  await page.mouse.click(cx + 140, cy + 5, { button: 'right' });
  await expect(page.getByRole('menu', { name: /canvas object actions/i })).toBeVisible();
  await page.getByRole('menuitem', { name: /reflect horizontal/i }).click();

  // Check Layers tab Group/Combine UI and Timeline + Onion button in Animate tab
  await page.getByRole('tab', { name: /layers/i }).click();
  await expect(page.getByRole('button', { name: /combine/i })).toBeVisible();
  await page.getByRole('tab', { name: /animate/i }).click();
  await page.getByRole('button', { name: /\+ reflect/i }).click();
  await page.getByRole('button', { name: /timeline/i }).click();
  await expect(
    page.getByRole('region', { name: /animation timeline drawer/i }),
  ).toBeVisible();
  await page.getByRole('button', { name: /^onion$/i }).click();
  await expect(page.getByLabel('Onion skin frames')).toBeVisible();
  await page.getByRole('button', { name: /close timeline/i }).click();

  // 10. Verify zero horizontal overflow across 1366, 768, 360
  for (const width of [1366, 768, 360]) {
    await page.setViewportSize({ width, height: 800 });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
  }
});
