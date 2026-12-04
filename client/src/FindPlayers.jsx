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
