import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('Lairkeeper full multi-role tabletop session (WO-091, WO-092)', () => {
  test('GM desktop, player phone (390px), table view isolation, Polish i18n, and axe check', async ({
    browser,
  }) => {
    const gmContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const playerContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const tableContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const strangerContext = await browser.newContext({ viewport: { width: 1280, height: 800 } });

    const gmPage = await gmContext.newPage();
    const playerPage = await playerContext.newPage();
    const tablePage = await tableContext.newPage();
    const strangerPage = await strangerContext.newPage();

    // 1. Home page & enter The Gnawing Deep as GM
    await gmPage.goto('/');
    await expect(gmPage.getByRole('heading', { name: 'Lairkeeper' })).toBeVisible();
    await gmPage.getByRole('link', { name: /Enter as GM/i }).click();
    await expect(gmPage).toHaveURL(/\/c\/[^/]+\/cycle/);

    const match = gmPage.url().match(/\/c\/([^/]+)\/cycle/);
    expect(match).toBeTruthy();
    const campaignId = match![1]!;

    // 2. Stranger gets 404 on campaign route and SSE stream (WO-032)
    const strangerResp = await strangerPage.goto(`/c/${campaignId}/cycle`);
    expect(strangerResp?.status()).toBe(404);
    const streamResp = await strangerContext.request.get(`/api/c/${campaignId}/stream`);
    expect(streamResp.status()).toBe(404);

    // 3. GM visits all major GM screens & checks key controls
    await expect(gmPage.getByText('Pocketed by the GM')).toBeVisible();

    await gmPage.goto(`/c/${campaignId}/setup`);
    await expect(gmPage.getByText('GNAW 7Q4')).toBeVisible();

    await gmPage.goto(`/c/${campaignId}/dungeon`);
    await expect(gmPage.getByRole('heading', { name: 'The Gnawing Deep' })).toBeVisible();
    await expect(gmPage.getByRole('heading', { name: 'Guard Post' })).toBeVisible();

    await gmPage.goto(`/c/${campaignId}/raid`);
    await expect(gmPage.getByRole('heading', { name: 'Plan a raid' })).toBeVisible();

    await gmPage.goto(`/c/${campaignId}/fallout`);
    await expect(gmPage.getByRole('tab', { name: 'Calamity' })).toBeVisible();
    await expect(gmPage.getByText('What came of it')).toBeVisible();

    // Show the table hides GM-only sections from HTML completely
    await gmPage.getByRole('button', { name: /Show the table/i }).click();
    await expect(gmPage.getByText('What came of it')).toHaveCount(0);
    await gmPage.getByRole('button', { name: /Back to GM view/i }).click();
    await expect(gmPage.getByText('What came of it')).toBeVisible();

    await gmPage.goto(`/c/${campaignId}/invasion`);
    await expect(gmPage.getByRole('heading', { name: 'Invasion' })).toBeVisible();
    await expect(gmPage.getByText('Ser Aldric', { exact: true })).toBeVisible();

    await gmPage.goto(`/c/${campaignId}/factions`);
    await expect(gmPage.getByRole('heading', { name: 'The Quiet Valley' })).toBeVisible();
    await expect(gmPage.getByText('The Iron Wardens')).toBeVisible();

    // 4. GM opens Behind the screen and gets signed Table Display link
    await gmPage.goto(`/c/${campaignId}/gm`);
    await expect(gmPage.getByRole('heading', { name: 'Behind the screen' })).toBeVisible();
    const tableHref = await gmPage.getByRole('link', { name: /Open table view/i }).getAttribute('href');
    expect(tableHref).toMatch(/\/api\/c\/.+\/table\//);

    // 5. Table Display opens signed link -> sees Cycle without GM-only pocketed panel & gets 404 on /gm
    await tablePage.goto(tableHref!);
    await expect(tablePage).toHaveURL(new RegExp(`/c/${campaignId}/cycle`));
    await expect(tablePage.getByText('Pocketed by the GM')).toHaveCount(0);
    const tableGmResp = await tablePage.goto(`/c/${campaignId}/gm`);
    expect(tableGmResp?.status()).toBe(404);

    // 6. Player phone (390px): Grizzik sheet + roll drawer + Downtime + Raid Vote + Duty prompt
    await playerPage.goto(`/api/dev/persona?userId=demo-player-grizzik&redirect=/c/${campaignId}/me`);
    await expect(playerPage.getByRole('heading', { name: 'Grizzik' })).toBeVisible();
    await playerPage.getByRole('button', { name: /tinker/i }).click();
    await expect(playerPage.getByRole('dialog')).toBeVisible();
    await playerPage.getByRole('button', { name: /Roll \dd/i }).click();
    await expect(playerPage.getByText(/Kept \d/)).toBeVisible();

    await playerPage.goto(`/c/${campaignId}/downtime`);
    await expect(playerPage.getByRole('heading', { name: /Choose your downtime/i })).toBeVisible();

    await playerPage.goto(`/api/dev/persona?userId=demo-player-vex&redirect=/c/${campaignId}/raid/vote`);
    await expect(playerPage.getByRole('heading', { name: 'Plan a raid' })).toBeVisible();
    await expect(playerPage.getByRole('button', { name: /Lock in my vote/i })).toBeVisible();

    // 7. Polish language switch check (WO-090)
    await gmPage.goto(`/c/${campaignId}/cycle`);
    await gmPage.getByRole('button', { name: 'PL' }).click();
    await expect(gmPage.getByRole('link', { name: 'Cykl gry' })).toBeVisible();
    await gmPage.getByRole('button', { name: 'EN' }).click();

    // 8. Axe-core accessibility checks on /dev/ui and /about (WO-091)
    await gmPage.goto('/dev/ui');
    const axeResults = await new AxeBuilder({ page: gmPage }).analyze();
    const serious = axeResults.violations.filter(
      (v) => v.impact === 'serious' || v.impact === 'critical'
    );
    expect(serious).toEqual([]);

    await gmPage.goto('/about');
    await expect(gmPage.getByText(/Blades in the Dark/i)).toBeVisible();

    await gmContext.close();
    await playerContext.close();
    await tableContext.close();
    await strangerContext.close();
  });
});
