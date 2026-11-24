/** Formatting shared by the conversation pages (server and client). */

/** Seconds as `m:ss`, e.g. 425 → "7:05". */
export function formatDuration(seconds: number) {
  const total = Math.max(0, Math.floor(seconds));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

/** Whole minutes for labels, e.g. 420 → "7 min". */
export function formatMinutes(seconds: number) {
  return `${Math.round(seconds / 60)} min`;
}
