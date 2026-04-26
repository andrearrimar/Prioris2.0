import { test, expect } from '@playwright/test';

test.use({ storageState: { cookies: [], origins: [] } });

test.describe('Auth — Login page', () => {
  test('renders correctly', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
    await expect(page.getByLabel('Email address')).toBeVisible();
    await expect(page.getByLabel('Password')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
    await page.screenshot({ path: 'test-results/screenshots/login.png', fullPage: true });
  });

  test('shows validation errors on empty submit', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByText(/invalid email/i).or(page.getByText(/required/i))).toBeVisible();
    await page.screenshot({ path: 'test-results/screenshots/login-errors.png', fullPage: true });
  });

  test('shows error on wrong credentials', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email address').fill('wrong@email.com');
    await page.getByLabel('Password').fill('wrongpassword');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByText(/invalid email or password/i)).toBeVisible({ timeout: 5000 });
    await page.screenshot({ path: 'test-results/screenshots/login-wrong-credentials.png', fullPage: true });
  });

  test('redirects unauthenticated users from /journeys to /login', async ({ page }) => {
    await page.goto('/journeys');
    await expect(page).toHaveURL(/\/login/);
    await page.screenshot({ path: 'test-results/screenshots/auth-redirect.png', fullPage: true });
  });
});

test.describe('Auth — Signup page', () => {
  test('renders correctly', async ({ page }) => {
    await page.goto('/signup');
    await expect(page.getByRole('heading', { name: /create/i })).toBeVisible();
    await page.screenshot({ path: 'test-results/screenshots/signup.png', fullPage: true });
  });
});
