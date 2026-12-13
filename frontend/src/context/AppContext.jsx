import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  CATEGORY_IMAGES,
  SEED_BOOKINGS,
  SEED_EVENTS,
  SEED_USERS,
} from '../data/seedData';
import {
  apiRequest,
  isApiEnabled,
  mapApiBookingToUi,
  mapApiEventToUi,
  mapApiUserToUi,
} from '../services/api';
import { hasEventStarted } from '../utils/eventUtils';

const STORAGE_KEYS = {
  users: 'showtime_v3_users',
  currentUserId: 'showtime_v3_current_user_id',
  events: 'showtime_v3_events',
  bookings: 'showtime_v3_bookings',
  token: 'showtime_v3_token',
  apiUser: 'showtime_v3_api_user',
  profiles: 'showtime_v3_profiles',
};

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    if (value === null || value === undefined) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, JSON.stringify(value));
    }
  } catch {
    // Ignore storage quota errors
  }
}

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [users, setUsers] = useState(() => readStorage(STORAGE_KEYS.users, SEED_USERS));
  const [currentUserId, setCurrentUserId] = useState(() =>
    readStorage(STORAGE_KEYS.currentUserId, isApiEnabled ? null : SEED_USERS[0].id)
  );
  const [token, setToken] = useState(() => readStorage(STORAGE_KEYS.token, null));
  const [apiUser, setApiUser] = useState(() => readStorage(STORAGE_KEYS.apiUser, null));
  const [profiles, setProfiles] = useState(() => readStorage(STORAGE_KEYS.profiles, {}));

  const [events, setEvents] = useState(() =>
    isApiEnabled ? [] : readStorage(STORAGE_KEYS.events, SEED_EVENTS)
  );
  const [bookings, setBookings] = useState(() =>
    isApiEnabled ? [] : readStorage(STORAGE_KEYS.bookings, SEED_BOOKINGS)
  );
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [toast, setToast] = useState(null);
  const syncedTokenRef = useRef(null);

  useEffect(() => {
    if (!isApiEnabled) writeStorage(STORAGE_KEYS.users, users);
  }, [users]);

  useEffect(() => {
    if (!isApiEnabled) writeStorage(STORAGE_KEYS.currentUserId, currentUserId);
  }, [currentUserId]);

  useEffect(() => {
    if (!isApiEnabled) writeStorage(STORAGE_KEYS.events, events);
  }, [events]);

  useEffect(() => {
    if (!isApiEnabled) writeStorage(STORAGE_KEYS.bookings, bookings);
  }, [bookings]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.token, token);
  }, [token]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.apiUser, apiUser);
  }, [apiUser]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.profiles, profiles);
  }, [profiles]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  async function refreshFromApi(authToken = token, userRole = apiUser?.role) {
    if (!isApiEnabled || !authToken) return;
    setIsLoadingData(true);
    try {
      const [evRes, bkgRes] = await Promise.all([
        apiRequest('/events', { token: authToken }),
        userRole === 'admin'
          ? Promise.resolve(null)
          : apiRequest('/bookings/me', { token: authToken }),
      ]);

      if (evRes.status === 401) {
        syncedTokenRef.current = null;
        setToken(null);
        setApiUser(null);
        return;
      }

      if (evRes.ok && Array.isArray(evRes.data)) {
        setEvents(evRes.data.map(mapApiEventToUi));
      }
      if (bkgRes?.ok && Array.isArray(bkgRes.data)) {
        setBookings(bkgRes.data.map(mapApiBookingToUi));
      }
    } finally {
      setIsLoadingData(false);
    }
  }

  useEffect(() => {
    if (!isApiEnabled || !token) return;
    if (syncedTokenRef.current === token) return;
    syncedTokenRef.current = token;
    refreshFromApi(token, apiUser?.role);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const currentUser = useMemo(() => {
    if (isApiEnabled) {
      if (!apiUser) return null;
      return { ...apiUser, ...(profiles[apiUser.id] || {}) };
    }
    return users.find((u) => u.id === currentUserId) || null;
  }, [users, currentUserId, apiUser, profiles]);

  function showToast(message, tone = 'success') {
    setToast({ id: Date.now(), message, tone });
  }

  async function login(email, password) {
    const normalized = (email || '').trim().toLowerCase();

    if (isApiEnabled) {
      const res = await apiRequest('/auth/login', {
        method: 'POST',
        body: { email: normalized, password },
      });
      if (!res.ok) return { ok: false, error: res.error };
      const mapped = mapApiUserToUi(res.data.user);
      // Mark token synced and trigger parallel background fetch without blocking navigation
      syncedTokenRef.current = res.data.token;
      setToken(res.data.token);
      setApiUser(mapped);
      void refreshFromApi(res.data.token, mapped.role);
      showToast(`Signed in as ${mapped.name}`);
      return { ok: true, user: mapped };
    }

    const user = users.find((u) => u.email.toLowerCase() === normalized);
    if (!user || user.password !== password) {
      return { ok: false, error: 'Invalid email or password.' };
    }
    setCurrentUserId(user.id);
    showToast(`Signed in as ${user.name}`);
    return { ok: true, user };
  }

  async function register({ name, email, password, role = 'user' }) {
    const cleanName = (name || '').trim();
    const normalizedEmail = (email || '').trim().toLowerCase();

    if (!cleanName) {
      return { ok: false, error: 'Full name is required.' };
    }
    if (!normalizedEmail || !normalizedEmail.includes('@')) {
      return { ok: false, error: 'Enter a valid email address.' };
    }
    if ((password || '').length < 8) {
      return { ok: false, error: 'Password must be at least 8 characters.' };
    }

    if (isApiEnabled) {
      const res = await apiRequest('/auth/register', {
        method: 'POST',
        body: { name: cleanName, email: normalizedEmail, password },
      });
      if (!res.ok) return { ok: false, error: res.error };
      const mapped = mapApiUserToUi(res.data.user);
      syncedTokenRef.current = res.data.token;
      setToken(res.data.token);
      setApiUser(mapped);
      void refreshFromApi(res.data.token, mapped.role);
      showToast(`Welcome to Showtime, ${mapped.name}!`);
      return { ok: true, user: mapped };
    }

    if (users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      return { ok: false, error: 'An account with this email already exists.' };
    }

    const newUser = {
      id: `usr_${Date.now()}`,
      name: cleanName,
      email: normalizedEmail,
      password,
      role: role === 'admin' ? 'admin' : 'user',
      phone: '',
      location: '',
      bio: '',
      favoriteCategories: [],
      joinedAt: new Date().toISOString().slice(0, 10),
    };

    setUsers((prev) => [...prev, newUser]);
    setCurrentUserId(newUser.id);
    showToast(`Welcome to Showtime, ${newUser.name}!`);
    return { ok: true, user: newUser };
  }

  function logout() {
    if (isApiEnabled) {
      syncedTokenRef.current = null;
      setToken(null);
      setApiUser(null);
      setEvents([]);
      setBookings([]);
    } else {
      setCurrentUserId(null);
    }
    showToast('You have been logged out.', 'info');
  }

  async function bookTickets(eventId, quantity) {
    if (!currentUser) {
      return { ok: false, error: 'Please sign in to book tickets.' };
    }
    const qty = Number(quantity);
    if (!Number.isInteger(qty) || qty < 1) {
      return { ok: false, error: 'Select at least 1 ticket to continue.' };
    }

    if (isApiEnabled) {
      const res = await apiRequest(`/events/${eventId}/book`, {
        method: 'POST',
        token,
        body: { tickets: qty },
      });
      if (!res.ok) return { ok: false, error: res.error };
      const mapped = mapApiBookingToUi(res.data);
      setEvents((prev) =>
        prev.map((e) =>
          e.id === eventId
            ? { ...e, availableSeats: Math.max(0, e.availableSeats - qty) }
            : e
        )
      );
      setBookings((prev) => [mapped, ...prev]);
      showToast(`Booked ${qty} ${qty === 1 ? 'ticket' : 'tickets'}`);
      return { ok: true, booking: mapped };
    }

    const target = events.find((e) => e.id === eventId);
    if (!target) {
      return { ok: false, error: 'Event not found.' };
    }
    if (hasEventStarted(target)) {
      return { ok: false, error: 'This event has already started.' };
    }
    if (target.availableSeats <= 0) {
      return { ok: false, error: 'This event is sold out.' };
    }
    if (qty > target.availableSeats) {
      return {
        ok: false,
        error: `Only ${target.availableSeats} ${target.availableSeats === 1 ? 'seat' : 'seats'} available for this event.`,
      };
    }

    const booking = {
      id: `bkg_${Date.now()}`,
      bookingCode: `#ST-${Math.floor(10000 + Math.random() * 90000)}`,
      userId: currentUser.id,
      eventId: target.id,
      quantity: qty,
      totalPaid: qty * target.price,
      status: 'confirmed',
      bookedAt: new Date().toISOString(),
    };

    setEvents((prev) =>
      prev.map((e) =>
        e.id === target.id
          ? { ...e, availableSeats: Math.max(0, e.availableSeats - qty) }
          : e
      )
    );
    setBookings((prev) => [booking, ...prev]);
    showToast(`Booked ${qty} ${qty === 1 ? 'ticket' : 'tickets'} for ${target.name}`);
    return { ok: true, booking };
  }

  async function cancelBooking(bookingId) {
    if (!currentUser) return { ok: false, error: 'Please sign in.' };

    if (isApiEnabled) {
      const res = await apiRequest(`/bookings/${bookingId}/cancel`, {
        method: 'POST',
        token,
      });
      if (!res.ok) {
        showToast(res.error, 'error');
        return { ok: false, error: res.error };
      }
      const mapped = mapApiBookingToUi(res.data);
      setBookings((prev) => prev.map((b) => (b.id === bookingId ? mapped : b)));
      setEvents((prev) =>
        prev.map((e) =>
          e.id === mapped.eventId
            ? { ...e, availableSeats: e.availableSeats + mapped.quantity }
            : e
        )
      );
      showToast('Booking cancelled and seats released.', 'info');
      return { ok: true };
    }

    const booking = bookings.find(
      (b) => b.id === bookingId && b.userId === currentUser.id
    );
    if (!booking || booking.status !== 'confirmed') {
      return { ok: false, error: 'Booking cannot be cancelled.' };
    }
    const event = events.find((e) => e.id === booking.eventId);
    if (event && hasEventStarted(event)) {
      return { ok: false, error: 'Cannot cancel after the event has started.' };
    }

    setBookings((prev) =>
      prev.map((b) => (b.id === bookingId ? { ...b, status: 'cancelled' } : b))
    );
    if (event) {
      setEvents((prev) =>
        prev.map((e) =>
          e.id === event.id
            ? {
                ...e,
                availableSeats: Math.min(
                  e.totalSeats,
                  e.availableSeats + booking.quantity
                ),
              }
            : e
        )
      );
    }
    showToast('Booking cancelled and seats released.', 'info');
    return { ok: true };
  }

  async function addEvent(input) {
    if (currentUser?.role !== 'admin') {
      return { ok: false, error: 'Admin access required.' };
    }
    const code = (input.code || '').trim().toUpperCase();
    const name = (input.name || '').trim();
    const venue = (input.venue || '').trim();
    const price = Number(input.price);
    const totalSeats = Number(input.totalSeats);

    if (!code) return { ok: false, field: 'code', error: 'Event code is required.' };
    if (!name) return { ok: false, field: 'name', error: 'Event name is required.' };
    if (!venue) return { ok: false, field: 'venue', error: 'Venue is required.' };
    if (!input.startIso) return { ok: false, field: 'startIso', error: 'Date & time is required.' };
    if (!Number.isFinite(price) || price < 0) {
      return { ok: false, field: 'price', error: 'Enter a valid price.' };
    }
    if (!Number.isInteger(totalSeats) || totalSeats < 1) {
      return { ok: false, field: 'totalSeats', error: 'Total seats must be at least 1.' };
    }

    if (isApiEnabled) {
      const res = await apiRequest('/events', {
        method: 'POST',
        token,
        body: {
          eventCode: code,
          name,
          venue,
          category: (input.category || 'CONCERT').toUpperCase(),
          startsAt: new Date(input.startIso).toISOString(),
          ticketPrice: price,
          seatsAvailable: totalSeats,
        },
      });
      if (!res.ok) {
        return {
          ok: false,
          field: res.code === 'EVENT_CODE_EXISTS' ? 'code' : '',
          error: res.error,
        };
      }
      const mapped = mapApiEventToUi(res.data);
      setEvents((prev) =>
        [...prev, mapped].sort((a, b) => new Date(a.startIso) - new Date(b.startIso))
      );
      showToast(`Published "${name}"`);
      return { ok: true, event: mapped };
    }

    if (events.some((e) => e.code.toUpperCase() === code)) {
      return { ok: false, field: 'code', error: 'Code already in use' };
    }

    const newEvent = {
      id: `evt_${Date.now()}`,
      code,
      name,
      venue,
      category: input.category || 'Concert',
      startIso: new Date(input.startIso).toISOString(),
      price,
      availableSeats: totalSeats,
      totalSeats,
      image: input.image?.trim() || CATEGORY_IMAGES[input.category] || '/images/event_concert_rahman.jpg',
      featured: false,
      description: input.description?.trim() || '',
    };

    setEvents((prev) => [newEvent, ...prev]);
    showToast(`Published "${newEvent.name}"`);
    return { ok: true, event: newEvent };
  }

  async function updateEvent(eventId, updates) {
    if (currentUser?.role !== 'admin') {
      return { ok: false, error: 'Admin access required.' };
    }
    const code = (updates.code || '').trim().toUpperCase();
    const name = (updates.name || '').trim();
    const venue = (updates.venue || '').trim();
    const price = Number(updates.price);
    const totalSeats = Number(updates.totalSeats);

    if (!code) return { ok: false, field: 'code', error: 'Event code is required.' };
    if (!name) return { ok: false, field: 'name', error: 'Event name is required.' };
    if (!venue) return { ok: false, field: 'venue', error: 'Venue is required.' };
    if (!updates.startIso) return { ok: false, field: 'startIso', error: 'Date & time is required.' };
    if (!Number.isFinite(price) || price < 0) {
      return { ok: false, field: 'price', error: 'Enter a valid price.' };
    }
    if (!Number.isInteger(totalSeats) || totalSeats < 1) {
      return { ok: false, field: 'totalSeats', error: 'Total seats must be at least 1.' };
    }

    if (isApiEnabled) {
      const res = await apiRequest(`/events/${eventId}`, {
        method: 'PUT',
        token,
        body: {
          eventCode: code,
          name,
          venue,
          category: (updates.category || 'CONCERT').toUpperCase(),
          startsAt: new Date(updates.startIso).toISOString(),
          ticketPrice: price,
          seatsAvailable: totalSeats,
        },
      });
      if (!res.ok) {
        return {
          ok: false,
          field: res.code === 'EVENT_CODE_EXISTS' ? 'code' : '',
          error: res.error,
        };
      }
      const mapped = mapApiEventToUi(res.data);
      setEvents((prev) => prev.map((e) => (e.id === eventId ? mapped : e)));
      showToast(`Updated "${name}"`);
      return { ok: true };
    }

    const existing = events.find((e) => e.id === eventId);
    if (!existing) return { ok: false, error: 'Event not found.' };
    if (events.some((e) => e.id !== eventId && e.code.toUpperCase() === code)) {
      return { ok: false, field: 'code', error: 'Code already in use' };
    }

    const bookedCount = Math.max(0, existing.totalSeats - existing.availableSeats);
    const nextAvailable = Math.max(0, totalSeats - bookedCount);

    setEvents((prev) =>
      prev.map((e) =>
        e.id === eventId
          ? {
              ...e,
              code,
              name,
              venue,
              category: updates.category || e.category,
              startIso: new Date(updates.startIso).toISOString(),
              price,
              totalSeats,
              availableSeats: nextAvailable,
              image:
                updates.image?.trim() ||
                (updates.category !== e.category
                  ? CATEGORY_IMAGES[updates.category] || e.image
                  : e.image),
            }
          : e
      )
    );
    showToast(`Updated "${name}"`);
    return { ok: true };
  }

  async function deleteEvent(eventId) {
    if (currentUser?.role !== 'admin') {
      return { ok: false, error: 'Admin access required.' };
    }

    if (isApiEnabled) {
      const res = await apiRequest(`/events/${eventId}`, {
        method: 'DELETE',
        token,
      });
      if (!res.ok) {
        showToast(res.error, 'error');
        return { ok: false, error: res.error };
      }
      setEvents((prev) => prev.filter((e) => e.id !== eventId));
      showToast('Event deleted', 'info');
      return { ok: true };
    }

    const existing = events.find((e) => e.id === eventId);
    setEvents((prev) => prev.filter((e) => e.id !== eventId));
    setBookings((prev) =>
      prev.map((b) =>
        b.eventId === eventId && b.status === 'confirmed'
          ? { ...b, status: 'cancelled' }
          : b
      )
    );
    if (existing) showToast(`Deleted "${existing.name}"`, 'info');
    return { ok: true };
  }

  async function addSeats(eventId, additionalSeats) {
    if (currentUser?.role !== 'admin') {
      return { ok: false, error: 'Admin access required.' };
    }
    const count = Number(additionalSeats);
    if (!Number.isInteger(count) || count < 1) {
      return { ok: false, error: 'Enter at least 1 additional seat.' };
    }

    if (isApiEnabled) {
      const res = await apiRequest(`/events/${eventId}/add-seats`, {
        method: 'POST',
        token,
        body: { seats: count },
      });
      if (!res.ok) return { ok: false, error: res.error };
      const mapped = mapApiEventToUi(res.data);
      setEvents((prev) => prev.map((e) => (e.id === eventId ? mapped : e)));
      showToast(`Added ${count} seats`);
      return { ok: true };
    }

    const existing = events.find((e) => e.id === eventId);
    if (!existing) return { ok: false, error: 'Event not found.' };

    setEvents((prev) =>
      prev.map((e) =>
        e.id === eventId
          ? {
              ...e,
              availableSeats: e.availableSeats + count,
              totalSeats: e.totalSeats + count,
            }
          : e
      )
    );
    showToast(`Added ${count} seats to ${existing.name}`);
    return { ok: true };
  }

  function updateProfile({ name, phone, location, bio, favoriteCategories }) {
    if (!currentUser) {
      return { ok: false, error: 'Please sign in to update your profile.' };
    }

    const cleanName = (name || '').trim();
    const cleanPhone = (phone || '').trim();
    const cleanLocation = (location || '').trim();
    const cleanBio = (bio || '').trim();

    if (!cleanName) {
      return { ok: false, field: 'name', error: 'Full name is required.' };
    }
    if (cleanPhone && !/^[+\d\s()-]{7,20}$/.test(cleanPhone)) {
      return {
        ok: false,
        field: 'phone',
        error: 'Enter a valid phone number (7–20 digits/symbols).',
      };
    }

    const profilePatch = {
      name: cleanName,
      phone: cleanPhone,
      location: cleanLocation,
      bio: cleanBio,
      favoriteCategories: Array.isArray(favoriteCategories)
        ? favoriteCategories
        : currentUser.favoriteCategories || [],
    };

    if (isApiEnabled) {
      setProfiles((prev) => ({
        ...prev,
        [currentUser.id]: { ...(prev[currentUser.id] || {}), ...profilePatch },
      }));
    } else {
      setUsers((prev) =>
        prev.map((u) =>
          u.id === currentUser.id ? { ...u, ...profilePatch } : u
        )
      );
    }

    showToast('Profile updated successfully');
    return { ok: true };
  }

  function updatePassword({ currentPassword, newPassword }) {
    if (!currentUser) {
      return { ok: false, error: 'Please sign in.' };
    }
    if (isApiEnabled) {
      return {
        ok: false,
        field: 'currentPassword',
        error: 'Password updates are managed in standalone mode.',
      };
    }
    if (currentPassword !== currentUser.password) {
      return { ok: false, field: 'currentPassword', error: 'Current password is incorrect.' };
    }
    if (!newPassword || newPassword.length < 8) {
      return {
        ok: false,
        field: 'newPassword',
        error: 'New password must be at least 8 characters.',
      };
    }

    setUsers((prev) =>
      prev.map((u) =>
        u.id === currentUser.id ? { ...u, password: newPassword } : u
      )
    );
    showToast('Password updated successfully');
    return { ok: true };
  }

  function resetDemoData() {
    setUsers(SEED_USERS);
    setCurrentUserId(SEED_USERS[0].id);
    setEvents(SEED_EVENTS);
    setBookings(SEED_BOOKINGS);
    showToast('Demo data reset to defaults.', 'info');
  }

  const value = {
    users,
    currentUser,
    events,
    bookings,
    isApiEnabled,
    isLoadingData,
    toast,
    dismissToast: () => setToast(null),
    login,
    register,
    logout,
    updateProfile,
    updatePassword,
    bookTickets,
    cancelBooking,
    addEvent,
    updateEvent,
    deleteEvent,
    addSeats,
    resetDemoData,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
