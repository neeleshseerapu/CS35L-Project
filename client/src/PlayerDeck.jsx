// [Anant GenAI Use] Prompt: "in this file, go through the functions i've created and double check
//   their implementations through a test suite you create, making sure to properly test each edge
//   case (boundaries, extreme values, invalid values, etc.). imagine yourself as a full stress
//   tester and ensure that these functions uphold their use case. once you finish this, report back
//   to me with which functions fail which tests, and why you believe they fail. furthermore, i want
//   you to suggest any potential refactors to these functions that help increase implementation ease
//   and brevity, but make sure to not touch functionality. each function should operate the same
//   logically as it did before, with the only changes being semantic in order to increase
//   readability. if a change is simply cosmetic or for the sake of a change, don't make it. you
//   should only make refactors that impact the code in a meaningful way according to strong
//   refactoring principles. give a report on the refactors you made and why, so i can properly
//   review it and ensure they all make sense."
// [Anant GenAI Use] LLM Response Start
import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from './api.js';
import { describeSlots } from './availability.js';

// Swipe settings: how far to drag (px), how long the exit animation takes (ms),
// and the max tilt (degrees).
const SWIPE_DISTANCE = 110;
const EXIT_MS = 220;
const MAX_TILT = 14;
const TILT_PER_PIXEL = 0.05;
const VERTICAL_DRAG = 0.3;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const clamp = (value, limit) => Math.max(-limit, Math.min(limit, value));

const firstName = (player) => player.name.split(' ')[0];

const profilePath = (player) => `/players/${encodeURIComponent(player.username)}`;

function PlayerCard({ player, askedYou }) {
    const details = [player.year, player.major].filter(Boolean).join(', ');

    return (
        <>
            <header className="deck-card-header">
                {askedYou && <span className="deck-card-flag">Sent you a friend request</span>}
                <span className="deck-card-name">{player.name}</span>
                {details && <span className="deck-card-details">{details}</span>}
            </header>

            <div className="deck-card-body">
                <ul className="deck-card-sports">
                    {player.matches.map((match) => (
                        <li key={match.sport}>
                            <span className="deck-card-sport">{match.sport}</span>
                            <span className="tag">{match.skill}</span>
                            {match.positions && <span className="deck-card-positions">{match.positions}</span>}
                        </li>
                    ))}
                </ul>

                {player.bio && <p className="deck-card-bio">{player.bio}</p>}

                {player.sharedSlots && (
                    <p className="deck-card-slots">Free together: {describeSlots(player.sharedSlots)}</p>
                )}

                <Link className="back-link deck-card-profile" to={profilePath(player)}>
                    View profile
                </Link>
            </div>
        </>
    );
}

// Shown after you swipe right on someone.
function Outcome({ outcome, onContinue }) {
    const { player, kind, message } = outcome;

    return (
        <section className="deck-card deck-outcome" role="status">
            {kind === 'sent' && (
                <>
                    <h2>Friend request sent</h2>
                    <p>{player.name} will see it under Friend requests.</p>
                </>
            )}
            {kind === 'friends' && (
                <>
                    <h2>You and {firstName(player)} are friends now</h2>
                    <p>{player.name} had already sent you a request, so you are connected.</p>
                </>
            )}
            {kind === 'failed' && (
                <>
                    <h2>That did not go through</h2>
                    <p className="error">{message}</p>
                </>
            )}

            <div className="deck-outcome-actions">
                {kind === 'friends' && (
                    <Link className="btn" to={`/messages/${encodeURIComponent(player.username)}`}>
                        Message {firstName(player)}
                    </Link>
                )}
                <button type="button" className="btn btn-secondary" onClick={onContinue}>
                    Keep swiping
                </button>
            </div>
        </section>
    );
}

