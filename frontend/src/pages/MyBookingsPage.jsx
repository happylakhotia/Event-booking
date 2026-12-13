import { useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { useApp } from '../context/AppContext';
import {
  canCancelBooking,
  formatEventDateTime,
  formatINR,
  formatShortDate,
  hasEventStarted,
} from '../utils/eventUtils';

export default function MyBookingsPage() {
  const { currentUser, bookings, events, cancelBooking } = useApp();
  const [filter, setFilter] = useState('all');
  const [pendingCancel, setPendingCancel] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const userBookings = useMemo(() => {
    if (!currentUser) return [];
    return bookings
      .filter((b) => b.userId === currentUser.id)
      .map((b) => ({
        ...b,
        event: events.find((e) => e.id === b.eventId) || b.eventSnapshot || null,
      }))
      .sort((a, b) => new Date(b.bookedAt) - new Date(a.bookedAt));
  }, [bookings, events, currentUser]);

  const counts = useMemo(() => {
    return {
      all: userBookings.length,
      confirmed: userBookings.filter((b) => b.status === 'confirmed').length,
      cancelled: userBookings.filter((b) => b.status === 'cancelled').length,
    };
  }, [userBookings]);

  const visibleBookings = useMemo(() => {
    if (filter === 'all') return userBookings;
    return userBookings.filter((b) => b.status === filter);
  }, [userBookings, filter]);

  const handleConfirmCancel = async () => {
    if (!pendingCancel || submitting) return;
    setSubmitting(true);
    try {
      await cancelBooking(pendingCancel.id);
      setPendingCancel(null);
    } finally {
      setSubmitting(false);
    }
  };

  if (currentUser?.role === 'admin') {
    return <Navigate to="/admin" replace />;
  }

  return (
    <div className="min-h-screen relative overflow-x-hidden pb-24 md:pb-16">
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -top-32 -left-24 w-96 h-96 rounded-full bg-coral/15 blur-3xl" />
        <div className="absolute top-1/3 -right-24 w-96 h-96 rounded-full bg-violet-glow/15 blur-3xl" />
      </div>

      <Navbar />

      <main className="relative z-10 mx-auto max-w-6xl px-4 md:px-6 pt-6 md:pt-10">
        {!currentUser ? (
          <section className="rounded-xl bg-dark-surface/80 backdrop-blur-xl border border-white/10 p-10 md:p-16 text-center flex flex-col items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-dark-surface-container border border-white/15 flex items-center justify-center text-coral">
              <span className="material-symbols-outlined text-3xl" aria-hidden="true">
                lock
              </span>
            </div>
            <h1 className="font-headline text-headline-md text-text-primary">
              Sign in to view your bookings
            </h1>
            <p className="text-text-muted max-w-md text-body-md">
              Access your collectible ticket stubs, upcoming event passes, and cancellation options.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 mt-2">
              <Link
                to="/login"
                className="px-6 py-3 rounded-full bg-gradient-to-r from-coral to-magenta text-midnight font-label text-label-lg"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className="px-6 py-3 rounded-full bg-dark-surface-container border border-white/15 text-text-primary font-label text-label-lg"
              >
                Create account
              </Link>
            </div>
          </section>
        ) : (
          <>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 md:mb-8">
              <div>
                <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-text-primary">
                  My Bookings
                </h1>
                <p className="text-text-muted mt-1 text-body-sm md:text-body-md">
                  Your collectible opening-night stubs and reservation history.
                </p>
              </div>

              {userBookings.length > 0 && (
                <div className="inline-flex items-center gap-1.5 p-1 rounded-full bg-dark-surface-container border border-white/10 w-fit">
                  {[
                    { id: 'all', label: `All (${counts.all})` },
                    { id: 'confirmed', label: `Confirmed (${counts.confirmed})` },
                    { id: 'cancelled', label: `Cancelled (${counts.cancelled})` },
                  ].map((tab) => {
                    const active = filter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setFilter(tab.id)}
                        className={
                          active
                            ? 'px-3.5 md:px-4 py-1.5 rounded-full bg-gradient-to-r from-coral to-magenta text-midnight font-label text-label-md'
                            : 'px-3.5 md:px-4 py-1.5 rounded-full text-text-muted hover:text-text-primary font-label text-label-md'
                        }
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {visibleBookings.length > 0 ? (
              <section aria-label="Booked tickets" className="flex flex-col gap-5">
                {visibleBookings.map((booking) => {
                  const event = booking.event;
                  const isCancelled = booking.status === 'cancelled';
                  const started = event ? hasEventStarted(event) : false;
                  const cancellable = canCancelBooking(booking, event);

                  return (
                    <article
                      key={booking.id}
                      className={`relative grid grid-cols-1 md:grid-cols-12 rounded-lg md:rounded-xl overflow-hidden backdrop-blur-xl border border-white/10 transition-colors duration-state-change ${
                        isCancelled
                          ? 'bg-dark-surface-container/80'
                          : 'bg-dark-surface-container/90 hover:border-coral/40'
                      }`}
                    >
                      {/* Main Ticket Info */}
                      <div className="md:col-span-9 p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6">
                        {event && (
                          <img
                            src={event.image}
                            alt={event.name}
                            className={`hidden sm:block w-36 md:w-40 h-28 object-cover rounded-lg border border-white/10 shrink-0 ${
                              isCancelled ? 'grayscale opacity-60' : ''
                            }`}
                          />
                        )}

                        <div className="flex flex-col gap-2 flex-1">
                          <div className="flex items-center justify-between sm:justify-start gap-3 flex-wrap">
                            {isCancelled ? (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-danger text-midnight font-label text-label-sm md:text-label-md">
                                <span
                                  className="material-symbols-outlined text-sm"
                                  aria-hidden="true"
                                >
                                  cancel
                                </span>
                                <span>Cancelled</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-success text-midnight font-label text-label-sm md:text-label-md">
                                <span
                                  className="material-symbols-outlined text-sm"
                                  aria-hidden="true"
                                >
                                  check_circle
                                </span>
                                <span>Confirmed</span>
                              </span>
                            )}
                            <span className="font-mono text-mono-sm text-text-muted">
                              {event ? `${event.code} · ` : ''}
                              {booking.bookingCode}
                            </span>
                          </div>

                          <h2
                            className={`font-headline text-headline-sm md:text-headline-md ${
                              isCancelled ? 'text-text-muted' : 'text-text-primary'
                            }`}
                          >
                            {event ? event.name : 'Removed Event'}
                          </h2>

                          {event && (
                            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-text-muted">
                              <span className="inline-flex items-center gap-1.5 text-body-sm md:text-body-md">
                                <span
                                  className={`material-symbols-outlined text-base ${
                                    isCancelled ? '' : 'text-coral'
                                  }`}
                                  aria-hidden="true"
                                >
                                  location_on
                                </span>
                                {event.venue}
                              </span>
                              <span className="inline-flex items-center gap-1.5 tabular-nums text-body-sm md:text-body-md">
                                <span
                                  className={`material-symbols-outlined text-base ${
                                    isCancelled ? '' : 'text-coral'
                                  }`}
                                  aria-hidden="true"
                                >
                                  calendar_today
                                </span>
                                {formatEventDateTime(event.startIso)}
                              </span>
                            </div>
                          )}

                          <span className="text-text-muted tabular-nums text-body-sm">
                            Booked on {formatShortDate(booking.bookedAt)}
                          </span>
                        </div>
                      </div>

                      {/* Perforated Mobile Divider */}
                      <div className="md:hidden relative flex items-center px-4">
                        <div className="w-4 h-4 rounded-full bg-midnight border-r border-white/10 -ml-6" />
                        <div className="flex-1 border-t-2 border-dashed border-white/15 mx-2" />
                        <div className="w-4 h-4 rounded-full bg-midnight border-l border-white/10 -mr-6" />
                      </div>

                      {/* Ticket Stub Footer / Right Column */}
                      <div
                        className={`md:col-span-3 relative md:border-l-2 border-dashed border-white/15 p-4 sm:p-6 flex md:flex-col justify-between items-center md:items-end gap-4 ${
                          isCancelled ? 'bg-dark-surface/40' : 'bg-dark-surface/70'
                        }`}
                      >
                        <div className="hidden md:block w-6 h-6 rounded-full bg-midnight border border-white/10 absolute -top-3 -left-3" />
                        <div className="hidden md:block w-6 h-6 rounded-full bg-midnight border border-white/10 absolute -bottom-3 -left-3" />

                        <div className="text-left md:text-right">
                          <span className="text-text-muted block text-body-sm">
                            {booking.quantity}{' '}
                            {booking.quantity === 1 ? 'ticket' : 'tickets'} ·{' '}
                            {isCancelled ? 'Refunded' : 'Total paid'}
                          </span>
                          <span
                            className={`font-headline text-headline-md tabular-nums ${
                              isCancelled ? 'text-text-muted' : 'text-text-primary'
                            }`}
                          >
                            {formatINR(booking.totalPaid)}
                          </span>
                        </div>

                        {cancellable ? (
                          <button
                            type="button"
                            onClick={() =>
                              setPendingCancel({
                                id: booking.id,
                                eventName: event?.name || 'this event',
                              })
                            }
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-dark-surface-container border border-danger/40 text-danger hover:bg-danger hover:text-midnight transition-colors duration-state-change font-label text-label-md"
                          >
                            Cancel booking
                          </button>
                        ) : (
                          <span className="text-text-muted font-label text-body-sm text-right">
                            {started && !isCancelled
                              ? 'Event started'
                              : 'No action available'}
                          </span>
                        )}
                      </div>
                    </article>
                  );
                })}
              </section>
            ) : (
              /* Empty State */
              <section
                aria-label="No bookings"
                className="rounded-xl bg-dark-surface/80 backdrop-blur-xl border border-white/10 p-12 md:p-16 text-center flex flex-col items-center gap-4"
              >
                <div className="w-16 h-16 rounded-full bg-dark-surface-container border border-white/15 flex items-center justify-center text-coral">
                  <span className="material-symbols-outlined text-3xl" aria-hidden="true">
                    confirmation_number
                  </span>
                </div>
                <h2 className="font-headline text-headline-md text-text-primary">
                  {userBookings.length === 0
                    ? 'No tickets booked yet'
                    : `No ${filter} bookings`}
                </h2>
                <p className="text-text-muted max-w-md text-body-md">
                  {userBookings.length === 0
                    ? 'Your opening night stubs will appear here as soon as you reserve seats for an upcoming event.'
                    : 'Switch filters or browse upcoming events to book new seats.'}
                </p>
                <Link
                  to="/"
                  className="mt-2 inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-coral to-magenta text-midnight font-label text-label-lg hover:brightness-110"
                >
                  Explore events
                </Link>
              </section>
            )}
          </>
        )}
      </main>

      {/* Cancel Confirmation Modal */}
      {pendingCancel && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-midnight/80 backdrop-blur-md"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPendingCancel(null);
          }}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="cancel-modal-title"
            className="w-full max-w-md rounded-xl bg-dark-surface/95 border border-white/15 p-7 shadow-2xl flex flex-col gap-5"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="w-11 h-11 rounded-full bg-danger/15 border border-danger/40 flex items-center justify-center text-danger shrink-0">
                <span className="material-symbols-outlined text-xl" aria-hidden="true">
                  warning
                </span>
              </div>
              <button
                type="button"
                onClick={() => setPendingCancel(null)}
                aria-label="Close confirmation"
                className="w-8 h-8 rounded-full bg-dark-surface-container flex items-center justify-center text-text-muted hover:text-text-primary"
              >
                <span className="material-symbols-outlined text-lg" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            <div>
              <h2
                id="cancel-modal-title"
                className="font-headline text-headline-sm text-text-primary"
              >
                Cancel this booking?
              </h2>
              <p className="text-text-muted mt-1.5 text-body-md">
                Your seats for {pendingCancel.eventName} will be released immediately.
              </p>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setPendingCancel(null)}
                className="px-5 py-2.5 rounded-full bg-dark-surface-container border border-white/15 text-text-primary font-label text-label-lg hover:bg-dark-surface-container-high"
              >
                Keep tickets
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmCancel}
                className="px-5 py-2.5 rounded-full bg-danger text-midnight font-label text-label-lg hover:brightness-110 disabled:opacity-60 disabled:cursor-wait"
              >
                {submitting ? 'Cancelling…' : 'Confirm cancellation'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

