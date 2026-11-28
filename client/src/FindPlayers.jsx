import { createElement, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, SPORTS, SKILL_LEVELS, DAY_LABELS, slotLabel } from "./api.js";

const NO_FILTERS = { sport: "", skill: "", overlap: false };

export default function FindPlayers() {
  const [filters, setFilters] = useState(NO_FILTERS);
  const [applied, setApplied] = useState(NO_FILTERS);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams();
    if (applied.sport) params.set("sport", applied.sport);
    if (applied.skill) params.set("skill", applied.skill);
    if (applied.overlap) params.set("overlap", "true");

    api(`/api/players?${params}`)
      .then((data) => {
        if (cancelled) return;
        setResult(data);
        setError("");
      })
      .catch((err) => {
        if (cancelled) return;
        setResult(null);
        setError(err.message);
      });

    return () => {
      cancelled = true;
    };
  }, [applied]);

  function handleChange(e) {
    // Checkboxes use .checked (true/false); dropdowns use .value
    const value =
      e.target.type === "checkbox" ? e.target.checked : e.target.value;
    const next = { ...filters, [e.target.name]: value };
    if (!next.sport) next.skill = "";
    setFilters(next);
  }

  function handleSubmit(e) {
    e.preventDefault();
    setApplied(filters);
  }

  function handleClear() {
    setFilters(NO_FILTERS);
    setApplied(NO_FILTERS);
  }

  return (
    <main className="page">
      <h1>Find Players</h1>

      <form className="filter-bar" onSubmit={handleSubmit}>
        <label>
          Sport
          <select name="sport" value={filters.sport} onChange={handleChange}>
            <option value="">Any sport</option>
            {SPORTS.map((sport) => (
              <option key={sport}>{sport}</option>
            ))}
          </select>
        </label>
        <label>
          Skill level
          <select
            name="skill"
            value={filters.skill}
            onChange={handleChange}
            disabled={!filters.sport}
          >
            <option value="">Any level</option>
            {SKILL_LEVELS.map((level) => (
              <option key={level}>{level}</option>
            ))}
          </select>
        </label>
        <label className="checkbox-label">
          {createElement("input", {
            type: "checkbox",
            name: "overlap",
            checked: filters.overlap,
            onChange: handleChange,
          })}
          Overlapping availability
        </label>
        <button type="submit" className="btn">
          Apply
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={handleClear}
        >
          Clear
        </button>
      </form>

      {error && <p className="error">{error}</p>}

      {result && (
        <>
          <h2>{result.suggested ? "Suggested matches" : "Results"}</h2>
          {result.suggested && (
            <p className="hint">
              Players who share one of your sports at your skill level.
            </p>
          )}
          {result.needsSchedule ? (
            <p className="empty">
              Save your schedule on your profile page first to use this filter.
            </p>
          ) : result.players.length === 0 ? (
            <p className="empty">
              {result.overlap
                ? "No players with matching availability were found."
                : "No players found"}
            </p>
          ) : (
            <ul className="card-list">
              {result.players.map((player) => (
                <li key={player.username}>
                  <Link
                    className="card card-link"
                    to={`/players/${player.username}`}
                  >
                    <span className="card-title">{player.name}</span>
                    {player.year && (
                      <span className="card-meta">{player.year}</span>
                    )}
                    <span className="tags">
                      {player.matches.map((match) => (
                        <span className="tag" key={match.sport}>
                          {match.sport} · {match.skill}
                        </span>
                      ))}
                    </span>
                    {player.sharedSlots && (
                      <span className="card-meta">
                        Free together:{" "}
                        {player.sharedSlots
                          .slice(0, 3)
                          .map(
                            (s) => `${DAY_LABELS[s.day]} ${slotLabel(s.slot)}`,
                          )
                          .join(", ")}
                        {player.sharedSlots.length > 3 &&
                          ` +${player.sharedSlots.length - 3} more`}
                      </span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </main>
  );
}
