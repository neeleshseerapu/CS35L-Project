import React, { useState } from "react";

// ---------- Starting data (pretend this came from your backend) ----------
const SKILL_LEVELS = ["Beginner", "Intermediate", "Advanced"];

const initialProfile = {
  name: "Alex Rivera",
  email: "alex@school.edu", // private: never shown on the public profile
  year: "Sophomore",
  major: "Computer Science",
  bio: "Looking for casual pickup games.",
  sports: [
    { id: 1, sport: "Basketball", skill: "Intermediate", positions: "Guard" },
  ],
};

// ---------- Main component ----------
export default function UserProfile() {
  // "state" = data React remembers. When it changes, the screen re-renders.
  const [profile, setProfile] = useState(initialProfile); // the SAVED profile
  const [draft, setDraft] = useState(initialProfile);     // what you're editing
  const [isEditing, setIsEditing] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [error, setError] = useState("");

  function startEditing() {
    setDraft(profile); // start from the saved version
    setError("");
    setIsEditing(true);
  }

  function cancelEditing() {
    setIsEditing(false);
    setError("");
  }

  // Update one sport row
  function updateSport(id, field, value) {
    setDraft({
      ...draft,
      sports: draft.sports.map((s) =>
        s.id === id ? { ...s, [field]: value } : s
      ),
    });
  }

  function addSport() {
    setDraft({
      ...draft,
      sports: [
        ...draft.sports,
        { id: Date.now(), sport: "", skill: "", positions: "" },
      ],
    });
  }

  function removeSport(id) {
    setDraft({ ...draft, sports: draft.sports.filter((s) => s.id !== id) });
  }

  function handleSave() {
    // Acceptance criterion: sport without skill level => error, don't save
    const missingSkill = draft.sports.some((s) => s.sport.trim() && !s.skill);
    const missingName = draft.sports.some((s) => !s.sport.trim());
    if (missingSkill) {
      setError("Please select a skill level for every sport.");
      return;
    }
    if (missingName) {
      setError("Please enter a name for every sport (or remove the empty row).");
      return;
    }
    setProfile(draft); // "save" (swap this for a real API call later)
    setIsEditing(false);
    setError("");
  }

  // ---------- VIEW MODE ----------
  if (!isEditing) {
    return (
      <div style={styles.card}>
        <h1>My Profile</h1>
        <p><strong>{profile.name}</strong></p>
        <p>{profile.year} · {profile.major}</p>
        <p>{profile.bio}</p>

        <h2>Sports</h2>
        {profile.sports.length === 0 && <p>No sports added yet.</p>}
        <ul>
          {profile.sports.map((s) => (
            <li key={s.id}>
              {s.sport} — {s.skill}
              {s.positions && ` (${s.positions})`}
            </li>
          ))}
        </ul>

        <button onClick={startEditing}>Edit profile</button>
      </div>
    );
  }

  // ---------- EDIT MODE ----------
  return (
    <div style={styles.card}>
      <h1>Edit Profile</h1>

      <h2>Sports</h2>
      {draft.sports.map((s) => (
        <div key={s.id} style={styles.row}>
          <input
            placeholder="Sport (e.g. Soccer)"
            value={s.sport}
            onChange={(e) => updateSport(s.id, "sport", e.target.value)}
          />
          <select
            value={s.skill}
            onChange={(e) => updateSport(s.id, "skill", e.target.value)}
          >
            <option value="">Select skill level</option>
            {SKILL_LEVELS.map((level) => (
              <option key={level} value={level}>{level}</option>
            ))}
          </select>
          <input
            placeholder="Positions (optional)"
            value={s.positions}
            onChange={(e) => updateSport(s.id, "positions", e.target.value)}
          />
          <button onClick={() => removeSport(s.id)}>Remove</button>
        </div>
      ))}
      <button onClick={addSport}>+ Add sport</button>

      <h2>
        <button onClick={() => setShowDetails(!showDetails)}>
          {showDetails ? "Hide" : "Show"} extra details
        </button>
      </h2>

      {showDetails && (
        <div>
          <label>
            Year{" "}
            <input
              value={draft.year}
              onChange={(e) => setDraft({ ...draft, year: e.target.value })}
            />
          </label>
          <br />
          <label>
            Major{" "}
            <input
              value={draft.major}
              onChange={(e) => setDraft({ ...draft, major: e.target.value })}
            />
          </label>
          <br />
          <label>
            Bio<br />
            <textarea
              rows={3}
              value={draft.bio}
              onChange={(e) => setDraft({ ...draft, bio: e.target.value })}
            />
          </label>
        </div>
      )}

      {error && <p style={{ color: "red" }} role="alert">{error}</p>}

      <div style={{ marginTop: 16 }}>
        <button onClick={handleSave}>Save</button>{" "}
        <button onClick={cancelEditing}>Cancel</button>
      </div>
    </div>
  );
}

// ---------- Another player's profile (read-only, no email!) ----------
export function PublicProfile({ player }) {
  return (
    <div style={styles.card}>
      <h1>{player.name}</h1>
      <p>{player.year} · {player.major}</p>
      <p>{player.bio}</p>
      <ul>
        {player.sports.map((s) => (
          <li key={s.id}>
            {s.sport} — {s.skill}{s.positions && ` (${s.positions})`}
          </li>
        ))}
      </ul>
      {/* Deliberately NOT rendering player.email or password */}
    </div>
  );
}

const styles = {
  card: { maxWidth: 600, margin: "24px auto", padding: 20, border: "1px solid #ccc", borderRadius: 8, fontFamily: "sans-serif" },
  row: { display: "flex", gap: 8, marginBottom: 8, flexWrap: "wrap" },
};