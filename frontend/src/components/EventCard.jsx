import {
  CATEGORY_ICONS,
  formatEventDateTime,
  formatINR,
  formatTimeOnly,
  hasEventStarted,
  isEventSoldOut,
} from '../utils/eventUtils';

export default function EventCard({ event, onBook }) {
  const soldOut = isEventSoldOut(event);
  const started = hasEventStarted(event);
  const disabled = soldOut || started;
  const lowSeats = !soldOut && !started && event.availableSeats <= 10;
  const icon = CATEGORY_ICONS[event.category] || 'confirmation_number';

  return (
    <article
      className={`event-card group relative flex flex-col h-full backdrop-blur-xl border border-white/10 rounded-lg overflow-hidden transition-colors duration-state-change ${
        started
          ? 'bg-dark-surface-container/70 opacity-85'
          : soldOut
            ? 'bg-dark-surface-container/80'
            : 'bg-dark-surface-container/90 hover:border-coral/50 hover:shadow-xl hover:shadow-coral/15'
      }`}
    >
      {/* Poster Image */}
      <div className="relative h-44 sm:h-48 overflow-hidden bg-dark-surface-container-high">
        <img
          src={event.image}
          alt={event.name}
          className={`w-full h-full object-cover transition-transform duration-surface-enter ${
            soldOut
              ? 'grayscale opacity-60'
              : !started
                ? 'group-hover:scale-105'
                : ''
          }`}
        />

        {soldOut ? (
          <div className="absolute inset-0 bg-midnight/60 flex items-center justify-center">
            <span className="px-5 py-2 rounded-sm border-2 border-danger bg-midnight/95 text-danger font-headline text-headline-sm tracking-widest -rotate-6">
              SOLD OUT
            </span>
          </div>
        ) : (
          <div className="absolute inset-0 bg-gradient-to-t from-dark-surface-container/85 via-transparent to-transparent" />
        )}

        <div className="absolute top-3 left-3">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-dark-surface/85 backdrop-blur-md border border-white/15 font-label text-label-md ${
              soldOut ? 'text-text-muted' : 'text-text-primary'
            }`}
          >
            <span
              className={`material-symbols-outlined text-sm ${
                soldOut ? 'text-text-muted' : 'text-coral'
              }`}
              aria-hidden="true"
            >
              {icon}
            </span>
            <span>{event.category}</span>
          </span>
        </div>

        <div className="absolute top-3 right-3">
          <span
            className={`px-2.5 py-1 rounded-sm bg-dark-surface/85 backdrop-blur-md border border-white/15 font-mono text-mono-sm ${
              soldOut ? 'text-text-muted' : 'text-text-primary'
            }`}
          >
            {event.code}
          </span>
        </div>
      </div>

      {/* Main Details */}
      <div className="p-5 flex-1 flex flex-col gap-2.5">
        <h3
          className={`font-headline text-headline-sm ${
            soldOut ? 'text-text-muted' : 'text-text-primary'
          }`}
        >
          {event.name}
        </h3>

        <div className="flex items-center gap-1.5 text-text-muted">
          <span className="material-symbols-outlined text-base shrink-0" aria-hidden="true">
            location_on
          </span>
          <span className="text-body-md">{event.venue}</span>
        </div>

        <div className="flex items-center gap-1.5 text-text-muted tabular-nums">
          <span className="material-symbols-outlined text-base shrink-0" aria-hidden="true">
            {started ? 'schedule' : 'calendar_today'}
          </span>
          <span className="text-body-md">
            {started
              ? `In progress · Started ${formatTimeOnly(event.startIso)}`
              : formatEventDateTime(event.startIso)}
          </span>
        </div>
      </div>

      {/* Perforated Tear Line */}
      <div className="relative flex items-center px-5">
        <div className="w-5 h-5 rounded-full bg-midnight border-r border-white/10 -ml-7 shrink-0" />
        <div className="flex-1 border-t-2 border-dashed border-white/15 mx-2" />
        <div className="w-5 h-5 rounded-full bg-midnight border-l border-white/10 -mr-7 shrink-0" />
      </div>

      {/* Ticket Footer */}
      <footer className="p-5 pt-4 flex items-center justify-between gap-4 bg-dark-surface/60">
        <div className="flex flex-col gap-1">
          <span
            className={`font-headline text-headline-md tabular-nums ${
              disabled ? 'text-text-muted' : 'text-text-primary'
            }`}
          >
            {formatINR(event.price)}
          </span>
          {started ? (
            <span className="text-text-muted text-body-sm">Doors closed</span>
          ) : soldOut ? (
            <span className="text-danger text-body-sm tabular-nums">0 seats left</span>
          ) : lowSeats ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber text-midnight font-label text-label-sm w-fit">
              <span className="material-symbols-outlined text-sm" aria-hidden="true">
                local_fire_department
              </span>
              <span>Only {event.availableSeats} left</span>
            </span>
          ) : (
            <span className="text-text-muted text-body-sm tabular-nums">
              {event.availableSeats} seats left
            </span>
          )}
        </div>

        <button
          type="button"
          disabled={disabled}
          onClick={() => onBook(event)}
          className={
            disabled
              ? 'inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-dark-surface-container-high border border-white/10 text-text-muted font-label text-label-lg cursor-not-allowed'
              : 'inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-gradient-to-r from-coral to-magenta text-midnight font-label text-label-lg hover:brightness-110 active:scale-95 transition-transform duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral'
          }
        >
          <span>{soldOut ? 'Sold out' : started ? 'Started' : 'Book'}</span>
        </button>
      </footer>
    </article>
  );
}

