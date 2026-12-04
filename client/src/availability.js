import { DAY_LABELS, slotLabel } from "./api.js";

export const keyOf = (day, slot) => `${day}-${slot}`;

// [{day, slot},] list -> Set {"mon-18",} key
export function toKeySet(list) {
  return new Set(list.map((e) => keyOf(e.day, e.slot)));
}

// Set {"mon-18",} key -> [{day, slot},] list
export function toList(keySet) {
  return [...keySet].map((key) => {
    const [day, slot] = key.split("-");
    return { day, slot };
  });
}

const SLOTS_SHOWN = 3;

// short summary like "Mon 6pm–8pm, Wed 8am–10am +2 more"
export function describeSlots(slots) {
  const shown = slots
    .slice(0, SLOTS_SHOWN)
    .map((entry) => `${DAY_LABELS[entry.day]} ${slotLabel(entry.slot)}`)
    .join(", ");
  const extra = slots.length - SLOTS_SHOWN;

  return extra > 0 ? `${shown} +${extra} more` : shown;
}
