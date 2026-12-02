import { test, expect } from '@playwright/test';
import { createUser, deleteUsers, logIn } from '../helpers.js';

// checks if the helpers can create a user, log them in, and clean them up
test('helpers create, log in, and clean up a user', async ({ page }) => {
    const user = await createUser('Check');
    try {
        await logIn(page, user);
        await expect(page.getByRole('heading', { name: 'Home' })).toBeVisible();
    } finally {
        await deleteUsers([user]);
    }
});