import type { JournalEntry } from '../types';

const DAY_MS = 86_400_000;

export function localDay(date = new Date()): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function shiftDays(date: Date, offset: number): Date {
  const shifted = new Date(date);
  shifted.setDate(shifted.getDate() + offset);
  return shifted;
}

export function entryDay(entry: JournalEntry): string {
  return /^\d{4}-\d{2}-\d{2}$/.test(entry.createdAt) ? entry.createdAt : localDay(new Date(entry.createdAt));
}

export function diaryStreaks(dates: Set<string>, today = new Date()) {
  let offset = dates.has(localDay(today)) ? 0 : -1;
  let current = 0;
  while (dates.has(localDay(shiftDays(today, offset)))) {
    current++;
    offset--;
  }

  let previous = -Infinity;
  let run = 0;
  let longest = 0;
  for (const day of [...dates].sort()) {
    const midnight = Date.parse(day);
    run = midnight - previous === DAY_MS ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = midnight;
  }
  return { current, longest };
}
