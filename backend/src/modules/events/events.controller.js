import {
  addSeatsToEvent,
  createEvent,
  listUpcomingEvents,
  searchEvents,
  softDeleteEvent,
  updateEvent,
} from './events.service.js';

export async function handleCreateEvent(_req, res) {
  const event = await createEvent(res.locals.body);
  res.status(201).json({ data: event });
}

export async function handleListEvents(_req, res) {
  const events = await listUpcomingEvents();
  res.status(200).json({ data: events });
}

export async function handleSearchEvents(_req, res) {
  const events = await searchEvents(res.locals.query);
  res.status(200).json({ data: events });
}

export async function handleUpdateEvent(_req, res) {
  const event = await updateEvent(res.locals.params.id, res.locals.body);
  res.status(200).json({ data: event });
}

export async function handleDeleteEvent(_req, res) {
  await softDeleteEvent(res.locals.params.id);
  res.status(204).send();
}

export async function handleAddSeats(_req, res) {
  const event = await addSeatsToEvent(
    res.locals.params.id,
    res.locals.body.seats
  );
  res.status(200).json({ data: event });
}