// The swipe deck. Swipe right to add a friend, or left to pass.
export default function PlayerDeck({ players, incoming }) {
    const [index, setIndex] = useState(0);
    const [drag, setDrag] = useState(null);
    const [leaving, setLeaving] = useState(null);
    const [outcome, setOutcome] = useState(null);
    const [passError, setPassError] = useState('');
    const dragStart = useRef(null);

    const player = players[index];
    const next = players[index + 1];
    const busy = leaving !== null;

    // saved on the server, so a passed player never comes back to the deck
    async function pass() {
        if (busy) return;
        setLeaving('pass');

        const saved = api(`/api/players/${encodeURIComponent(player.username)}/pass`, { method: 'POST' })
            .then(() => '')
            .catch((err) => err.message);

        const [problem] = await Promise.all([saved, wait(EXIT_MS)]);

        setPassError(problem);
        setIndex((current) => current + 1);
        setDrag(null);
        setLeaving(null);
    }

    // Sends or accepts a friend request while the card slides away.
    async function connect() {
        if (busy) return;
        setLeaving('connect');

        const askedYou = incoming.has(player.username);
        const path = `/api/friends/requests/${encodeURIComponent(player.username)}`;
        const request = api(askedYou ? `${path}/accept` : path, { method: 'POST' })
            .then(() => ({ player, kind: askedYou ? 'friends' : 'sent' }))
            .catch((err) => ({ player, kind: 'failed', message: err.message }));

        const [result] = await Promise.all([request, wait(EXIT_MS)]);

        setOutcome(result);
        setIndex((current) => current + 1);
        setDrag(null);
        setLeaving(null);
    }

    function handlePointerDown(e) {
        if (busy || e.target.closest('a, button')) return;
        dragStart.current = { x: e.clientX, y: e.clientY };
        e.currentTarget.setPointerCapture(e.pointerId);
        setDrag({ x: 0, y: 0 });
    }

    function handlePointerMove(e) {
        if (!dragStart.current) return;
        setDrag({ x: e.clientX - dragStart.current.x, y: e.clientY - dragStart.current.y });
    }

    // If you dragged far enough it counts as a swipe; otherwise the card snaps back.
    function handlePointerEnd() {
        if (!dragStart.current) return;
        dragStart.current = null;

        const distance = drag ? drag.x : 0;

        if (distance > SWIPE_DISTANCE) connect();
        else if (distance < -SWIPE_DISTANCE) pass();
        else setDrag(null);
    }

    function handleKeyDown(e) {
        if (e.target.closest('a, button')) return;
        if (e.key === 'ArrowLeft') pass();
        if (e.key === 'ArrowRight') connect();
    }

    if (outcome) {
        return (
            <div className="deck">
                <Outcome outcome={outcome} onContinue={() => setOutcome(null)} />
            </div>
        );
    }

    if (!player) {
        return (
            <div className="deck">
                <section className="deck-card deck-outcome">
                    <h2>That is everyone for now</h2>
                    <p>
                        Try another sport or skill level. Players you passed stay out of the deck, but you can
                        still find them in the list view.
                    </p>
                    {passError && <p className="error">{passError}</p>}
                </section>
            </div>
        );
    }

    const offset = drag ? drag.x : 0;
    const pull = Math.min(Math.abs(offset) / SWIPE_DISTANCE, 1);
    const askedYou = incoming.has(player.username);

    // The card follows your drag and tilts as it moves.
    let cardStyle;
    if (drag && !leaving) {
        const tilt = clamp(offset * TILT_PER_PIXEL, MAX_TILT);
        cardStyle = {
            transform: `translate(${offset}px, ${drag.y * VERTICAL_DRAG}px) rotate(${tilt}deg)`,
            transition: 'none',
        };
    }

    return (
        <div className="deck">
            <p className="deck-count">
                Player {index + 1} of {players.length}
            </p>

            <div className="deck-stack">
                {next && (
                    <article className="deck-card deck-card-next" inert aria-hidden="true">
                        <PlayerCard player={next} askedYou={incoming.has(next.username)} />
                    </article>
                )}

                <article
                    className={`deck-card deck-card-top${leaving ? ` deck-card-${leaving}` : ''}`}
                    style={cardStyle}
                    tabIndex={0}
                    aria-label={`${player.name}. Press the left arrow to pass or the right arrow to add as a friend.`}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerEnd}
                    onPointerCancel={handlePointerEnd}
                    onKeyDown={handleKeyDown}
                >
                    <span className="deck-stamp deck-stamp-pass" aria-hidden="true" style={{ opacity: offset < 0 ? pull : 0 }}>
                        Pass
                    </span>
                    <span className="deck-stamp deck-stamp-connect" aria-hidden="true" style={{ opacity: offset > 0 ? pull : 0 }}>
                        Add friend
                    </span>
                    <PlayerCard player={player} askedYou={askedYou} />
                </article>
            </div>

            <div className="deck-actions">
                <button type="button" className="btn btn-secondary deck-pass" disabled={busy} onClick={pass}>
                    Pass
                </button>
                <button type="button" className="btn btn-gold" disabled={busy} onClick={connect}>
                    {askedYou ? 'Accept friend request' : 'Add friend'}
                </button>
            </div>

            {passError && <p className="error">{passError}</p>}

            <p className="hint deck-hint">Drag the card left to pass or right to add a friend.</p>
        </div>
    );
}
// [Anant GenAI Use] LLM Response End
// [Anant GenAI Use] Reflection: for each file, it provided a good suite that properly stress
//   tested each function for my functionalities and ensured that they behaved the way they were
//   supposed to. for any tests that failed, i made the corresponding changes and tested them both
//   through the suite it created and as a user to make sure they worked properly. as for the
//   refactor, it made very intelligent refactoring decisions that by and large reduced the fluff in
//   my code. after it was done, it had streamlined my implementations significantly, with some minor
//   errors (changes in logic, not actual errors) that i was able to catch in its report and fix.
//   while it overall didn't change any functionality, it made readability much better and made it
//   much easier for teammates to understand the implementation, which improves our bus factor.
/*further note, i repeatedly used this prompt for files that were related to buggy features.
  while the majority of the code is still what i originally wrote or very small syntactic changes, 
  ai still assisted and gave me output i looked at so i wanted to report the whole file in order to 
  account for those small changes, including indentation and such. */
