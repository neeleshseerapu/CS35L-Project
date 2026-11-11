import React, { useState } from "react";
import EditProfileForm from "./EditProfileForm";
import ProfileView from "./ProfileView";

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

  function handleSave() {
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
