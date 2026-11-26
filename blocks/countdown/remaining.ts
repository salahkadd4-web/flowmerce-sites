export type TimeLeft = { days: number; hours: number; minutes: number; seconds: number };

/** Temps restant jusqu'à `endsAt` (ISO), ou null si la date est passée ou absente. */
export function remaining(endsAt: string, now: number): TimeLeft | null {
  const end = Date.parse(endsAt);
  if (Number.isNaN(end) || end <= now) return null;
  let seconds = Math.floor((end - now) / 1000);
  const days = Math.floor(seconds / 86400);
  seconds -= days * 86400;
  const hours = Math.floor(seconds / 3600);
  seconds -= hours * 3600;
  const minutes = Math.floor(seconds / 60);
  return { days, hours, minutes, seconds: seconds - minutes * 60 };
}
