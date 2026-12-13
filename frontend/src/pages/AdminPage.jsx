import { useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { useApp } from '../context/AppContext';
import {
  formatINR,
  formatShortDate,
  toDateTimeLocalValue,
} from '../utils/eventUtils';

const EMPTY_FORM = {
  code: '',
  name: '',
  venue: '',
  category: 'Concert',
  startIso: '2027-07-12T19:00',
  price: '1499',
  totalSeats: '400',
};

function EventForm({
  editingEvent,
  form,
  setForm,
  formError,
  submitting,
  onSubmit,
  onCancelEdit,
}) {
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-3.5" noValidate>
      {formError.general && (
        <div
          role="alert"
          className="p-3 rounded bg-danger/15 border border-danger/40 text-text-primary text-body-sm"
        >
          {formError.general}
        </div>
      )}

      <label className="flex flex-col gap-1">
        <span className="text-text-primary font-label text-label-md">Event code</span>
        <input
          type="text"
          value={form.code}
          onChange={(e) => setForm((p) => ({ ...p, code: e.target.value.toUpperCase() }))}
          placeholder="e.g., EVT-DEL-07"
          className={`w-full px-3.5 py-2 rounded bg-dark-surface-container/90 border text-text-primary font-mono focus:outline-none focus:ring-1 ${
            formError.field === 'code'
              ? 'border-danger focus:border-danger focus:ring-danger'
              : 'border-white/15 focus:border-coral focus:ring-coral'
          }`}
        />
        {formError.field === 'code' && (
          <span role="alert" className="text-danger text-body-sm">
            {formError.message}
          </span>
        )}
      </label>

      <label className="flex flex-col gap-1">
        <span className="text-text-primary font-label text-label-md">Event name</span>
        <input
          type="text"
          value={form.name}
          onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
          placeholder="e.g., Zomaland Delhi 2027"
          className={`w-full px-3.5 py-2 rounded bg-dark-surface-container/90 border text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-1 ${
            formError.field === 'name'
              ? 'border-danger focus:border-danger focus:ring-danger'
              : 'border-white/15 focus:border-coral focus:ring-coral'
          }`}
        />
        {formError.field === 'name' && (
          <span role="alert" className="text-danger text-body-sm">
            {formError.message}
          </span>
        )}
      </label>

      <label className="flex flex-col gap-1">
        <span className="text-text-primary font-label text-label-md">Venue</span>
        <input
          type="text"
          value={form.venue}
          onChange={(e) => setForm((p) => ({ ...p, venue: e.target.value }))}
          placeholder="e.g., JLN Stadium, New Delhi"
          className={`w-full px-3.5 py-2 rounded bg-dark-surface-container/90 border text-text-primary placeholder:text-text-muted focus:outline-none focus:ring-1 ${
            formError.field === 'venue'
              ? 'border-danger focus:border-danger focus:ring-danger'
              : 'border-white/15 focus:border-coral focus:ring-coral'
          }`}
        />
        {formError.field === 'venue' && (
          <span role="alert" className="text-danger text-body-sm">
            {formError.message}
          </span>
        )}
      </label>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="flex flex-col gap-1">
          <span className="text-text-primary font-label text-label-md">Category</span>
          <select
            value={form.category}
            onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
            className="w-full px-3 py-2 rounded bg-dark-surface-container/90 border border-white/15 text-text-primary focus:border-coral focus:ring-1 focus:ring-coral focus:outline-none"
          >
            <option value="Concert">Concert</option>
            <option value="Conference">Conference</option>
            <option value="Sports">Sports</option>
            <option value="Theatre">Theatre</option>
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-text-primary font-label text-label-md">Date &amp; time</span>
          <input
            type="datetime-local"
            value={form.startIso}
            onChange={(e) => setForm((p) => ({ ...p, startIso: e.target.value }))}
            className="w-full px-3 py-2 rounded bg-dark-surface-container/90 border border-white/15 text-text-primary text-body-sm focus:border-coral focus:ring-1 focus:ring-coral focus:outline-none"
          />
        </label>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1">
          <span className="text-text-primary font-label text-label-md">Price (₹)</span>
          <input
            type="number"
            min="0"
            value={form.price}
            onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))}
            className={`w-full px-3.5 py-2 rounded bg-dark-surface-container/90 border text-text-primary tabular-nums focus:outline-none focus:ring-1 ${
              formError.field === 'price'
                ? 'border-danger focus:border-danger focus:ring-danger'
                : 'border-white/15 focus:border-coral focus:ring-coral'
            }`}
          />
          {formError.field === 'price' && (
            <span role="alert" className="text-danger text-body-sm">
              {formError.message}
            </span>
          )}
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-text-primary font-label text-label-md">Total seats</span>
          <input
            type="number"
            min="1"
            value={form.totalSeats}
            onChange={(e) => setForm((p) => ({ ...p, totalSeats: e.target.value }))}
            className={`w-full px-3.5 py-2 rounded bg-dark-surface-container/90 border text-text-primary tabular-nums focus:outline-none focus:ring-1 ${
              formError.field === 'totalSeats'
                ? 'border-danger focus:border-danger focus:ring-danger'
                : 'border-white/15 focus:border-coral focus:ring-coral'
            }`}
          />
          {formError.field === 'totalSeats' && (
            <span role="alert" className="text-danger text-body-sm">
              {formError.message}
            </span>
          )}
        </label>
      </div>

      <div className="flex items-center gap-2.5 mt-2">
        {editingEvent && (
          <button
            type="button"
            onClick={onCancelEdit}
            className="px-4 py-2.5 rounded-full bg-dark-surface-container border border-white/15 text-text-primary font-label text-label-md hover:bg-dark-surface-container-high"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={submitting}
          className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-coral to-magenta text-midnight font-label text-label-lg hover:brightness-110 disabled:opacity-60 disabled:cursor-wait"
        >
          {submitting
            ? editingEvent
              ? 'Updating…'
              : 'Publishing…'
            : editingEvent
              ? 'Update event'
              : 'Publish event'}
        </button>
      </div>
    </form>
  );
}

