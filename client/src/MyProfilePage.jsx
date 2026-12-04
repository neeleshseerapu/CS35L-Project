import { useState, useEffect } from "react";
import EditMyProfileForm from "./EditMyProfileForm";
import MyProfileView from "./MyProfileView";
import { api, SPORTS } from "./api";
import { useNavigate, useOutletContext } from "react-router-dom";
import ScheduleSection from "./ScheduleSection";
import FavoriteLocations from "./FavoriteLocations";

// [GenAI Use] Prompt: "can you update MyProfilePage.js to load data from
// supabase using profile.js" [load, edit, validate and save my profile and
// sports]
// [GenAI Use] LLM Response Start
export default function MyProfilePage() {
   const [profile, setProfile] = useState(null);
   const [draft, setDraft] = useState(null);
   const [isEditing, setIsEditing] = useState(false);
   const [showDetails, setShowDetails] = useState(false);
   const [error, setError] = useState("");
   const [saving, setSaving] = useState(false);
   const [isComplete, setIsComplete] = useState(true);
   const { refreshMe } = useOutletContext();
   const navigate = useNavigate();
   const [availability, setAvailability] = useState([]);

   // load profile and jump straight into editing if not finished
   useEffect(() => {
      api("/api/profile")
         .then((data) => {
            const loaded = {
               name: data.name,
               year: data.year ?? "",
               major: data.major ?? "",
               bio: data.bio ?? "",
               sports: data.profile_sports.map((s, i) => ({
                  id: i,
                  sport: s.sport,
                  skill: s.skill,
                  positions: s.positions ?? "",
               })),
            };
            setProfile(loaded);
            setDraft(loaded);
            setIsComplete(data.is_complete);
            if (!data.is_complete) {
               setIsEditing(true);
            }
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

   // sport edits only touch the draft until save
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

   // validate every sport row, save, then send first-time users to homepage
   async function handleSave() {
      const missingSkill = draft.sports.some(
         (sport) => sport.sport.trim() && !sport.skill,
      );
      const missingName = draft.sports.some((sport) => !sport.sport.trim());
      const unlistedSport = draft.sports.some(
         (sport) => sport.sport.trim() && !SPORTS.includes(sport.sport),
      );

      if (missingSkill) {
         setError("Please select a skill level for every sport.");
         return;
      }
      if (missingName) {
         setError(
            "Please choose a sport for every row (or remove the empty row).",
         );
         return;
      }
      if (unlistedSport) {
         setError("Please choose every sport from the list.");
         return;
      }

      setSaving(true);
      try {
         const saved = { ...draft, bio: draft.bio.trim() };
         const result = await api("/api/profile", {
            method: "PUT",
            body: saved,
         });
         setProfile(saved);
         setError("");

         if (!result.is_complete) {
            setError("Add at least one sport to finish your profile.");
            return;
         }

         const wasComplete = isComplete;
         setIsComplete(true);
         setIsEditing(false);
         await refreshMe();

         if (!wasComplete) {
            navigate("/home");
         }
      } catch (err) {
         setError(err.message);
      } finally {
         setSaving(false);
      }
   }
   // [GenAI Use] LLM Response End
   // [GenAI Use] Reflection: Keeping a separate draft means edits don't touch the
   // saved profile until I click save, and cancel just throws draft away.
   // Checking every sport row before calling the API gives clear errors without a
   // round trip to the server. The id from Date.now() gives new rows a unique key
   // so React can track them. I later added availability for US7, loading it from
   // the same /api/profile response. I tested saving with an empty sport row and
   // a missing skill level, and the right error messages showed up. Although
   // this poses like as if it's very inflexible to the user, with more time
   // we could figure out another way to go about this.

   if (!profile) {
      return (
         <main className="page profile-page">
            <h1>My Profile</h1>
            <p>{error || "Loading..."}</p>
         </main>
      );
   }

   return (
      <main className="page profile-page">
         <h1>My Profile</h1>
         {!isComplete && (
            <p className="notice">
               Welcome! Add at least one sport to finish setting up your
               profile.
            </p>
         )}
         <section className="profile-section">
            {isEditing ? (
               <EditMyProfileForm
                  draft={draft}
                  setDraft={setDraft}
                  showDetails={showDetails}
                  setShowDetails={setShowDetails}
                  error={error}
                  saving={saving}
                  updateSport={updateSport}
                  addSport={addSport}
                  removeSport={removeSport}
                  onSave={handleSave}
                  onCancel={cancelEditing}
               />
            ) : (
               <MyProfileView profile={profile} onEdit={startEditing} />
            )}
         </section>
         <ScheduleSection
            availability={availability}
            onSaved={setAvailability}
         />
         <FavoriteLocations />
      </main>
   );
}
