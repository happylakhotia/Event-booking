export const CATEGORY_ICONS = {
  All: 'auto_awesome',
  Concert: 'music_note',
  Conference: 'mic',
  Sports: 'sports_cricket',
  Theatre: 'theater_comedy',
};

export function formatINR(amount) {
  return `₹${Number(amount || 0).toLocaleString('en-IN')}`;
}

export function formatEventDateTime(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;

  const dayPart = date.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const timePart = date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
  return `${dayPart} · ${timePart}`;
}

export function formatShortDate(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatTimeOnly(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

export function toDateTimeLocalValue(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function hasEventStarted(event) {
  if (!event?.startIso) return false;
  return new Date(event.startIso).getTime() <= Date.now();
}

export function isEventSoldOut(event) {
  return Number(event?.availableSeats ?? 0) <= 0;
}

export function canBookEvent(event) {
  return Boolean(event) && !hasEventStarted(event) && !isEventSoldOut(event);
}

export function canCancelBooking(booking, event) {
  if (!booking || booking.status !== 'confirmed') return false;
  if (!event) return false;
  return !hasEventStarted(event);
}

