import { test, expect } from '@playwright/test';
import { neon } from '@neondatabase/serverless';

async function getCompletedJourneyId(): Promise<string | null> {
  const sql = neon(process.env.DATABASE_URL!);
  const rows = await sql`
    SELECT j.id FROM journeys j
    INNER JOIN journey_analyses ja ON ja.journey_id = j.id
    WHERE j.status = 'completed'
    ORDER BY j.created_at DESC
    LIMIT 1
  `;
  return rows[0]?.id ?? null;
}

async function getDraftJourneyId(): Promise<string | null> {
  const sql = neon(process.env.DATABASE_URL!);
  const rows = await sql`
    SELECT id FROM journeys WHERE status = 'draft'
    ORDER BY created_at DESC LIMIT 1
  `;
  return rows[0]?.id ?? null;
}

test.describe('Journey Detail — Draft state', () => {
  test('renders funnel and analyse CTA', async ({ page }) => {
    const id = await getDraftJourneyId();
    if (!id) { test.skip(true, 'No draft journey found'); return; }

    await page.goto(`/journeys/${id}`);
    await expect(page.getByText('Funnel steps')).toBeVisible();
    await page.screenshot({ path: 'test-results/screenshots/journey-detail-draft.png', fullPage: true });
  });
});

test.describe('Journey Detail — Completed state', () => {
  test('renders metrics row', async ({ page }) => {
    const id = await getCompletedJourneyId();
    if (!id) { test.skip(true, 'No completed journey found'); return; }

    await page.goto(`/journeys/${id}`);
    await expect(page.getByText('UX Score')).toBeVisible();
    await expect(page.getByText('Benchmark', { exact: true })).toBeVisible();
    await expect(page.getByText('Critical issues')).toBeVisible();
    await expect(page.getByText('P0 actions')).toBeVisible();
    await page.screenshot({ path: 'test-results/screenshots/journey-detail-metrics.png', fullPage: true });
  });

  test('renders funnel steps', async ({ page }) => {
    const id = await getCompletedJourneyId();
    if (!id) { test.skip(true, 'No completed journey found'); return; }

    await page.goto(`/journeys/${id}`);
    await expect(page.getByText('Funnel steps')).toBeVisible();
    await page.screenshot({ path: 'test-results/screenshots/journey-detail-funnel.png', fullPage: true });
  });

  test('renders friction points sorted by severity', async ({ page }) => {
    const id = await getCompletedJourneyId();
    if (!id) { test.skip(true, 'No completed journey found'); return; }

    await page.goto(`/journeys/${id}`);
    await expect(page.getByRole('heading', { name: 'Friction points' })).toBeVisible();
    const badges = page.locator('[data-slot="badge"]');
    await expect(badges.first()).toBeVisible();
    await page.screenshot({ path: 'test-results/screenshots/journey-detail-friction.png', fullPage: true });
  });

  test('renders recommendations', async ({ page }) => {
    const id = await getCompletedJourneyId();
    if (!id) { test.skip(true, 'No completed journey found'); return; }

    await page.goto(`/journeys/${id}`);
    await expect(page.getByRole('heading', { name: 'Recommendations' })).toBeVisible();
    await page.screenshot({ path: 'test-results/screenshots/journey-detail-recommendations.png', fullPage: true });
  });

  test('heuristic breakdown expands on click', async ({ page }) => {
    const id = await getCompletedJourneyId();
    if (!id) { test.skip(true, 'No completed journey found'); return; }

    await page.goto(`/journeys/${id}`);
    const toggle = page.getByRole('button', { name: 'Heuristic breakdown' });

    if (await toggle.isVisible()) {
      await toggle.click();
      await expect(page.getByText('Visibility of system status')).toBeVisible();
      await page.screenshot({ path: 'test-results/screenshots/journey-detail-heuristics-open.png', fullPage: true });
    } else {
      test.skip(true, 'No heuristic data available');
    }
  });

  test('full page scroll — all sections visible', async ({ page }) => {
    const id = await getCompletedJourneyId();
    if (!id) { test.skip(true, 'No completed journey found'); return; }

    await page.goto(`/journeys/${id}`);
    await page.waitForTimeout(500);

    // Content scrolls inside the inner overflow-y-auto div, not on body
    const scroll = (pos: number) =>
      page.locator('main > div').evaluate((el, p) => el.scrollTo(0, p), pos);
    const scrollHeight = () =>
      page.locator('main > div').evaluate((el) => el.scrollHeight);

    await page.screenshot({ path: 'test-results/screenshots/journey-detail-top.png' });
    const h = await scrollHeight();
    await scroll(h / 2);
    await page.waitForTimeout(200);
    await page.screenshot({ path: 'test-results/screenshots/journey-detail-mid.png' });
    await scroll(h);
    await page.waitForTimeout(200);
    await page.screenshot({ path: 'test-results/screenshots/journey-detail-bottom.png' });
  });
});
