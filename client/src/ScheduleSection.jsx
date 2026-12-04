import { useState } from "react";
import { api } from "./api.js";
import AvailabilityGrid from "./AvailabilityGrid.jsx";
import { keyOf, toKeySet, toList } from "./availability.js";

// [GenAI Use] Prompt: "Give me all the new code to route the new availability
// data from the backend to the profile and player page"
// [GenAI Use] LLM Response Start
// edits happen on a draft copy until save
export default function ScheduleSection({ availability, onSaved }) {
   const [isEditing, setIsEditing] = useState(false);
   const [draft, setDraft] = useState(new Set());
   const [error, setError] = useState("");
   const [saving, setSaving] = useState(false);

   function startEditing() {
      setDraft(toKeySet(availability)); // start from what's saved
      setError("");
      setIsEditing(true);
   }

   function toggle(day, slot) {
      const key = keyOf(day, slot);
      const next = new Set(draft); // copy, never change state in place
      if (next.has(key)) next.delete(key);
      else next.add(key);
      setDraft(next);
   }

   async function handleSave() {
      setSaving(true);
      try {
         const data = await api("/api/profile/availability", {
            method: "PUT",
            body: { availability: toList(draft) },
         });
         onSaved(data.availability);
         setIsEditing(false);
      } catch (err) {
         setError(err.message);
      } finally {
         setSaving(false);
      }
   }

   // [GenAI Use] LLM Response End
   // [GenAI Use] Reflection: after testing it and playing around with it.
   // it works exactly the way that I want. I can edit froom what was
   // saved and use the toggle to add or remove time blocks and it works.
   // I understood what this does and able to like make the component
   // render on there as well.

   return (
      <section className="schedule-section">
         <h2>My availability</h2>
         {isEditing ? (
            <>
               <AvailabilityGrid selected={draft} onToggle={toggle} />
               {error && <p className="error">{error}</p>}
               <div className="form-actions">
                  <button
                     className="btn"
                     onClick={handleSave}
                     disabled={saving}
                  >
                     {saving ? "Saving..." : "Save schedule"}
                  </button>
                  <button
                     className="btn btn-secondary"
                     onClick={() => setIsEditing(false)}
                  >
                     Cancel
                  </button>
               </div>
            </>
         ) : (
            <>
               {availability.length === 0 ? (
                  <p>You haven't saved any availability yet.</p>
               ) : (
                  <AvailabilityGrid selected={toKeySet(availability)} />
               )}
               <button className="btn" onClick={startEditing}>
                  Edit schedule
               </button>
            </>
         )}
      </section>
   );
}
