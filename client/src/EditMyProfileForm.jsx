// [GenAI Use] Prompt: Write the edit form for my profile page
// (sports rows, skill levels, positions, extra details, save/cancel), then
// break down how it works at a high level, including what each button does.
// [GenAI Use] LLM Response Start
import { SPORTS, SKILL_LEVELS } from "./api.js";

// Only shows sports that aren't already picked in another row.
function sportChoices(row, rows) {
   const taken = rows
      .filter((other) => other.id !== row.id)
      .map((other) => other.sport);

   return SPORTS.filter((sport) => !taken.includes(sport));
}

// This is just the form. The state and handlers live in MyProfilePage.
export default function EditMyProfileForm({
   draft,
   setDraft,
   showDetails,
   setShowDetails,
   error,
   saving,
   updateSport,
   addSport,
   removeSport,
   onSave,
   onCancel,
}) {
   return (
      <div>
         <h2>Sports</h2>
         {draft.sports.map((sport) => (
            <div className="sport-row" key={sport.id}>
               <select
                  aria-label="Sport"
                  value={sport.sport}
                  onChange={(e) =>
                     updateSport(sport.id, "sport", e.target.value)
                  }
               >
                  <option value="">Select sport</option>
                  {/* Keeps older sports that are no longer in the list so they still show up. */}
                  {sport.sport && !SPORTS.includes(sport.sport) && (
                     <option value={sport.sport}>
                        {sport.sport} (not in the list)
                     </option>
                  )}
                  {sportChoices(sport, draft.sports).map((name) => (
                     <option key={name} value={name}>
                        {name}
                     </option>
                  ))}
               </select>
               <select
                  value={sport.skill}
                  onChange={(e) =>
                     updateSport(sport.id, "skill", e.target.value)
                  }
               >
                  <option value="">Select skill level</option>
                  {SKILL_LEVELS.map((level) => (
                     <option key={level} value={level}>
                        {level}
                     </option>
                  ))}
               </select>
               <input
                  placeholder="Positions (optional)"
                  value={sport.positions}
                  onChange={(e) =>
                     updateSport(sport.id, "positions", e.target.value)
                  }
               />
               <button onClick={() => removeSport(sport.id)}>Remove</button>
            </div>
         ))}
         <button onClick={addSport}>+ Add sport</button>

         <h2>
            <button onClick={() => setShowDetails(!showDetails)}>
               {showDetails ? "Hide" : "Show"} extra details
            </button>
         </h2>

         {showDetails && (
            <div className="profile-details">
               <label>
                  Year{" "}
                  <input
                     value={draft.year}
                     onChange={(e) =>
                        setDraft({ ...draft, year: e.target.value })
                     }
                  />
               </label>
               <br />
               <label>
                  Major{" "}
                  <input
                     value={draft.major}
                     onChange={(e) =>
                        setDraft({ ...draft, major: e.target.value })
                     }
                  />
               </label>
               <br />
               <label>
                  Bio
                  <br />
                  <textarea
                     rows={3}
                     maxLength={500}
                     value={draft.bio}
                     onChange={(e) =>
                        setDraft({ ...draft, bio: e.target.value })
                     }
                  />
               </label>
            </div>
         )}

         {error && <p className="error">{error}</p>}
         <div className="form-actions">
            <button className="btn" onClick={onSave} disabled={saving}>
               {saving ? "Saving..." : "Save profile"}
            </button>
            <button className="btn btn-secondary" onClick={onCancel}>
               Cancel
            </button>
         </div>
      </div>
   );
}
// [GenAI Use] LLM Response End
// [GenAI Use] Reflection: This was the one file I had AI write entirely, because
// I didn't understand how a form like this fits together. I then asked it to
// break the file down at a high level and explain each button, and that is
// how I understood it. The form only draws the UI. All the state and handlers
// live in MyProfilePage and are passed in as props, which keeps the form
// simple and reusable. sportChoices hides sports already picked in another
// row, so you can't list the same sport twice. Next time (which I did for the
// availability page) would try writing
// a small piece of it myself first, and use AI to check it.
