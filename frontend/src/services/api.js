const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

export const isApiEnabled = Boolean(API_BASE);

const CATEGORY_TO_UI = {
  CONCERT: 'Concert',
  CONFERENCE: 'Conference',
  SPORTS: 'Sports',
  THEATRE: 'Theatre',
  OTHER: 'Other',
};

const CATEGORY_IMAGES = {
  Concert: '/images/event_concert_rahman.jpg',
  Conference: '/images/event_conference_tech.jpg',
  Sports: '/images/event_sports_cricket.jpg',
  Theatre: '/images/event_theatre_prithvi.jpg',
  Other: '/images/event_concert_indie.jpg',
};

export function mapApiEventToUi(ev) {
  const category = CATEGORY_TO_UI[ev.category] || 'Concert';
  return {
    id: ev.id,
    code: ev.eventCode,
    name: ev.name,
    venue: ev.venue,
    category,
    startIso: ev.startsAt,
    price: Number(ev.ticketPrice),
    availableSeats: ev.seatsAvailable,
    totalSeats: ev.seatsAvailable,
    image: CATEGORY_IMAGES[category] || '/images/event_concert_rahman.jpg',
    featured: false,
    description: '',
  };
}

export function mapApiUserToUi(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role === 'ADMIN' ? 'admin' : 'user',
    phone: '',
    location: '',
    bio: '',
    favoriteCategories: [],
    joinedAt: user.createdAt ? user.createdAt.slice(0, 10) : '',
  };
}

export function mapApiBookingToUi(booking) {
  return {
    id: booking.id,
    bookingCode: `#ST-${String(booking.id).slice(0, 5).toUpperCase()}`,
    userId: booking.userId,
    eventId: booking.eventId,
    quantity: booking.tickets,
    totalPaid: Number(booking.totalPrice),
    status: booking.status === 'CANCELLED' ? 'cancelled' : 'confirmed',
    bookedAt: booking.bookedAt,
    eventSnapshot: booking.event
      ? {
          id: booking.event.id,
          code: booking.event.eventCode,
          name: booking.event.name,
          venue: booking.event.venue,
          startIso: booking.event.startsAt,
          image: '/images/event_concert_rahman.jpg',
        }
      : null,
  };
}

export async function apiRequest(path, { method = 'GET', body, token } = {}) {
  const headers = {};
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (res.status === 204) {
    return { ok: true, data: null };
  }

  const json = await res.json().catch(() => null);
  if (!res.ok) {
    const errMsg = json?.error?.message || `Request failed (${res.status})`;
    const errCode = json?.error?.code || 'REQUEST_FAILED';
    return { ok: false, status: res.status, code: errCode, error: errMsg };
  }

  return { ok: true, data: json?.data ?? null };
}
