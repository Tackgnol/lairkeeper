/// <reference lib="dom" />
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.describe('Grimoire end-to-end across GM, player phone, and table view', () => {
  test('GM Plan a raid (Ambush + ⓘ Loot dice + Related + Back to now + Escape + axe)', async ({
    browser,
  }) => {
    const gmContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await gmContext.newPage();

    await page.goto('/');
    await page.getByRole('link', { name: /Enter as GM/i }).click();
    await expect(page).toHaveURL(/\/c\/[^/]+\/cycle/);

    const match = page.url().match(/\/c\/([^/]+)\/cycle/);
    expect(match).toBeTruthy();
    const campaignId = match![1]!;

    await page.goto(`/c/${campaignId}/raid`);
    await expect(page.getByRole('heading', { name: 'Plan a raid' })).toBeVisible();

    // Closed by default
    const aside = page.getByRole('complementary', { name: 'Grimoire' });
    await expect(aside).toHaveCount(0);

    // Select Ambush plan so moment matches raid-ambush
    await page.getByRole('button', { name: /^Ambush/i }).click();
    await expect(page.getByRole('button', { name: /^Ambush/i })).toHaveAttribute(
      'aria-pressed',
      'true'
    );

    // Open with "?" shortcut -> focuses entry title on Ambush with GM note visible
    const trigger = page.getByRole('button', { name: /^Grimoire$/i });
    await trigger.focus();
    await page.keyboard.press('?');
    await expect(aside).toBeVisible();
    await expect(aside.getByRole('heading', { level: 2, name: 'Ambush' })).toBeVisible();
    await expect(aside.getByText('For the GM')).toBeVisible();

    // Axe clean with desktop panel open
    const axeResults = await new AxeBuilder({ page }).analyze();
    const severe = axeResults.violations.filter(
      (v) => v.impact === 'serious' || v.impact === 'critical'
    );
    expect(severe).toEqual([]);

    // Press ⓘ next to Loot dice -> opens Loot dice entry
    await page.getByRole('button', { name: /Grimoire: Loot dice/i }).click();
    await expect(aside.getByRole('heading', { level: 2, name: 'Loot dice' })).toBeVisible();

    // Follow a Related link
    const firstRelated = aside.locator('.wo-related-links button').first();
    await expect(firstRelated).toBeVisible();
    const relatedTitle = (await firstRelated.innerText()).trim();
    await firstRelated.click();
    await expect(aside.getByRole('heading', { level: 2, name: relatedTitle })).toBeVisible();

    // Back to now returns to Ambush
    await aside.getByRole('button', { name: 'Back to now' }).click();
    await expect(aside.getByRole('heading', { level: 2, name: 'Ambush' })).toBeVisible();

    // Close with Escape
    await page.keyboard.press('Escape');
    await expect(aside).toHaveCount(0);

    await gmContext.close();
  });

  test('Player phone invasion duty (Your trap + Roll 2d + Related + Back to now + Escape + no GM text + axe)', async ({
    browser,
  }) => {
    const gmContext = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const gmPage = await gmContext.newPage();
    await gmPage.goto('/');
    await gmPage.getByRole('link', { name: /Enter as GM/i }).click();
    await expect(gmPage).toHaveURL(/\/c\/[^/]+\/cycle/);
    const campaignId = gmPage.url().match(/\/c\/([^/]+)\/cycle/)![1]!;
    await gmContext.close();

    const playerContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await playerContext.newPage();

    await page.goto(`/api/dev/persona?userId=demo-player-skarra&redirect=/c/${campaignId}/me`);
    await expect(page.getByRole('heading', { name: 'Skarra' })).toBeVisible();

    // Navigate to Skarra's pending trap duty via bottom Invasion tab
    const dutyTab = page.getByRole('link', { name: 'Invasion' });
    await expect(dutyTab).toBeVisible();
    await dutyTab.click();
    await expect(page).toHaveURL(/\/duty\//);

    // Open Grimoire phone sheet via header trigger
    const trigger = page.getByRole('button', { name: 'Grimoire', exact: true });
    await trigger.focus();
    await trigger.click();

    const dialog = page.getByRole('dialog', { name: 'Grimoire' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { level: 2, name: 'Your trap' })).toBeVisible();
    await expect(dialog.getByText('Roll 2d: the trap is tier 2.')).toBeVisible();

    // Player HTML must contain zero GM-only blocks
    await expect(dialog.getByText('For the GM')).toHaveCount(0);
    await expect(dialog.getByText('Only you see this')).toHaveCount(0);

    // Axe clean with phone sheet open
    const axeResults = await new AxeBuilder({ page }).analyze();
    const severe = axeResults.violations.filter(
      (v) => v.impact === 'serious' || v.impact === 'critical'
    );
    expect(severe).toEqual([]);

    // Follow Related link, then Back to now, then close with Escape
    const firstRelated = dialog.locator('.wo-related-links button').first();
    await expect(firstRelated).toBeVisible();
    await firstRelated.click();
    await expect(dialog.getByRole('button', { name: 'Back to now' })).toBeVisible();
    await dialog.getByRole('button', { name: 'Back to now' }).click();
    await expect(dialog.getByRole('heading', { level: 2, name: 'Your trap' })).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(trigger).toBeFocused();

    await playerContext.close();
  });

  test('Table view Grimoire opens with ?, navigates Related/Back to now, closes with Escape, and leaks zero GM text', async ({
    browser,
  }) => {
    const gmContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const gmPage = await gmContext.newPage();
    await gmPage.goto('/');
    await gmPage.getByRole('link', { name: /Enter as GM/i }).click();
    await expect(gmPage).toHaveURL(/\/c\/[^/]+\/cycle/);
    const campaignId = gmPage.url().match(/\/c\/([^/]+)\/cycle/)![1]!;
    await gmPage.goto(`/c/${campaignId}/gm`);
    const tableHref = await gmPage
      .getByRole('link', { name: /Open table view/i })
      .getAttribute('href');
    expect(tableHref).toBeTruthy();
    await gmContext.close();

    const tableContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await tableContext.newPage();
    await page.goto(tableHref!);
    await expect(page).toHaveURL(new RegExp(`/c/${campaignId}/cycle`));

    const trigger = page.getByRole('button', { name: /^Grimoire$/i });
    await trigger.focus();
    await page.keyboard.press('?');

    const aside = page.getByRole('complementary', { name: 'Grimoire' });
    await expect(aside).toBeVisible();
    await expect(aside.getByText('For the GM')).toHaveCount(0);
    await expect(aside.getByText('Only you see this')).toHaveCount(0);

    const firstRelated = aside.locator('.wo-related-links button').first();
    await expect(firstRelated).toBeVisible();
    await firstRelated.click();
    await aside.getByRole('button', { name: 'Back to now' }).click();

    await page.keyboard.press('Escape');
    await expect(aside).toHaveCount(0);
    await expect(trigger).toBeFocused();

    await tableContext.close();
  });
});
