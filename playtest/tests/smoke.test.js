import { test, expect } from '@playwright/test';

// checks if the login page heading and the username/email input is visible
test('login page loads', async ({ page }) => {
    await page.goto('/login');

    await expect(page.getByRole('heading', { name: 'Log in' })).toBeVisible();
    await expect(page.getByPlaceholder('Username or email')).toBeVisible();
});

// checks if logged-out visitors from / are sent to /login
test('logged-out visitors to / are sent to /login', async ({ page }) => {
    await page.goto('/');

    await expect(page).toHaveURL(/\/login$/);
});