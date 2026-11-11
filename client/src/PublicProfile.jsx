import React from "react";

export default function PublicProfile({ player }) {
  return (
    <div>
      <h1>{player.name}</h1>
      <p>
        {player.year} · {player.major}
      </p>
      <p>{player.bio}</p>
      <ul>
        {player.sports.map((sport) => (
          <li key={sport.id}>
            {sport.sport} — {sport.skill}
            {sport.positions && ` (${sport.positions})`}
          </li>
        ))}
      </ul>
    </div>
  );
}
