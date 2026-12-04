import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from './api.js';
import { describeSlots } from './availability.js';

// swipe tuning: px needed to swipe, exit animation ms, max tilt in degrees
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

// shown after a swipe right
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

// swipe deck: right adds a friend, left passes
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

    // sends or accepts a friend request while the card animates out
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

    // far enough = swipe, otherwise snap back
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

    // card follows the drag and tilts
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
