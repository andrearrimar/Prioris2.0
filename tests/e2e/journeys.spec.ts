import { test, expect } from '@playwright/test';

test.describe('Journeys — List page', () => {
  test('renders page header and sidebar', async ({ page }) => {
    await page.goto('/journeys');
    await expect(page.getByRole('heading', { name: 'Journeys' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'New journey' }).first()).toBeVisible();
    await page.screenshot({ path: 'test-results/screenshots/journeys-list.png', fullPage: true });
  });

  test('shows journey cards when journeys exist', async ({ page }) => {
    await page.goto('/journeys');
    await page.waitForTimeout(1000);
    const cards = page.locator('[data-slot="card"]');
    const count = await cards.count();

    if (count > 0) {
      await page.screenshot({ path: 'test-results/screenshots/journeys-list-with-data.png', fullPage: true });
    } else {
      await page.screenshot({ path: 'test-results/screenshots/journeys-empty-state.png', fullPage: true });
    }
  });

  test('new journey button navigates to creation form', async ({ page }) => {
    await page.goto('/journeys');
    await page.getByRole('link', { name: 'New journey' }).first().click();
    await expect(page).toHaveURL(/\/journeys\/new/);
    await page.screenshot({ path: 'test-results/screenshots/journeys-new.png', fullPage: true });
  });
});

test.describe('Journeys — Creation form', () => {
  test('step 1 — renders details form', async ({ page }) => {
    await page.goto('/journeys/new');
    await expect(page.getByLabel('Journey name')).toBeVisible();
    await page.screenshot({ path: 'test-results/screenshots/new-journey-step1.png', fullPage: true });
  });

  test('step 1 — validates empty name', async ({ page }) => {
    await page.goto('/journeys/new');
    await page.getByRole('button', { name: 'Continue to steps' }).click();
    await expect(page.getByText(/at least 2 characters/i)).toBeVisible();
    await page.screenshot({ path: 'test-results/screenshots/new-journey-step1-errors.png', fullPage: true });
  });

  test('step 1 — advances to step 2', async ({ page }) => {
    await page.goto('/journeys/new');
    await page.getByLabel('Journey name').fill('Test Journey');
    await page.getByRole('button', { name: 'Continue to steps' }).click();
    await expect(page.getByText(/add each screen/i)).toBeVisible();
    await page.screenshot({ path: 'test-results/screenshots/new-journey-step2.png', fullPage: true });
  });

  test('step 2 — blocks submit without screenshots', async ({ page }) => {
    await page.goto('/journeys/new');
    await page.getByLabel('Journey name').fill('Test Journey');
    await page.getByRole('button', { name: 'Continue to steps' }).click();
    await page.getByRole('button', { name: 'Create journey' }).click();
    await expect(page.getByText(/screenshot required/i)).toBeVisible();
    await page.screenshot({ path: 'test-results/screenshots/new-journey-step2-errors.png', fullPage: true });
  });
});
