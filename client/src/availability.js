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
