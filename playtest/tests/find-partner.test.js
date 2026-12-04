/* [GenAI Use] Prompt: "Test matching for finding partners by sport and skill level, and opening their profile"
   [GenAI Use] Prompt: "shouldn't there be a way to test that the other user is findable using the filters? can you add it?"
   [GenAI Use] LLM Response Start */
import { test, expect } from '@playwright/test';
import { createUser, deleteUsers, logIn } from '../helpers.js';

let users = [];

// deletes any users created during testing
test.afterEach(async () => {
    await deleteUsers(users);
    users = [];
});

test('a player can find partners by sport and skill and open their profile', async ({ page }) => {
    const searcher = await createUser('Searcher', 'Basketball', 'Intermediate');
    const match = await createUser('Match', 'Basketball', 'Intermediate');
    const advanced = await createUser('Advanced', 'Basketball', 'Advanced');
    const soccer = await createUser('Soccer', 'Soccer', 'Beginner');
    users = [searcher, match, advanced, soccer];

    const result = (user) => page.getByRole('link', { name: new RegExp(user.name) });
    const sport = (name) => page.getByRole('group', { name: 'Sport' }).getByRole('button', { name });
    const skill = (name) => page.getByRole('group', { name: 'Skill level' }).getByRole('button', { name });

    await logIn(page, searcher);
    await page.getByRole('link', { name: 'Find Players' }).click();

    // Switch from Swipe to List so every result is on screen
    await page.getByRole('group', { name: 'View' }).getByRole('button', { name: 'List' }).click();

    // Suggestions: same sport AND same skill as the searcher
    await expect(page.getByRole('heading', { name: 'Suggested matches' })).toBeVisible();
    await expect(result(match)).toBeVisible();
    await expect(result(advanced)).toHaveCount(0);
    await expect(result(soccer)).toHaveCount(0);

    // Basketball + Intermediate: only the matching player
    await sport('Basketball').click();
    await skill('Intermediate').click();
    await expect(page.getByRole('heading', { name: 'Results' })).toBeVisible();
    await expect(result(match)).toBeVisible();
    await expect(result(advanced)).toHaveCount(0);
    await expect(result(soccer)).toHaveCount(0);

    // Basketball + Advanced: the skill filter alone changes who shows up
    await skill('Advanced').click();
    await expect(result(advanced)).toBeVisible();
    await expect(result(match)).toHaveCount(0);

    // Soccer + Beginner: a different sport finds the soccer player
    await sport('Soccer').click();
    await skill('Beginner').click();
    await expect(result(soccer)).toBeVisible();
    await expect(result(match)).toHaveCount(0);
    await expect(result(advanced)).toHaveCount(0);

    // Back to Basketball + Intermediate, then open the match's profile
    await sport('Basketball').click();
    await skill('Intermediate').click();
    await result(match).click();

    await expect(page).toHaveURL(new RegExp(`/players/${match.username}$`));
    await expect(page.getByRole('heading', { name: match.name })).toBeVisible();
    await expect(page.locator('.card-title', { hasText: 'Basketball' })).toBeVisible();
});
/* [GenAI Use] LLM Response End
   [GenAI Use] Reflection: Correctly checked if non-suggested user can be found through filters! */
