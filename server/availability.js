export const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
export const SLOTS = ["08", "10", "12", "14", "16", "18", "20"]; // start hour of each 2-hour block

// Is { day: 'mon', slot: '18' } monday and it's at 6 PM a real day and a real slot?
export function isValidSlot(entry) {
   return (
      Boolean(entry) && DAYS.includes(entry.day) && SLOTS.includes(entry.slot)
   );
}

// { day:'mon', slot:'18' } -> "mon-18", so two slots can be compared
export function slotKey(entry) {
   return `${entry.day}-${entry.slot}`;
}

// Drops repeats, so the same box sent twice is saved once
export function uniqueSlots(entries) {
   const seen = new Map();
   for (const e of entries) seen.set(slotKey(e), { day: e.day, slot: e.slot });
   return [...seen.values()];
}

// true when two schedules share at least one key "mon-18"
export function overlaps(mine, theirs) {
   const myKeys = new Set(mine.map(slotKey));
   return theirs.some((entry) => myKeys.has(slotKey(entry)));
}
