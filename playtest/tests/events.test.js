/* [GenAI Use] Prompt: "Generate the tests for creating, joining, and leaving an event"
   [GenAI Use] Prompt: "well it should cancel the event right?"
   [GenAI Use] LLM Response Start */
import { test, expect } from '@playwright/test';
import { createUser, deleteUsers, logIn, supabase } from '../helpers.js';

let users = [];

test.afterEach(async () => {
    await deleteUsers(users);
    users = [];
});

function tomorrowAt6pm() {
    const date = new Date();
    date.setDate(date.getDate() + 1);
    const pad = (n) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T18:00`;
}
/* [GenAI Use] LLM Response End
   [GenAI Use] Reflection:  Part of the bigger llm output, had to break off because anant code is in between */

// added by anant
function upcomingEventCard(page, description) {
    return page.locator('main > article.event-card', { hasText: description });
}

/* [GenAI Use] Prompt: "Generate the tests for creating, joining, and leaving an event"
   [GenAI Use] Prompt: "well it should cancel the event right?"
   [GenAI Use] LLM Response Start */
async function loadEvent(description) {
    const { data } = await supabase
        .from('events')
        .select('creator, sport, skill_level, player_limit, is_cancelled, event_participants(username)')
        .eq('description', description)
        .single();
    return data;
}

test('a player can create an event that another player joins, confirms, leaves, and the host cancels', async ({ browser }) => {
    const host = await createUser('Host');
    const guest = await createUser('Guest');
    users = [host, guest];
    const description = `E2E game ${host.username}`;

    // The host creates an event
    const hostPage = await (await browser.newContext()).newPage();
    await logIn(hostPage, host);
    await hostPage.getByRole('link', { name: 'Events' }).click();
    await hostPage.getByRole('button', { name: '+ Create Event' }).click();

    const form = hostPage.locator('form.event-form');
    await form.locator('select[name="sport"]').selectOption('Basketball');
    await form.locator('select[name="skillLevel"]').selectOption('Intermediate');
    await form.locator('select[name="location"]').selectOption({ index: 1 });
    await form.locator('input[name="dateTime"]').fill(tomorrowAt6pm());
    await form.locator('input[name="playerLimit"]').fill('4');
    await form.locator('input[name="description"]').fill(description);
    await form.getByRole('button', { name: 'Create Event' }).click();

    const hostCard = upcomingEventCard(hostPage, description); // changed by anant
    await expect(hostCard).toContainText('Hosted by you');
    await expect(hostCard).toContainText('1 / 4 players');

    // The guest joins it and marks themselves as going
    const guestPage = await (await browser.newContext()).newPage();
    await logIn(guestPage, guest);
    await guestPage.getByRole('link', { name: 'Events' }).click();

    const guestCard = upcomingEventCard(guestPage, description); // changed by anant
    await guestCard.getByRole('button', { name: /^Join \(/ }).click();
    await expect(guestCard).toContainText('2 / 4 players');

    await guestCard.getByRole('button', { name: 'Going', exact: true }).click();
    await expect(guestCard.getByRole('button', { name: 'Going ✓' })).toBeDisabled();

    // The event is saved with both players
    let saved = await loadEvent(description);
    expect(saved.creator).toBe(host.username);
    expect(saved.sport).toBe('Basketball');
    expect(saved.skill_level).toBe('Intermediate');
    expect(saved.player_limit).toBe(4);
    expect(saved.is_cancelled).toBe(false);
    expect(saved.event_participants.map((p) => p.username).sort())
        .toEqual([host.username, guest.username].sort());

    // The host's home page lists both players and shows the guest as going
    await hostPage.getByRole('link', { name: 'Home' }).click();
    const homeCard = hostPage.locator('article.event-card', { hasText: description });
    await expect(homeCard).toContainText(`Joined: ${host.name}, ${guest.name}`);
    await expect(homeCard.getByRole('row', { name: new RegExp(guest.name) })).toContainText('✓');

    // The guest leaves, and the spot opens up again
    await guestCard.getByRole('button', { name: 'Leave' }).click();
    await expect(guestCard).toContainText('1 / 4 players');
    await expect(guestCard.getByRole('button', { name: /^Join \(/ })).toBeVisible();

    saved = await loadEvent(description);
    expect(saved.event_participants.map((p) => p.username)).toEqual([host.username]);

    // The host cancels the event, clicking OK on the confirmation pop-up
    await hostPage.getByRole('link', { name: 'Events' }).click();
    hostPage.once('dialog', (dialog) => dialog.accept());
    await hostCard.getByRole('button', { name: 'Cancel Event' }).click();

    await expect(hostCard).toContainText('This event has been canceled.');
    await expect(hostCard.getByRole('button', { name: 'Cancel Event' })).toHaveCount(0);

    // The guest sees it as canceled and can no longer join
    await guestPage.reload();
    await expect(guestCard).toContainText('This event has been canceled.');
    await expect(guestCard.getByRole('button', { name: /^Join/ })).toHaveCount(0);

    // It's marked canceled in the database, with its history kept
    saved = await loadEvent(description);
    expect(saved.is_cancelled).toBe(true);
    expect(saved.event_participants.map((p) => p.username)).toEqual([host.username]);
});
/* [GenAI Use] LLM Response End
   [GenAI Use] Reflection: The tests check the events correctly and passes, including the cancel check which I asked to add */