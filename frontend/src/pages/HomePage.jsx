import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import BookingModal from '../components/BookingModal';
import EventCard from '../components/EventCard';
import Navbar from '../components/Navbar';
import { useApp } from '../context/AppContext';
import { CATEGORIES } from '../data/seedData';
import {
  CATEGORY_ICONS,
  canBookEvent,
  formatEventDateTime,
} from '../utils/eventUtils';

export default function HomePage() {
  const { events, currentUser, isApiEnabled, isLoadingData } = useApp();

  const [activeCategory, setActiveCategory] = useState('All');
  const [nameQuery, setNameQuery] = useState('');
  const [venueQuery, setVenueQuery] = useState('');
  const [dateRange, setDateRange] = useState('');
  const [priceRange, setPriceRange] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [selectedEventId, setSelectedEventId] = useState(null);

  const featuredEvent = useMemo(() => {
    return (
      events.find((e) => e.featured && canBookEvent(e)) ||
      events.find((e) => canBookEvent(e)) ||
      events[0] ||
      null
    );
  }, [events]);

  const selectedEvent = useMemo(
    () => events.find((e) => e.id === selectedEventId) || null,
    [events, selectedEventId]
  );

  const filteredEvents = useMemo(() => {
    const cleanName = nameQuery.trim().toLowerCase();
    const cleanVenue = venueQuery.trim().toLowerCase();

    return events.filter((event) => {
      if (activeCategory !== 'All' && event.category !== activeCategory) {
        return false;
      }

      if (cleanName) {
        const matchesName =
          event.name.toLowerCase().includes(cleanName) ||
          event.code.toLowerCase().includes(cleanName);
        if (!matchesName) return false;
      }

      if (cleanVenue && !event.venue.toLowerCase().includes(cleanVenue)) {
        return false;
      }

      if (dateRange) {
        const d = new Date(event.startIso);
        const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        if (dateRange === 'apr-may' && ym !== '2027-04' && ym !== '2027-05') {
          return false;
        }
        if (dateRange === 'jun-jul' && ym !== '2027-06' && ym !== '2027-07') {
          return false;
        }
        if (dateRange === 'this-month' && ym !== '2026-12') {
          return false;
        }
      }

      if (priceRange === 'under2000' && event.price >= 2000) {
        return false;
      }
      if (priceRange === '2000plus' && event.price < 2000) {
        return false;
      }

      if (statusFilter === 'available' && !canBookEvent(event)) {
        return false;
      }

      return true;
    });
  }, [events, activeCategory, nameQuery, venueQuery, dateRange, priceRange, statusFilter]);

  const clearFilters = () => {
    setActiveCategory('All');
    setNameQuery('');
    setVenueQuery('');
    setDateRange('');
    setPriceRange('');
    setStatusFilter('all');
  };

  const hasActiveFilters =
    activeCategory !== 'All' ||
    nameQuery.trim() !== '' ||
    venueQuery.trim() !== '' ||
    dateRange !== '' ||
    priceRange !== '' ||
    statusFilter !== 'all';

  return (
    <div className="min-h-screen relative overflow-x-hidden pb-24 md:pb-16">
      {/* Ambient Stage Spotlight Glows */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -top-32 -left-24 w-96 h-96 rounded-full bg-coral/15 blur-3xl" />
        <div className="absolute top-1/3 -right-24 w-96 h-96 rounded-full bg-violet-glow/15 blur-3xl" />
      </div>

      <Navbar onOpenMobileFilters={() => setMobileFiltersOpen(true)} />

      <main className="relative z-10 mx-auto max-w-7xl px-4 md:px-6 pt-4 md:pt-6">
        {/* Hero Section */}
        <section
          aria-label="Featured event"
          className="relative rounded-lg md:rounded-xl overflow-hidden border border-white/10 bg-dark-surface-container"
        >
          <div className="relative min-h-[290px] md:min-h-[460px] flex items-end md:items-center">
            <img
              src="/images/hero_opening_night.jpg"
              alt="Opening night concert stage with coral and violet spotlights"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-midnight via-midnight/75 to-midnight/20 md:bg-gradient-to-r md:from-midnight md:via-midnight/85 md:to-midnight/25" />
            <div className="hidden md:block absolute inset-0 bg-gradient-to-t from-midnight/90 via-transparent to-transparent" />

            <div className="relative z-10 max-w-2xl p-5 md:p-12 md:pb-20 flex flex-col items-start gap-3 md:gap-5">
              <span className="inline-flex items-center gap-2 px-3 py-1 md:px-3.5 md:py-1.5 rounded-full bg-dark-surface/80 backdrop-blur-md border border-white/15 text-text-primary text-label-sm md:text-label-md font-label">
                <span
                  className="material-symbols-outlined text-sm md:text-base text-coral"
                  aria-hidden="true"
                >
                  auto_awesome
                </span>
                <span>Featured Opening Night · Mumbai</span>
              </span>

              <h1 className="font-headline text-display-lg-mobile md:text-display-lg text-text-primary text-balance">
                Your next great night starts here
              </h1>

              {featuredEvent && (
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-text-muted">
                  <div className="flex items-center gap-2">
                    <span
                      className="material-symbols-outlined text-base md:text-lg text-coral"
                      aria-hidden="true"
                    >
                      calendar_today
                    </span>
                    <span className="tabular-nums text-body-sm md:text-body-lg">
                      {formatEventDateTime(featuredEvent.startIso)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className="material-symbols-outlined text-base md:text-lg text-coral"
                      aria-hidden="true"
                    >
                      location_on
                    </span>
                    <span className="text-body-sm md:text-body-lg">
                      {featuredEvent.venue}
                    </span>
                  </div>
                </div>
              )}

              {featuredEvent && (
                <div className="pt-1 md:pt-2">
                  <button
                    type="button"
                    disabled={!canBookEvent(featuredEvent)}
                    onClick={() => setSelectedEventId(featuredEvent.id)}
                    className="inline-flex items-center justify-center gap-2.5 px-5 py-2.5 md:px-7 md:py-3.5 rounded-full bg-gradient-to-r from-coral to-magenta text-midnight font-label text-label-lg shadow-xl shadow-coral/30 hover:brightness-110 active:scale-95 transition-transform duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <span className="material-symbols-outlined text-lg md:text-xl" aria-hidden="true">
                      confirmation_number
                    </span>
                    <span>Book tickets</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Desktop & Tablet Overlapping Glass Search Bar */}
        <section
          aria-label="Search events"
          className="hidden md:block relative z-20 -mt-12 mx-auto max-w-6xl px-4"
        >
          <form
            onSubmit={(e) => e.preventDefault()}
            className="bg-dark-surface/85 backdrop-blur-xl border border-white/15 rounded-lg p-5 shadow-2xl grid grid-cols-12 gap-4 items-end"
          >
            <label className="col-span-6 lg:col-span-3 flex flex-col gap-1.5">
              <span className="text-text-muted font-label text-label-md">Event name</span>
              <div className="relative flex items-center">
                <span
                  className="material-symbols-outlined absolute left-3 text-text-muted text-lg"
                  aria-hidden="true"
                >
                  search
                </span>
                <input
                  type="text"
                  value={nameQuery}
                  onChange={(e) => setNameQuery(e.target.value)}
                  placeholder="Artist, match, or play"
                  className="w-full pl-9 pr-3 py-2.5 rounded bg-dark-surface-container/90 border border-white/15 text-text-primary text-body-md placeholder:text-text-muted focus:border-coral focus:ring-1 focus:ring-coral focus:outline-none"
                />
              </div>
            </label>

            <label className="col-span-6 lg:col-span-2 flex flex-col gap-1.5">
              <span className="text-text-muted font-label text-label-md">Venue</span>
              <div className="relative flex items-center">
                <span
                  className="material-symbols-outlined absolute left-3 text-text-muted text-lg"
                  aria-hidden="true"
                >
                  location_on
                </span>
                <input
                  type="text"
                  value={venueQuery}
                  onChange={(e) => setVenueQuery(e.target.value)}
                  placeholder="City or hall"
                  className="w-full pl-9 pr-3 py-2.5 rounded bg-dark-surface-container/90 border border-white/15 text-text-primary text-body-md placeholder:text-text-muted focus:border-coral focus:ring-1 focus:ring-coral focus:outline-none"
                />
              </div>
            </label>

            <label className="col-span-4 lg:col-span-2 flex flex-col gap-1.5">
              <span className="text-text-muted font-label text-label-md">Date range</span>
              <select
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
                className="w-full px-3 py-2.5 rounded bg-dark-surface-container/90 border border-white/15 text-text-primary text-body-md focus:border-coral focus:ring-1 focus:ring-coral focus:outline-none"
              >
                <option value="">All dates</option>
                <option value="this-month">Dec 2026</option>
                <option value="apr-may">Apr – May 2027</option>
                <option value="jun-jul">Jun – Jul 2027</option>
              </select>
            </label>

            <label className="col-span-4 lg:col-span-2 flex flex-col gap-1.5">
              <span className="text-text-muted font-label text-label-md">Price range</span>
              <select
                value={priceRange}
                onChange={(e) => setPriceRange(e.target.value)}
                className="w-full px-3 py-2.5 rounded bg-dark-surface-container/90 border border-white/15 text-text-primary text-body-md focus:border-coral focus:ring-1 focus:ring-coral focus:outline-none"
              >
                <option value="">Any price (₹)</option>
                <option value="under2000">Under ₹2,000</option>
                <option value="2000plus">₹2,000+</option>
              </select>
            </label>

            <div className="col-span-4 lg:col-span-3 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() =>
                  setStatusFilter((prev) => (prev === 'available' ? 'all' : 'available'))
                }
                aria-pressed={statusFilter === 'available'}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full font-label text-label-lg transition-colors duration-state-change ${
                  statusFilter === 'available'
                    ? 'bg-gradient-to-r from-coral to-magenta text-midnight'
                    : 'bg-dark-surface-container border border-white/15 text-text-primary hover:bg-dark-surface-container-high'
                }`}
              >
                <span>Available</span>
              </button>
              <button
                type="button"
                onClick={clearFilters}
                className="px-4 py-2.5 rounded-full bg-dark-surface-container border border-white/15 text-text-primary hover:bg-dark-surface-container-high transition-colors duration-state-change font-label text-label-lg"
              >
                Clear
              </button>
            </div>
          </form>
        </section>

        {/* Mobile Search & Filter Trigger Pill */}
        <div className="md:hidden mt-5">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="w-full flex items-center justify-between px-4 py-3 rounded-lg bg-dark-surface-container/90 backdrop-blur-md border border-white/15 text-text-muted"
          >
            <span className="flex items-center gap-2.5 truncate">
              <span className="material-symbols-outlined text-lg text-coral" aria-hidden="true">
                search
              </span>
              <span className="text-body-md truncate">
                {nameQuery || venueQuery
                  ? [nameQuery, venueQuery].filter(Boolean).join(' · ')
                  : 'Search events, venues, dates…'}
              </span>
            </span>
            <span className="material-symbols-outlined text-lg shrink-0" aria-hidden="true">
              tune
            </span>
          </button>
        </div>

        {/* Category Chips */}
        <section
          aria-label="Event categories"
          className="mt-5 md:mt-12 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 md:gap-3 overflow-x-auto no-scrollbar pb-1 sm:flex-wrap sm:overflow-visible">
            {CATEGORIES.map((category) => {
              const active = activeCategory === category;
              const icon = CATEGORY_ICONS[category] || 'auto_awesome';
              return (
                <button
                  key={category}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setActiveCategory(category)}
                  className={
                    active
                      ? 'shrink-0 inline-flex items-center gap-2 px-4 md:px-5 py-2 md:py-2.5 rounded-full bg-gradient-to-r from-coral to-magenta text-midnight font-label text-label-md shadow-md shadow-coral/20'
                      : 'shrink-0 inline-flex items-center gap-2 px-4 md:px-5 py-2 md:py-2.5 rounded-full bg-dark-surface-container/80 backdrop-blur-md border border-white/10 text-text-muted hover:text-text-primary hover:border-white/25 transition-colors duration-state-change font-label text-label-md'
                  }
                >
                  <span className="material-symbols-outlined text-base" aria-hidden="true">
                    {icon}
                  </span>
                  <span>{category}</span>
                </button>
              );
            })}
          </div>

          <span className="text-text-muted tabular-nums text-body-md shrink-0">
            Showing {filteredEvents.length}{' '}
            {filteredEvents.length === 1 ? 'event' : 'events'}
          </span>
        </section>

        {/* Upcoming Events Responsive Grid */}
        <section aria-label="Upcoming events" className="mt-6 md:mt-8">
          <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-text-primary mb-5 md:mb-6">
            Upcoming events
          </h2>

          {isApiEnabled && !currentUser ? (
            <div className="rounded-xl bg-dark-surface/80 backdrop-blur-xl border border-white/10 p-12 text-center flex flex-col items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-dark-surface-container border border-white/15 flex items-center justify-center text-coral">
                <span className="material-symbols-outlined text-2xl" aria-hidden="true">
                  lock
                </span>
              </div>
              <h3 className="font-headline text-headline-md text-text-primary">
                Sign in to browse live events
              </h3>
              <p className="text-text-muted text-body-md max-w-md">
                Sign in with your account or register to view upcoming events, check live seat availability, and book tickets.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 mt-1">
                <Link
                  to="/login"
                  className="px-6 py-2.5 rounded-full bg-gradient-to-r from-coral to-magenta text-midnight font-label text-label-lg"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="px-6 py-2.5 rounded-full bg-dark-surface-container border border-white/15 text-text-primary font-label text-label-lg"
                >
                  Create account
                </Link>
              </div>
            </div>
          ) : isLoadingData && events.length === 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-96 rounded-lg bg-dark-surface-container/60 border border-white/10 animate-pulse"
                />
              ))}
            </div>
          ) : filteredEvents.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
              {filteredEvents.map((event) => (
                <EventCard
                  key={event.id}
                  event={event}
                  onBook={(ev) => setSelectedEventId(ev.id)}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-xl bg-dark-surface/80 backdrop-blur-xl border border-white/10 p-12 text-center flex flex-col items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-dark-surface-container border border-white/15 flex items-center justify-center text-coral">
                <span className="material-symbols-outlined text-2xl" aria-hidden="true">
                  search_off
                </span>
              </div>
              <h3 className="font-headline text-headline-md text-text-primary">
                No matching events found
              </h3>
              <p className="text-text-muted text-body-md max-w-md">
                Try adjusting your search keywords, venue, or price filters to explore more upcoming shows.
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="px-5 py-2.5 rounded-full bg-gradient-to-r from-coral to-magenta text-midnight font-label text-label-lg"
                >
                  Clear all filters
                </button>
              )}
            </div>
          )}
        </section>
      </main>

      {/* Mobile Filters Bottom Sheet */}
      {mobileFiltersOpen && (
        <div
          className="fixed inset-0 z-50 bg-midnight/80 backdrop-blur-sm flex items-end md:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileFiltersOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Filter events"
            className="w-full rounded-t-xl bg-dark-surface border-t border-white/15 p-5 flex flex-col gap-4"
          >
            <div className="w-10 h-1 rounded-full bg-white/20 mx-auto" />
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-sm text-text-primary">
                Filter events
              </h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close"
                className="w-8 h-8 rounded-full bg-dark-surface-container flex items-center justify-center text-text-muted"
              >
                <span className="material-symbols-outlined text-lg" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            <input
              type="text"
              value={nameQuery}
              onChange={(e) => setNameQuery(e.target.value)}
              placeholder="Event name or code"
              className="w-full px-4 py-2.5 rounded bg-dark-surface-container border border-white/15 text-text-primary placeholder:text-text-muted focus:border-coral focus:outline-none"
            />
            <input
              type="text"
              value={venueQuery}
              onChange={(e) => setVenueQuery(e.target.value)}
              placeholder="Venue or city"
              className="w-full px-4 py-2.5 rounded bg-dark-surface-container border border-white/15 text-text-primary placeholder:text-text-muted focus:border-coral focus:outline-none"
            />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
                className="w-full px-3 py-2.5 rounded bg-dark-surface-container border border-white/15 text-text-primary text-body-md"
              >
                <option value="">All dates</option>
                <option value="this-month">Dec 2026</option>
                <option value="apr-may">Apr – May 2027</option>
                <option value="jun-jul">Jun – Jul 2027</option>
              </select>
              <select
                value={priceRange}
                onChange={(e) => setPriceRange(e.target.value)}
                className="w-full px-3 py-2.5 rounded bg-dark-surface-container border border-white/15 text-text-primary text-body-md"
              >
                <option value="">Any price (₹)</option>
                <option value="under2000">Under ₹2,000</option>
                <option value="2000plus">₹2,000+</option>
              </select>
            </div>

            <label className="flex items-center gap-2.5 text-text-primary text-body-md">
              <input
                type="checkbox"
                checked={statusFilter === 'available'}
                onChange={(e) =>
                  setStatusFilter(e.target.checked ? 'available' : 'all')
                }
                className="rounded border-white/25 bg-dark-surface-container text-coral focus:ring-coral"
              />
              <span>Only show bookable events</span>
            </label>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  clearFilters();
                  setMobileFiltersOpen(false);
                }}
                className="py-2.5 rounded-full bg-dark-surface-container border border-white/15 text-text-primary font-label text-label-lg"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="py-2.5 rounded-full bg-gradient-to-r from-coral to-magenta text-midnight font-label text-label-lg"
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Booking Modal */}
      {selectedEvent && (
        <BookingModal
          event={selectedEvent}
          onClose={() => setSelectedEventId(null)}
        />
      )}
    </div>
  );
}

