import React, { useState, useEffect } from "react";
import EditMyProfileForm from "./EditMyProfileForm";
import MyProfileView from "./MyProfileView";
import { api } from "./api";
import ScheduleSection from "./ScheduleSection";

export default function MyProfilePage() {
  const [profile, setProfile] = useState(null);
  const [draft, setDraft] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [error, setError] = useState("");
  const [availability, setAvailability] = useState([]);

  useEffect(() => {
    api("/api/profile")
      .then((data) => {
        const loaded = {
          name: data.name,
          year: data.year ?? "",
          major: data.major ?? "",
          sports: data.profile_sports.map((s, i) => ({
            id: i,
            sport: s.sport,
            skill: s.skill,
            positions: s.positions ?? "",
          })),
        };
        setProfile(loaded);
        setDraft(loaded);
        setAvailability(data.availability ?? []);
      })
      .catch((err) => setError(err.message));
  }, []);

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

    try {
      await api("/api/profile", { method: "PUT", body: draft });
      setProfile(draft);
      setIsEditing(false);
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }

  if (!profile) return <p>{error || "Loading..."}</p>;

  return isEditing ? (
    <EditMyProfileForm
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
    <>
      <MyProfileView profile={profile} onEdit={startEditing} />
      <ScheduleSection availability={availability} onSaved={setAvailability} />
    </>
  );
}
