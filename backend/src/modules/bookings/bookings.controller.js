import {
  cancelUserBooking,
  createBooking,
  listMyBookings,
} from './bookings.service.js';

export async function handleBookEvent(req, res) {
  const booking = await createBooking({
    userId: req.user.id,
    eventId: res.locals.params.id,
    tickets: res.locals.body.tickets,
  });
  res.status(201).json({ data: booking });
}

export async function handleListMyBookings(req, res) {
  const bookings = await listMyBookings(req.user.id);
  res.status(200).json({ data: bookings });
}

export async function handleCancelBooking(req, res) {
  const booking = await cancelUserBooking({
    bookingId: res.locals.params.id,
    userId: req.user.id,
  });
  res.status(200).json({ data: booking });
}

