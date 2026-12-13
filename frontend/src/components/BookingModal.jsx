import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import {
  CATEGORY_ICONS,
  formatEventDateTime,
  formatINR,
} from '../utils/eventUtils';

export default function BookingModal({ event, onClose }) {
  const { currentUser, bookTickets } = useApp();
  const navigate = useNavigate();

  const [qty, setQty] = useState(1);
  const [error, setError] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setQty(1);
    setError('');
    setConfirmedBooking(null);
    setSubmitting(false);
  }, [event?.id]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  if (!event) return null;

  const maxSeats = event.availableSeats;
  const icon = CATEGORY_ICONS[event.category] || 'confirmation_number';
  const liveTotal = Math.max(0, qty) * event.price;

  const validateQty = (next) => {
    if (next < 1) {
      setError('Select at least 1 ticket to continue.');
    } else if (next > maxSeats) {
      setError(
        `Only ${maxSeats} ${maxSeats === 1 ? 'seat' : 'seats'} available for this event.`
      );
    } else {
      setError('');
    }
  };

  const handleQtyChange = (next) => {
    const clamped = Math.max(0, Number.isNaN(next) ? 0 : next);
    setQty(clamped);
    validateQty(clamped);
  };

  const handleConfirm = async () => {
    if (submitting) return;
    if (!currentUser) {
      onClose();
      navigate('/login');
      return;
    }
    if (qty < 1 || qty > maxSeats) {
      validateQty(qty);
      return;
    }
    setSubmitting(true);
    try {
      const res = await bookTickets(event.id, qty);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setConfirmedBooking(res.booking);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-6 bg-midnight/80 backdrop-blur-md overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-modal-title"
        className="relative w-full max-w-4xl my-auto"
      >
        {/* Confetti accents on success */}
        {confirmedBooking && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-6 z-20 overflow-hidden hidden md:block"
          >
            <span className="absolute top-6 left-12 w-3 h-3 rounded-full bg-coral rotate-12" />
            <span className="absolute top-12 right-20 w-3 h-1.5 rounded-sm bg-magenta -rotate-45" />
            <span className="absolute top-4 left-1/3 w-2.5 h-2.5 rounded-full bg-amber" />
            <span className="absolute top-16 left-2/3 w-3 h-1.5 rounded-sm bg-success rotate-45" />
            <span className="absolute bottom-12 left-16 w-2.5 h-2.5 rounded-full bg-violet-glow" />
            <span className="absolute bottom-8 right-24 w-3 h-1.5 rounded-sm bg-coral -rotate-12" />
            <span className="absolute top-1/2 left-4 w-2 h-2 rounded-full bg-success" />
            <span className="absolute top-1/3 right-6 w-2.5 h-2.5 rounded-full bg-amber" />
          </div>
        )}

        {!confirmedBooking ? (
          <div className="relative grid grid-cols-1 md:grid-cols-12 rounded-t-xl md:rounded-xl overflow-hidden bg-dark-surface/95 backdrop-blur-xl border border-white/15 shadow-2xl">
            {/* Left Main Ticket Body */}
            <div className="md:col-span-8 p-6 md:p-8 flex flex-col justify-between gap-6">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-dark-surface-container border border-white/15 text-text-primary font-label text-label-md">
                    <span
                      className="material-symbols-outlined text-sm text-coral"
                      aria-hidden="true"
                    >
                      {icon}
                    </span>
                    <span>{event.category}</span>
                  </span>
                  <span className="px-2.5 py-1 rounded-sm bg-dark-surface-container border border-white/15 text-text-muted font-mono text-mono-sm">
                    {event.code}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close modal"
                  className="w-9 h-9 rounded-full bg-dark-surface-container border border-white/10 flex items-center justify-center text-text-muted hover:text-text-primary transition-colors"
                >
                  <span className="material-symbols-outlined text-lg" aria-hidden="true">
                    close
                  </span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
                <img
                  src={event.image}
                  alt={event.name}
                  className="sm:col-span-5 h-40 sm:h-44 w-full object-cover rounded-lg border border-white/10"
                />
                <div className="sm:col-span-7 flex flex-col gap-2.5">
                  <h2
                    id="booking-modal-title"
                    className="font-headline text-headline-md md:text-headline-lg text-text-primary text-balance"
                  >
                    {event.name}
                  </h2>
                  <div className="flex items-center gap-2 text-text-muted">
                    <span
                      className="material-symbols-outlined text-base text-coral shrink-0"
                      aria-hidden="true"
                    >
                      location_on
                    </span>
                    <span className="text-body-md">{event.venue}</span>
                  </div>
                  <div className="flex items-center gap-2 text-text-muted tabular-nums">
                    <span
                      className="material-symbols-outlined text-base text-coral shrink-0"
                      aria-hidden="true"
                    >
                      calendar_today
                    </span>
                    <span className="text-body-md">
                      {formatEventDateTime(event.startIso)}
                    </span>
                  </div>
                  <div className="pt-1 flex flex-wrap items-center gap-3">
                    {event.availableSeats <= 10 ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber text-midnight font-label text-label-md">
                        <span
                          className="material-symbols-outlined text-sm"
                          aria-hidden="true"
                        >
                          local_fire_department
                        </span>
                        <span>Only {event.availableSeats} left</span>
                      </span>
                    ) : (
                      <span className="px-3 py-1 rounded-full bg-dark-surface-container border border-white/15 text-text-primary font-label text-label-md tabular-nums">
                        {event.availableSeats} seats left
                      </span>
                    )}
                    <span className="text-text-muted tabular-nums text-body-sm">
                      {formatINR(event.price)} per pass
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-white/10 flex items-center justify-between text-text-muted text-body-sm">
                <span>Instant digital pass · General Admission</span>
                <span className="font-mono text-mono-sm">
                  {event.code}
                </span>
              </div>
            </div>

            {/* Vertical / Horizontal Perforated Tear Line & Stub */}
            <div className="md:col-span-4 relative bg-dark-surface-container/90 border-t-2 md:border-t-0 md:border-l-2 border-dashed border-white/15 p-6 md:p-8 flex flex-col justify-between gap-6">
              <div className="hidden md:block w-7 h-7 rounded-full bg-midnight border border-white/10 absolute -top-3.5 -left-3.5" />
              <div className="hidden md:block w-7 h-7 rounded-full bg-midnight border border-white/10 absolute -bottom-3.5 -left-3.5" />

              <div className="flex flex-col gap-4">
                <label
                  htmlFor="booking-qty-input"
                  className="text-text-muted font-label text-label-md"
                >
                  Select tickets
                </label>

                <div className="flex items-center justify-between p-2 rounded-lg bg-dark-surface border border-white/15">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    onClick={() => handleQtyChange(qty - 1)}
                    className="w-10 h-10 rounded-full bg-dark-surface-container text-text-primary hover:bg-dark-surface-container-high flex items-center justify-center transition-colors"
                  >
                    <span className="material-symbols-outlined text-lg" aria-hidden="true">
                      remove
                    </span>
                  </button>

                  <input
                    id="booking-qty-input"
                    type="number"
                    min="1"
                    max={maxSeats}
                    value={qty}
                    onChange={(e) => handleQtyChange(parseInt(e.target.value, 10))}
                    className="w-16 text-center bg-transparent border-0 font-headline text-headline-md text-text-primary tabular-nums focus:outline-none focus:ring-0"
                  />

                  <button
                    type="button"
                    aria-label="Increase quantity"
                    onClick={() => handleQtyChange(qty + 1)}
                    className="w-10 h-10 rounded-full bg-dark-surface-container text-text-primary hover:bg-dark-surface-container-high flex items-center justify-center transition-colors"
                  >
                    <span className="material-symbols-outlined text-lg" aria-hidden="true">
                      add
                    </span>
                  </button>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 p-3 rounded bg-danger/15 border border-danger/40 text-text-primary"
                  >
                    <span
                      className="material-symbols-outlined text-base text-danger shrink-0 mt-0.5"
                      aria-hidden="true"
                    >
                      error
                    </span>
                    <span className="text-body-sm">{error}</span>
                  </div>
                )}

                {!currentUser && (
                  <p className="text-body-sm text-amber">
                    Sign in required to complete booking. Clicking confirm will take you to Sign in.
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between border-t border-white/10 pt-4">
                  <span className="text-text-muted text-body-md">Live total</span>
                  <span className="font-headline text-headline-lg text-text-primary tabular-nums">
                    {formatINR(liveTotal)}
                  </span>
                </div>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleConfirm}
                  className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-gradient-to-r from-coral to-magenta text-midnight font-label text-label-lg shadow-lg shadow-coral/25 hover:brightness-110 active:scale-95 transition-transform duration-state-change disabled:opacity-60 disabled:cursor-wait"
                >
                  <span className="material-symbols-outlined text-lg" aria-hidden="true">
                    confirmation_number
                  </span>
                  <span>
                    {submitting
                      ? 'Confirming…'
                      : currentUser
                        ? 'Confirm booking'
                        : 'Sign in to book'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* Confirmed Collectible Ticket Stub View */
          <div className="relative grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch p-4 md:p-0">
            <div className="md:col-span-8 p-6 md:p-8 rounded-xl bg-dark-surface/95 backdrop-blur-xl border border-success/40 shadow-2xl flex flex-col justify-between gap-6">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-success text-midnight font-label text-label-md">
                  <span className="material-symbols-outlined text-base" aria-hidden="true">
                    check_circle
                  </span>
                  <span>Booking confirmed</span>
                </span>
                <span className="font-mono text-mono-sm text-text-muted">
                  {event.code}
                </span>
              </div>

              <div className="flex flex-col gap-2">
                <h2
                  id="booking-modal-title"
                  className="font-headline text-headline-md md:text-headline-lg text-text-primary"
                >
                  You&apos;re going to {event.name}
                </h2>
                <p className="text-text-muted text-body-md">
                  {event.venue} · {formatEventDateTime(event.startIso)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                {currentUser?.role !== 'admin' && (
                  <Link
                    to="/bookings"
                    onClick={onClose}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-coral to-magenta text-midnight font-label text-label-lg hover:brightness-110"
                  >
                    View in My Bookings
                  </Link>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-3 rounded-full bg-dark-surface-container border border-white/15 text-text-primary font-label text-label-lg hover:bg-dark-surface-container-high"
                >
                  Back to Events
                </button>
              </div>
            </div>

            <div className="md:col-span-4 p-7 rounded-xl bg-dark-surface-container/95 border-2 border-dashed border-success/50 shadow-2xl md:rotate-2 flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between">
                <span className="text-text-muted font-label text-label-sm">ADMIT</span>
                <span className="font-mono text-mono-sm text-success">
                  {confirmedBooking.bookingCode}
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="font-headline text-display-lg text-text-primary tabular-nums">
                  {confirmedBooking.quantity}×
                </span>
                <span className="text-text-muted text-body-md">General Admission</span>
              </div>
              <div className="pt-4 border-t border-dashed border-white/15 flex items-baseline justify-between">
                <span className="text-text-muted text-body-sm">Total paid</span>
                <span className="font-headline text-headline-md text-text-primary tabular-nums">
                  {formatINR(confirmedBooking.totalPaid)}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

