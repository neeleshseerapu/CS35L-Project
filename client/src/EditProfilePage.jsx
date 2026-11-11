import React, { useState } from "react";
import EditProfileForm from "./EditProfileForm";
import ProfileView from "./ProfileView";

const API = "http://localhost:3001";

const initialProfile = {
  name: "Alex Rivera",
  email: "alex@school.edu",
  year: "Sophomore",
  major: "Computer Science",
  bio: "Looking for casual pickup games.",
  sports: [
    { id: 1, sport: "Basketball", skill: "Intermediate", positions: "Guard" },
  ],
};

export default function EditProfile() {
  const [profile, setProfile] = useState(initialProfile);
  const [draft, setDraft] = useState(initialProfile);
  const [isEditing, setIsEditing] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [error, setError] = useState("");

  function startEditing() {
    setDraft(profile);
    setError("");
    setIsEditing(true);
  }

  function cancelEditing() {
    setIsEditing(false);
    setError("");
  }

  function updateSport(id, field, value) {
    setDraft({
      ...draft,
      sports: draft.sports.map((sport) =>
        sport.id === id ? { ...sport, [field]: value } : sport,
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
    setDraft({
      ...draft,
      sports: draft.sports.filter((sport) => sport.id !== id),
    });
  }

  async function handleSave() {
    const missingSkill = draft.sports.some(
      (sport) => sport.sport.trim() && !sport.skill,
    );
    const missingName = draft.sports.some((sport) => !sport.sport.trim());

    if (missingSkill) {
      setError("Please select a skill level for every sport.");
      return;
    }
    if (missingName) {
      setError(
        "Please enter a name for every sport (or remove the empty row).",
      );
      return;
    }
    setProfile(draft);
    setIsEditing(false);
    setError("");

    try {
      const res = await fetch(`${API}/api/profiles`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profile),
      });
      const data = await res.json();

      console.log(res);

      if (res.status !== 200) {
        setError(data.error); // wrong password: show error, stay on the page
        return;
      }
    } catch {
      setError("Could not reach the server. Is it running?");
    }
  }

  return isEditing ? (
    <EditProfileForm
      draft={draft}
      setDraft={setDraft}
      showDetails={showDetails}
      setShowDetails={setShowDetails}
      error={error}
      updateSport={updateSport}
      addSport={addSport}
      removeSport={removeSport}
      onSave={handleSave}
      onCancel={cancelEditing}
    />
  ) : (
    <ProfileView profile={profile} onEdit={startEditing} />
  );
}