export default function AdminPage() {
  const { currentUser, events, addEvent, updateEvent, deleteEvent, addSeats } =
    useApp();

  const [editingEventId, setEditingEventId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState({ field: '', message: '', general: '' });
  const [mobileFormOpen, setMobileFormOpen] = useState(false);

  const [seatsDialog, setSeatsDialog] = useState(null);
  const [seatsCount, setSeatsCount] = useState('50');
  const [seatsError, setSeatsError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const editingEvent = events.find((e) => e.id === editingEventId) || null;

  const startCreate = (openModalOnMobile = false) => {
    setEditingEventId(null);
    setForm(EMPTY_FORM);
    setFormError({ field: '', message: '', general: '' });
    if (openModalOnMobile) setMobileFormOpen(true);
  };

  const startEdit = (event, openModalOnMobile = false) => {
    setEditingEventId(event.id);
    setForm({
      code: event.code,
      name: event.name,
      venue: event.venue,
      category: event.category,
      startIso: toDateTimeLocalValue(event.startIso),
      price: String(event.price),
      totalSeats: String(event.totalSeats),
    });
    setFormError({ field: '', message: '', general: '' });
    if (openModalOnMobile) setMobileFormOpen(true);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    const payload = {
      ...form,
      price: Number(form.price),
      totalSeats: parseInt(form.totalSeats, 10),
    };

    setSubmitting(true);
    try {
      const res = editingEventId
        ? await updateEvent(editingEventId, payload)
        : await addEvent(payload);

      if (!res.ok) {
        setFormError({
          field: res.field || '',
          message: res.error || '',
          general: res.field ? '' : res.error || '',
        });
        return;
      }

      setEditingEventId(null);
      setForm(EMPTY_FORM);
      setFormError({ field: '', message: '', general: '' });
      setMobileFormOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  const openSeatsModal = (event = null) => {
    const fallbackId = event?.id || events[0]?.id || '';
    setSeatsDialog({ eventId: fallbackId, allowSelect: !event });
    setSeatsCount('50');
    setSeatsError('');
  };

  const handleSaveSeats = async (e) => {
    e.preventDefault();
    if (!seatsDialog?.eventId || submitting) return;
    setSubmitting(true);
    try {
      const res = await addSeats(seatsDialog.eventId, parseInt(seatsCount, 10));
      if (!res.ok) {
        setSeatsError(res.error);
        return;
      }
      setSeatsDialog(null);
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || submitting) return;
    setSubmitting(true);
    try {
      await deleteEvent(deleteTarget.id);
      if (editingEventId === deleteTarget.id) {
        startCreate(false);
      }
      setDeleteTarget(null);
    } finally {
      setSubmitting(false);
    }
  };

  if (currentUser?.role !== 'admin') {
    return (
      <div className="min-h-screen relative overflow-x-hidden pb-24">
        <Navbar />
        <main className="relative z-10 mx-auto max-w-3xl px-4 md:px-6 pt-12">
          <section className="rounded-xl bg-dark-surface/85 backdrop-blur-xl border border-white/10 p-10 md:p-14 text-center flex flex-col items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-violet-glow/20 border border-violet-glow/40 flex items-center justify-center text-text-primary">
              <span className="material-symbols-outlined text-3xl" aria-hidden="true">
                admin_panel_settings
              </span>
            </div>
            <h1 className="font-headline text-headline-md text-text-primary">
              Admin access required
            </h1>
            <p className="text-text-muted max-w-md text-body-md">
              Only admin accounts can publish, update, delete events, or manage seat inventory. Sign in with an admin account to continue.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 mt-2">
              <Link
                to="/login"
                className="px-6 py-3 rounded-full bg-gradient-to-r from-coral to-magenta text-midnight font-label text-label-lg"
              >
                Sign in as Admin
              </Link>
              <Link
                to="/"
                className="px-6 py-3 rounded-full bg-dark-surface-container border border-white/15 text-text-primary font-label text-label-lg"
              >
                Back to Events
              </Link>
            </div>
          </section>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen relative overflow-x-hidden pb-24 md:pb-16">
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -top-32 right-1/4 w-96 h-96 rounded-full bg-violet-glow/10 blur-3xl" />
      </div>

      <Navbar />

      <main className="relative z-10 mx-auto max-w-7xl px-4 md:px-6 pt-6 md:pt-10">
        {/* Header & Primary Action */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 md:mb-8">
          <div>
            <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-text-primary">
              Events console
            </h1>
            <p className="text-text-muted mt-1 text-body-sm md:text-body-md">
              Manage event listings, seat inventory, and pricing.
            </p>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => openSeatsModal(null)}
              disabled={events.length === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-dark-surface-container border border-white/15 text-text-primary hover:bg-dark-surface-container-high font-label text-label-md disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-base" aria-hidden="true">
                event_seat
              </span>
              <span>Add seats</span>
            </button>
            <button
              type="button"
              onClick={() => startCreate(true)}
              className="lg:hidden inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-gradient-to-r from-coral to-magenta text-midnight font-label text-label-md shadow-lg shadow-coral/20 hover:brightness-110"
            >
              <span className="material-symbols-outlined text-base" aria-hidden="true">
                add
              </span>
              <span>Add event</span>
            </button>
            <button
              type="button"
              onClick={() => startCreate(false)}
              className="hidden lg:inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-coral to-magenta text-midnight font-label text-label-lg shadow-lg shadow-coral/20 hover:brightness-110"
            >
              <span className="material-symbols-outlined text-lg" aria-hidden="true">
                add
              </span>
              <span>Add event</span>
            </button>
          </div>
        </div>

        {/* Desktop Split Grid: Events Table + Side Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Desktop / Tablet Table */}
          <div className="hidden md:block lg:col-span-8 rounded-xl bg-dark-surface/80 backdrop-blur-xl border border-white/10 overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/10 bg-dark-surface-container/60">
                  <th scope="col" className="px-5 py-3.5 text-text-muted font-label text-label-md">
                    Code
                  </th>
                  <th scope="col" className="px-5 py-3.5 text-text-muted font-label text-label-md">
                    Event &amp; Venue
                  </th>
                  <th scope="col" className="px-5 py-3.5 text-text-muted font-label text-label-md">
                    Date
                  </th>
                  <th scope="col" className="px-5 py-3.5 text-text-muted font-label text-label-md">
                    Price
                  </th>
                  <th scope="col" className="px-5 py-3.5 text-text-muted font-label text-label-md">
                    Seats
                  </th>
                  <th scope="col" className="px-5 py-3.5 text-text-muted font-label text-label-md text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {events.map((ev) => {
                  const lowSeats = ev.availableSeats > 0 && ev.availableSeats <= 10;
                  const soldOut = ev.availableSeats === 0;
                  return (
                    <tr
                      key={ev.id}
                      className={`hover:bg-white/5 transition-colors duration-state-change ${
                        editingEventId === ev.id ? 'bg-white/5' : ''
                      }`}
                    >
                      <td className="px-5 py-4 font-mono text-mono-sm text-text-muted whitespace-nowrap">
                        {ev.code}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-col">
                          <span className="text-text-primary font-label text-body-md">
                            {ev.name}
                          </span>
                          <span className="text-text-muted text-body-sm">
                            {ev.category} · {ev.venue}
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-text-muted tabular-nums text-body-sm whitespace-nowrap">
                        {formatShortDate(ev.startIso)}
                      </td>
                      <td className="px-5 py-4 text-text-primary tabular-nums text-body-md whitespace-nowrap">
                        {formatINR(ev.price)}
                      </td>
                      <td
                        className={`px-5 py-4 tabular-nums text-body-md whitespace-nowrap ${
                          soldOut
                            ? 'text-danger font-label'
                            : lowSeats
                              ? 'text-amber font-label'
                              : 'text-text-primary'
                        }`}
                      >
                        {ev.availableSeats} / {ev.totalSeats}
                      </td>
                      <td className="px-5 py-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => startEdit(ev, window.innerWidth < 1024)}
                            className="text-text-primary hover:text-coral font-label text-label-md"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => openSeatsModal(ev)}
                            className="text-text-muted hover:text-text-primary font-label text-label-md"
                          >
                            Add seats
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(ev)}
                            className="text-danger hover:underline font-label text-label-md"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {events.length === 0 && (
              <div className="p-10 text-center text-text-muted text-body-md">
                No events yet. Use the form panel to publish your first event.
              </div>
            )}
          </div>

          {/* Mobile Card List */}
          <div className="md:hidden flex flex-col gap-4">
            {events.map((ev) => {
              const lowSeats = ev.availableSeats > 0 && ev.availableSeats <= 10;
              const soldOut = ev.availableSeats === 0;
              return (
                <article
                  key={ev.id}
                  className="p-4 rounded-lg bg-dark-surface/85 border border-white/10 flex flex-col gap-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-mono-sm text-text-muted">
                      {ev.code}
                    </span>
                    <span className="text-text-primary font-headline text-headline-sm tabular-nums">
                      {formatINR(ev.price)}
                    </span>
                  </div>
                  <div>
                    <h2 className="font-headline text-headline-sm text-text-primary">
                      {ev.name}
                    </h2>
                    <p className="text-text-muted text-body-sm">
                      {ev.venue} · {formatShortDate(ev.startIso)}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-white/10">
                    <span
                      className={`tabular-nums text-body-sm ${
                        soldOut
                          ? 'text-danger font-label'
                          : lowSeats
                            ? 'text-amber font-label'
                            : 'text-text-muted'
                      }`}
                    >
                      {ev.availableSeats} / {ev.totalSeats} seats
                    </span>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => startEdit(ev, true)}
                        className="text-text-primary font-label text-label-md"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => openSeatsModal(ev)}
                        className="text-coral font-label text-label-md"
                      >
                        Add seats
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(ev)}
                        className="text-danger font-label text-label-md"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Desktop Add / Edit Event Side Panel */}
          <aside
            aria-label={editingEvent ? 'Edit event panel' : 'Add event panel'}
            className="hidden lg:flex lg:col-span-4 sticky top-24 rounded-xl bg-dark-surface/85 backdrop-blur-xl border border-white/15 p-6 flex-col gap-5"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-sm text-text-primary">
                {editingEvent ? 'Edit event' : 'Add event'}
              </h2>
              <span className="px-2.5 py-1 rounded-full bg-dark-surface-container text-text-muted font-label text-label-sm">
                {editingEvent ? editingEvent.code : 'New Listing'}
              </span>
            </div>

            <EventForm
              editingEvent={editingEvent}
              form={form}
              setForm={setForm}
              formError={formError}
              submitting={submitting}
              onSubmit={handleFormSubmit}
              onCancelEdit={() => startCreate(false)}
            />
          </aside>
        </div>
      </main>

      {/* Mobile / Tablet Add or Edit Modal */}
      {mobileFormOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6 bg-midnight/80 backdrop-blur-md lg:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileFormOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={editingEvent ? 'Edit event' : 'Add event'}
            className="w-full max-w-md rounded-t-xl sm:rounded-xl bg-dark-surface/95 border border-white/15 p-6 shadow-2xl flex flex-col gap-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-sm text-text-primary">
                {editingEvent ? 'Edit event' : 'Add event'}
              </h2>
              <button
                type="button"
                onClick={() => setMobileFormOpen(false)}
                aria-label="Close"
                className="w-8 h-8 rounded-full bg-dark-surface-container flex items-center justify-center text-text-muted"
              >
                <span className="material-symbols-outlined text-lg" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            <EventForm
              editingEvent={editingEvent}
              form={form}
              setForm={setForm}
              formError={formError}
              submitting={submitting}
              onSubmit={handleFormSubmit}
              onCancelEdit={() => setMobileFormOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Add Seats Dialog */}
      {seatsDialog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-midnight/80 backdrop-blur-md"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSeatsDialog(null);
          }}
        >
          <form
            onSubmit={handleSaveSeats}
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-seats-title"
            className="w-full max-w-sm rounded-xl bg-dark-surface/95 border border-white/15 p-6 shadow-2xl flex flex-col gap-4"
          >
            <div className="flex items-center justify-between">
              <h2
                id="add-seats-title"
                className="font-headline text-headline-sm text-text-primary"
              >
                Add seats
              </h2>
              <button
                type="button"
                onClick={() => setSeatsDialog(null)}
                aria-label="Close"
                className="w-8 h-8 rounded-full bg-dark-surface-container flex items-center justify-center text-text-muted hover:text-text-primary"
              >
                <span className="material-symbols-outlined text-lg" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            {seatsDialog.allowSelect ? (
              <label className="flex flex-col gap-1.5">
                <span className="text-text-primary font-label text-label-md">
                  Select event
                </span>
                <select
                  value={seatsDialog.eventId}
                  onChange={(e) =>
                    setSeatsDialog((p) => ({ ...p, eventId: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 rounded bg-dark-surface-container border border-white/15 text-text-primary"
                >
                  {events.map((ev) => (
                    <option key={ev.id} value={ev.id}>
                      {ev.code} — {ev.name} ({ev.availableSeats}/{ev.totalSeats})
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <p className="text-text-muted text-body-sm">
                {events.find((e) => e.id === seatsDialog.eventId)?.name}
              </p>
            )}

            <label className="flex flex-col gap-1.5">
              <span className="text-text-primary font-label text-label-md">
                Additional seats
              </span>
              <input
                type="number"
                min="1"
                value={seatsCount}
                onChange={(e) => {
                  setSeatsCount(e.target.value);
                  setSeatsError('');
                }}
                className="w-full px-4 py-2.5 rounded bg-dark-surface-container border border-white/15 text-text-primary tabular-nums focus:border-coral focus:outline-none"
              />
              {seatsError && (
                <span role="alert" className="text-danger text-body-sm">
                  {seatsError}
                </span>
              )}
            </label>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setSeatsDialog(null)}
                className="px-4 py-2 rounded-full bg-dark-surface-container text-text-primary font-label text-label-md"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 rounded-full bg-gradient-to-r from-coral to-magenta text-midnight font-label text-label-md disabled:opacity-60 disabled:cursor-wait"
              >
                {submitting ? 'Saving…' : 'Save seats'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-midnight/80 backdrop-blur-md"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDeleteTarget(null);
          }}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-title"
            className="w-full max-w-sm rounded-xl bg-dark-surface/95 border border-white/15 p-6 shadow-2xl flex flex-col gap-4"
          >
            <h2
              id="delete-title"
              className="font-headline text-headline-sm text-text-primary"
            >
              Delete event?
            </h2>
            <p className="text-text-muted text-body-md">
              Delete &ldquo;{deleteTarget.name}&rdquo; permanently from Showtime?
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-full bg-dark-surface-container text-text-primary font-label text-label-md"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmDelete}
                className="px-5 py-2 rounded-full bg-danger text-midnight font-label text-label-md disabled:opacity-60 disabled:cursor-wait"
              >
                {submitting ? 'Deleting…' : 'Delete event'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

