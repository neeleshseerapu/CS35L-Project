/* [GenAI Use] Prompt: "can you test the helpers"
   [GenAI Use] LLM Response Start */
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
/* [GenAI Use] LLM Response End
   [GenAI Use] Reflection: Really is just testing if the helpers work, rather than if our app works. */
