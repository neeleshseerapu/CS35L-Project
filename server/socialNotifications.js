import supabase from './db.js';
import { notify } from './notifications.js';

async function displayName(username) {
    const { data } = await supabase
        .from('profiles')
        .select('name')
        .eq('username', username)
        .maybeSingle();

    return data?.name ?? username;
}

// never throws, so a failed notification cannot fail the message or request
async function announce(sender, recipient, type, action) {
    try {
        await notify([recipient], { type, body: `${await displayName(sender)} ${action}` });
    } catch (err) {
        console.error('Could not create notifications:', err.message);
    }
}

export function notifyMessage(sender, recipient) {
    return announce(sender, recipient, 'message', 'sent you a message.');
}

export function notifyFriendRequest(requester, addressee) {
    return announce(requester, addressee, 'friend_request', 'sent you a friend request.');
}
