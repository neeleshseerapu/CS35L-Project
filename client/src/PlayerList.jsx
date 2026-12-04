import { Link } from 'react-router-dom';
import { describeSlots } from './availability.js';

// list view of find players, each card opens that player's profile
export default function PlayerList({ players }) {
    return (
        <ul className="card-list">
            {players.map((player) => (
                <li key={player.username}>
                    <Link className="card card-link" to={`/players/${encodeURIComponent(player.username)}`}>
                        <span className="card-title">{player.name}</span>
                        {player.year && <span className="card-meta">{player.year}</span>}
                        <span className="tags">
                            {player.matches.map((match) => (
                                <span className="tag" key={match.sport}>
                                    {match.sport} · {match.skill}
                                </span>
                            ))}
                        </span>
                        {player.sharedSlots && (
                            <span className="card-meta">
                                Free together: {describeSlots(player.sharedSlots)}
                            </span>
                        )}
                    </Link>
                </li>
            ))}
        </ul>
    );
}
