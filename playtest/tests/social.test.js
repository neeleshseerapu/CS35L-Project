/* [GenAI Use] Prompt: "can we bunch friends and messaging together for one testing file."
   [GenAI Use] Prompt: "write the tests"
   [GenAI Use] LLM Response Start */
import { test, expect } from '@playwright/test';
import { createUser, deleteUsers, logIn, supabase } from '../helpers.js';

let users = [];

// deletes any users created during testing
test.afterEach(async () => {
    await deleteUsers(users);
    users = [];
});

// checks and returns the friendship between two users, if any
async function loadFriendship(a, b) {
    const { data } = await supabase
        .from('friendships')
        .select('requester, addressee, status')
        .in('requester', [a.username, b.username])
        .in('addressee', [a.username, b.username]);
    return data;
}

test('two players become friends, message each other, then unfriend', async ({ browser }) => {
    const alex = await createUser('Alex');
    const blake = await createUser('Blake');
    users = [alex, blake];
    const hello = `Want to play tomorrow? ${alex.username}`;
    const reply = `Sure, 6pm works! ${blake.username}`;

    const alexPage = await (await browser.newContext()).newPage();
    const blakePage = await (await browser.newContext()).newPage();
    await logIn(alexPage, alex);
    await logIn(blakePage, blake);

    // Alex sends Blake a friend request from Blake's profile
    await alexPage.goto(`/players/${blake.username}`);
    await alexPage.getByRole('button', { name: 'Add friend' }).click();
    await expect(alexPage.getByRole('button', { name: 'Friend request pending' })).toBeVisible();

    expect(await loadFriendship(alex, blake)).toEqual([
        { requester: alex.username, addressee: blake.username, status: 'pending' },
    ]);

    // Blake sees the request and accepts it
    await blakePage.getByRole('link', { name: 'Friends', exact: true }).click();
    const alexRow = blakePage.locator('li.friend-row', { hasText: alex.name });
    await alexRow.getByRole('button', { name: 'Accept' }).click();

    await expect(alexRow.getByRole('button', { name: 'Remove' })).toBeVisible();
    await expect(blakePage.getByText('No new friend requests.')).toBeVisible();
    expect((await loadFriendship(alex, blake))[0].status).toBe('accepted');

    // Alex now sees them as friends
    await alexPage.reload();
    await expect(alexPage.getByText('Friends ✓')).toBeVisible();

    // Alex messages Blake from Blake's profile
    await alexPage.getByRole('link', { name: 'Message', exact: true }).click();
    await expect(alexPage).toHaveURL(new RegExp(`/messages/${blake.username}$`));
    await alexPage.getByLabel('Message').fill(hello);
    await alexPage.getByRole('button', { name: 'Send' }).click();
    await expect(alexPage.locator('.message-mine', { hasText: hello })).toBeVisible();

    // Blake sees an unread conversation, then opens it
    await blakePage.getByRole('link', { name: 'Messages', exact: true }).click();
    const fromAlex = blakePage.getByRole('link', { name: new RegExp(alex.name) });
    await expect(fromAlex).toContainText('1 unread');
    await expect(fromAlex).toContainText(hello);

    await fromAlex.click();
    await expect(blakePage.locator('.message-theirs', { hasText: hello })).toBeVisible();

    const { data: sent } = await supabase
        .from('messages')
        .select('read_at')
        .eq('sender', alex.username)
        .eq('recipient', blake.username)
        .single();
    expect(sent.read_at).not.toBeNull();

    // Blake replies, and Alex sees it
    await blakePage.getByLabel('Message').fill(reply);
    await blakePage.getByRole('button', { name: 'Send' }).click();
    await expect(blakePage.locator('.message-mine', { hasText: reply })).toBeVisible();

    await alexPage.reload();
    await expect(alexPage.locator('.message-theirs', { hasText: reply })).toBeVisible();

    // Back on Blake's Messages page, nothing is unread anymore
    await blakePage.getByRole('link', { name: '← Back to Messages' }).click();
    await expect(blakePage.getByRole('link', { name: new RegExp(alex.name) })).not.toContainText('unread');

    // Blake removes Alex as a friend
    await blakePage.getByRole('link', { name: 'Friends', exact: true }).click();
    await blakePage.locator('li.friend-row', { hasText: alex.name }).getByRole('button', { name: 'Remove' }).click();
    await expect(blakePage.locator('li.friend-row', { hasText: alex.name })).toHaveCount(0);
    expect(await loadFriendship(alex, blake)).toEqual([]);

    await alexPage.goto(`/players/${blake.username}`);
    await expect(alexPage.getByRole('button', { name: 'Add friend' })).toBeVisible();
});

test('a player can decline a friend request', async ({ browser }) => {
    const alex = await createUser('Alex');
    const blake = await createUser('Blake');
    users = [alex, blake];

    const alexPage = await (await browser.newContext()).newPage();
    const blakePage = await (await browser.newContext()).newPage();
    await logIn(alexPage, alex);
    await logIn(blakePage, blake);

    // Alex sends a request
    await alexPage.goto(`/players/${blake.username}`);
    await alexPage.getByRole('button', { name: 'Add friend' }).click();
    await expect(alexPage.getByRole('button', { name: 'Friend request pending' })).toBeVisible();

    // Blake declines it
    await blakePage.getByRole('link', { name: 'Friends', exact: true }).click();
    await blakePage.locator('li.friend-row', { hasText: alex.name }).getByRole('button', { name: 'Decline' }).click();
    await expect(blakePage.getByText('No new friend requests.')).toBeVisible();
    await expect(blakePage.locator('li.friend-row', { hasText: alex.name })).toHaveCount(0);

    // The request is gone, and Alex can send a new one
    expect(await loadFriendship(alex, blake)).toEqual([]);
    await alexPage.reload();
    await expect(alexPage.getByRole('button', { name: 'Add friend' })).toBeVisible();
});
/* [GenAI Use] LLM Response End
   [GenAI Use] Reflection: The tests check each social feature properly and the flow looks great when run with playwright in a browser */