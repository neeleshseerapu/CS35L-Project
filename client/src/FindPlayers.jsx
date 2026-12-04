import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api, SPORTS, SKILL_LEVELS } from "./api.js";
import PlayerDeck from "./PlayerDeck.jsx";
import PlayerList from "./PlayerList.jsx";
import "./FindPlayers.css";

const NO_FILTERS = { sport: "", skill: "", overlap: false };
const NO_CONNECTIONS = { friends: [], incoming: [], outgoing: [] };

// turn filter state into url query params
function toQuery(filters) {
  const params = new URLSearchParams();
  if (filters.sport) params.set("sport", filters.sport);
  if (filters.skill) params.set("skill", filters.skill);
  if (filters.overlap) params.set("overlap", "true");
  return params;
}

const usernames = (people) => new Set(people.map((person) => person.username));

function Chip({ pressed, onClick, children }) {
  return (
    <button
      type="button"
      className="chip"
      aria-pressed={pressed}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

export default function FindPlayers() {
  const [filters, setFilters] = useState(NO_FILTERS);
  const [view, setView] = useState("swipe");
  const [loaded, setLoaded] = useState(null);
  const [error, setError] = useState("");
  // id for each load so the deck resets when results change
  const loadCount = useRef(0);

  useEffect(() => {
    let cancelled = false;

    Promise.all([
      api(`/api/players?${toQuery(filters)}`),
      api("/api/friends").catch(() => NO_CONNECTIONS),
      api("/api/players/me/passes").catch(() => []),
    ])
      .then(([result, connections, passes]) => {
        if (cancelled) return;
        loadCount.current += 1;
        setLoaded({ id: loadCount.current, result, connections, passes });
        setError("");
      })
      .catch((err) => {
        if (cancelled) return;
        setLoaded(null);
        setError(err.message);
      });

    return () => {
      cancelled = true;
    };
  }, [filters]);

  // skill only applies once a sport is picked
  function changeFilter(change) {
    const next = { ...filters, ...change };
    if (!next.sport) next.skill = "";

    const unchanged = Object.keys(next).every(
      (key) => next[key] === filters[key],
    );
    if (!unchanged) setFilters(next);
  }

  const result = loaded ? loaded.result : null;
  const players = result ? result.players : [];

  // swipe deck skips people you already passed, requested or are friends with
  let candidates = players;
  let incoming = new Set();
  if (loaded) {
    const swiped = new Set([
      ...loaded.passes,
      ...usernames([
        ...loaded.connections.friends,
        ...loaded.connections.outgoing,
      ]),
    ]);
    candidates = players.filter((player) => !swiped.has(player.username));
    incoming = usernames(loaded.connections.incoming);
  }

  return (
    <main className="page find-players">
      <h1>Find Players</h1>

      <div className="chip-row" role="group" aria-label="Sport">
        <Chip
          pressed={!filters.sport}
          onClick={() => changeFilter({ sport: "" })}
        >
          Any sport
        </Chip>
        {SPORTS.map((sport) => (
          <Chip
            key={sport}
            pressed={filters.sport === sport}
            onClick={() => changeFilter({ sport })}
          >
            {sport}
          </Chip>
        ))}
      </div>

      {filters.sport && (
        <div className="chip-row" role="group" aria-label="Skill level">
          <Chip
            pressed={!filters.skill}
            onClick={() => changeFilter({ skill: "" })}
          >
            Any level
          </Chip>
          {SKILL_LEVELS.map((level) => (
            <Chip
              key={level}
              pressed={filters.skill === level}
              onClick={() => changeFilter({ skill: level })}
            >
              {level}
            </Chip>
          ))}
        </div>
      )}

      <div className="chip-row find-players-toolbar">
        <Chip
          pressed={filters.overlap}
          onClick={() => changeFilter({ overlap: !filters.overlap })}
        >
          Overlapping availability
        </Chip>

        <div className="view-switch" role="group" aria-label="View">
          <button
            type="button"
            aria-pressed={view === "swipe"}
            onClick={() => setView("swipe")}
          >
            Swipe
          </button>
          <button
            type="button"
            aria-pressed={view === "list"}
            onClick={() => setView("list")}
          >
            List
          </button>
        </div>
      </div>

      {error && <p className="error">{error}</p>}

      {result && (
        <>
          <h2>{result.suggested ? "Suggested matches" : "Results"}</h2>
          {result.suggested && (
            <p className="hint">
              Players who share one of your sports at your skill level.
            </p>
          )}

          {result.needsSchedule && (
            <p className="empty">
              Save your schedule on your <Link to="/profile">profile page</Link>{" "}
              first to use this filter.
            </p>
          )}

          {!result.needsSchedule && players.length === 0 && (
            <p className="empty">
              {result.overlap
                ? "No players with matching availability were found."
                : "No players found"}
            </p>
          )}

          {players.length > 0 && view === "list" && (
            <PlayerList players={players} />
          )}

          {players.length > 0 &&
            view === "swipe" &&
            candidates.length === 0 && (
              <p className="empty">
                There is no one new to swipe on here.{" "}
                <button
                  type="button"
                  className="link-button"
                  onClick={() => setView("list")}
                >
                  See them in the list.
                </button>
              </p>
            )}

          {view === "swipe" && candidates.length > 0 && (
            <PlayerDeck
              key={loaded.id}
              players={candidates}
              incoming={incoming}
            />
          )}
        </>
      )}
    </main>
  );
}
