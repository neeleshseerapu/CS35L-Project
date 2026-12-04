// read-only view of my profile, the edit form replaces it while editing
export default function MyProfileView({ profile, onEdit }) {
  return (
    <div>
      <p>
        <strong>{profile.name}</strong>
      </p>
      <p>{[profile.year, profile.major].filter(Boolean).join(" · ")}</p>
      {profile.bio && <p>{profile.bio}</p>}

      <h2>Sports</h2>
      {profile.sports.length === 0 && <p>No sports added yet.</p>}
      <ul>
        {profile.sports.map((sport) => (
          <li key={sport.id}>
            {sport.sport} — {sport.skill}
            {sport.positions && ` (${sport.positions})`}
          </li>
        ))}
      </ul>

      <button className="btn" onClick={onEdit}>
        Edit profile
      </button>
    </div>
  );
}
