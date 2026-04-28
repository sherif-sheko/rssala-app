import { RepeatMode } from "./types";

export function nextOccurrence(from: Date, repeat: RepeatMode): Date | null {
  if (repeat === "none") return null;
  const next = new Date(from);
  if (repeat === "daily") next.setDate(next.getDate() + 1);
  else if (repeat === "weekly") next.setDate(next.getDate() + 7);
  else if (repeat === "monthly") next.setMonth(next.getMonth() + 1);
  return next;
}
