/// <reference lib="dom" />
import { expect, test, type Page } from '@playwright/test';

async function waitForMapReady(page: Page) {
  const map = page.locator('.react-flow');
  await expect(map).toBeVisible();
  await expect(page.locator('.react-flow__node')).toHaveCount(10);
  await expect(page.locator('.react-flow__edge g[data-ink="rough"]')).toHaveCount(10);
  await page.evaluate(async () => {
    await document.fonts.ready;
    const imgs = Array.from(document.querySelectorAll<HTMLImageElement>('.react-flow img'));
    await Promise.all(
      imgs.map((img) =>
        img.complete
          ? Promise.resolve()
          : new Promise<void>((resolve) => {
              img.addEventListener('load', () => resolve(), { once: true });
              img.addEventListener('error', () => resolve(), { once: true });
            })
      )
    );
    await new Promise<void>((resolve) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
    );
  });
}

test.describe('Dungeon map tunnels, doorway gaps, drag settle, and corridor selection', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('renders deterministic tunnels, switches to clean ink during drag, settles identically when moved back, and selects corridors', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByRole('link', { name: /Enter as GM/i }).click();
    await expect(page).toHaveURL(/\/c\/[^/]+\/cycle/);

    const match = page.url().match(/\/c\/([^/]+)\/cycle/);
    expect(match).toBeTruthy();
    const campaignId = match![1]!;

    await page.goto(`/c/${campaignId}/dungeon`);
    await expect(page.getByRole('heading', { name: 'The Gnawing Deep' })).toBeVisible();
    await waitForMapReady(page);
    await page.mouse.move(0, 0);

    const map = page.locator('.react-flow');
    await expect(map).toHaveScreenshot('dungeon-map.png', { maxDiffPixelRatio: 0.002 });
    const initialScreenshot = await map.screenshot();

    // 2. Drag Guard Post 120 px right with 10 steps
    const guardNode = page.locator('.react-flow__node', { hasText: 'Guard Post' });
    const startBox = await guardNode.boundingBox();
    expect(startBox).toBeTruthy();

    const startX = startBox!.x + startBox!.width / 2;
    const startY = startBox!.y + startBox!.height / 2;
    const dragDx = 120;

    await page.mouse.move(startX, startY);
    await page.mouse.down();
    for (let step = 1; step <= 10; step += 1) {
      await page.mouse.move(startX + (dragDx * step) / 10, startY);
    }

    // While dragging, Guard Post's 5 attached corridors render clean paths (no Rough.js)
    await expect(page.locator('.react-flow__edge g[data-ink="clean"]')).toHaveCount(5);
    await expect(page.locator('.react-flow__edge g[data-ink="rough"]')).toHaveCount(5);

    const moveRightResponse = page.waitForResponse(
      (res) => res.url().includes(`/c/${campaignId}/dungeon`) && res.request().method() === 'POST'
    );
    await page.mouse.up();
    await moveRightResponse;

    await expect(page.locator('.react-flow__edge g[data-ink="clean"]')).toHaveCount(0);
    await expect(page.locator('.react-flow__edge g[data-ink="rough"]')).toHaveCount(10);

    await page.mouse.move(0, 0);
    await page.waitForTimeout(150);
    const movedScreenshot = await map.screenshot();
    expect(Buffer.compare(initialScreenshot, movedScreenshot)).not.toBe(0);

    // Drag Guard Post back to its exact original screen position
    const movedBox = await guardNode.boundingBox();
    expect(movedBox).toBeTruthy();
    const movedX = movedBox!.x + movedBox!.width / 2;
    const movedY = movedBox!.y + movedBox!.height / 2;
    const returnDx = startBox!.x - movedBox!.x;
    const returnDy = startBox!.y - movedBox!.y;

    await page.mouse.move(movedX, movedY);
    await page.mouse.down();
    let targetMouseX = movedX;
    let targetMouseY = movedY;
    for (let step = 1; step <= 10; step += 1) {
      targetMouseX = movedX + (returnDx * step) / 10;
      targetMouseY = movedY + (returnDy * step) / 10;
      await page.mouse.move(targetMouseX, targetMouseY);
    }

    // Compensate for React Flow's initial drag-activation step so Guard Post lands on its exact start box
    const preDropBox = await guardNode.boundingBox();
    if (preDropBox) {
      const fixDx = startBox!.x - preDropBox.x;
      const fixDy = startBox!.y - preDropBox.y;
      if (Math.abs(fixDx) > 0.25 || Math.abs(fixDy) > 0.25) {
        await page.mouse.move(targetMouseX + fixDx, targetMouseY + fixDy);
      }
    }

    const moveBackResponse = page.waitForResponse(
      (res) => res.url().includes(`/c/${campaignId}/dungeon`) && res.request().method() === 'POST'
    );
    await page.mouse.up();
    await moveBackResponse;

    await expect(page.locator('.react-flow__edge g[data-ink="clean"]')).toHaveCount(0);
    await expect(page.locator('.react-flow__edge g[data-ink="rough"]')).toHaveCount(10);

    const finalBox = await guardNode.boundingBox();
    expect(finalBox).toBeTruthy();
    expect(Math.abs(finalBox!.x - startBox!.x)).toBeLessThan(1.5);
    expect(Math.abs(finalBox!.y - startBox!.y)).toBeLessThan(1.5);

    await page.mouse.move(0, 0);
    await page.waitForTimeout(150);
    await expect(map).toHaveScreenshot('dungeon-map.png', { maxDiffPixelRatio: 0.002 });

    // 3. Click a curved corridor: selection works and shows delete button
    const corridorPoint = await page.evaluate(() => {
      const paths = Array.from(
        document.querySelectorAll<SVGPathElement>('.react-flow__edge path.react-flow__edge-interaction')
      );
      for (const path of paths) {
        const d = path.getAttribute('d') ?? '';
        if (!d.includes('C')) {
          continue;
        }
        const total = path.getTotalLength();
        if (total < 30) {
          continue;
        }
        const mid = path.getPointAtLength(total / 2);
        const ctm = path.getScreenCTM();
        if (!ctm) {
          continue;
        }
        return {
          x: mid.x * ctm.a + mid.y * ctm.c + ctm.e,
          y: mid.x * ctm.b + mid.y * ctm.d + ctm.f,
        };
      }
      return null;
    });
    expect(corridorPoint).toBeTruthy();

    await page.mouse.click(corridorPoint!.x, corridorPoint!.y);
    await expect(page.locator('.react-flow__edge.selected')).toHaveCount(1);
    await expect(page.getByRole('button', { name: 'Remove corridor' })).toBeVisible();

    // Deselect by clicking empty pane corner
    const mapBox = await map.boundingBox();
    await page.mouse.click(mapBox!.x + 10, mapBox!.y + 10);
    await expect(page.locator('.react-flow__edge.selected')).toHaveCount(0);
  });
});
