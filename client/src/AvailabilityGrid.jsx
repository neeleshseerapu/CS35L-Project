import { createElement } from "react";
import { DAYS, DAY_LABELS, SLOTS, slotLabel } from "./api.js";
import { keyOf } from "./availability.js";

// With onToggle: checkboxes (edit mode). Without: check marks (view mode).
export default function AvailabilityGrid({ selected, onToggle }) {
   return (
      <table className="availability-grid">
         <thead>
            <tr>
               <th>Time</th>
               {DAYS.map((day) => (
                  <th key={day}>{DAY_LABELS[day]}</th>
               ))}
            </tr>
         </thead>
         <tbody>
            {SLOTS.map((slot) => (
               <tr key={slot}>
                  <th>{slotLabel(slot)}</th>
                  {DAYS.map((day) => {
                     const isOn = selected.has(keyOf(day, slot));
                     return (
                        <td key={day} className={isOn ? "slot-on" : ""}>
                           {onToggle
                              ? createElement("input", {
                                   type: "checkbox",
                                   checked: isOn,
                                   onChange: () => onToggle(day, slot),
                                })
                              : isOn && "✓"}
                        </td>
                     );
                  })}
               </tr>
            ))}
         </tbody>
      </table>
   );
}
