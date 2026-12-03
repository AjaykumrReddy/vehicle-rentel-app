// Mirrors the server (redi_rental/main_app/lifecycle.py). The server decides; this is for showing the rule up front.
const HOLD_MIN_MINUTES = 60;
const HOLD_PERCENT = 0.25;
const HOLD_MAX_MINUTES = 180;

/** Minutes the pickup is held after the booked start time. */
export function holdMinutes(start: Date | string, end: Date | string): number {
  const minutes = (new Date(end).getTime() - new Date(start).getTime()) / 60000;
  return Math.floor(Math.min(HOLD_MAX_MINUTES, Math.max(HOLD_MIN_MINUTES, minutes * HOLD_PERCENT)));
}

export function formatHold(minutes: number): string {
  if (minutes % 60 === 0) return `${minutes / 60} ${minutes === 60 ? 'hour' : 'hours'}`;
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}
