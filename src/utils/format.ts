/** Display helpers (India: rupees, 12-hour clock, day-month order). */

export const formatINR = (amount: number | string | null | undefined): string => {
  const n = Number(amount ?? 0);
  return `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
};

export const formatHour = (hour: number): string => {
  const period = hour >= 12 ? 'PM' : 'AM';
  const h = hour % 12 === 0 ? 12 : hour % 12;
  return `${h} ${period}`;
};

const upperMeridiem = (s: string) => s.replace(/\b(am|pm)\b/i, (m) => m.toUpperCase());

export const formatDateShort = (d: Date | string): string =>
  new Date(d).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });

export const formatTime = (d: Date | string): string =>
  upperMeridiem(new Date(d).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }));

export const formatDateTime = (d: Date | string): string => `${formatDateShort(d)}, ${formatTime(d)}`;

export const hoursBetween = (start: Date | string, end: Date | string): number =>
  Math.max(1, Math.ceil((new Date(end).getTime() - new Date(start).getTime()) / 3600000));

export const formatDuration = (hours: number): string => {
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  const rest = hours % 24;
  return rest ? `${days}d ${rest}h` : `${days}d`;
};

export const formatDistance = (meters?: number | null): string => {
  if (meters == null) return '';
  return meters < 1000 ? `${Math.round(meters)} m away` : `${(meters / 1000).toFixed(1)} km away`;
};
