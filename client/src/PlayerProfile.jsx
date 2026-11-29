import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "./api.js";
import FriendButton from "./FriendButton.jsx";
import AvailabilityGrid from "./AvailabilityGrid.jsx";
import { toKeySet } from "./availability.js";

export default function PlayerProfile() {
  const { username } = useParams();
  const [player, setPlayer] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    api(`/api/players/${encodeURIComponent(username)}`)
      .then((data) => {
        if (cancelled) return;
        setPlayer(data);
        setError("");
      })
      .catch((err) => {
        if (cancelled) return;
        setPlayer(null);
        setError(err.message);
      });

    return () => {
      cancelled = true;
    };
  }, [username]);

  return (
    <main className="page">
      <Link className="back-link" to="/players">
        ← Back to Find Players
      </Link>

      {error && <p className="error">{error}</p>}

      {player && (
        <>
          <h1>{player.name}</h1>
          <p className="card-meta">
            {[player.year, player.major].filter(Boolean).join(" · ")}
          </p>
          {player.bio && <p>{player.bio}</p>}

          {!player.isMe && (
            <p className="profile-actions">
              <FriendButton
                username={player.username}
                status={player.friendStatus}
                onChange={(friendStatus) =>
                  setPlayer({ ...player, friendStatus })
                }
              />
            </p>
          )}

          {!player.isMe && (
            <p className="profile-actions">
              <Link
                className="btn"
                to={`/messages/${encodeURIComponent(player.username)}`}
              >
                Message
              </Link>
            </p>
          )}

          <h2>Sports</h2>
          {player.sports.length === 0 ? (
            <p className="empty">No sports listed yet.</p>
          ) : (
            <ul className="card-list">
              {player.sports.map((entry) => (
                <li className="card" key={entry.sport}>
                  <span className="card-title">{entry.sport}</span>
                  <span className="card-meta">{entry.skill}</span>
                  {entry.positions && (
                    <span className="tag">{entry.positions}</span>
                  )}
                </li>
              ))}
            </ul>
          )}

          <h2>Availability</h2>
          {player.availability.length === 0 ? (
            <p className="empty">No availability shared yet.</p>
          ) : (
            <AvailabilityGrid selected={toKeySet(player.availability)} />
          )}
        </>
      )}
    </main>
  );
}
