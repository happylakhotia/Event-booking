import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { validate } from '../../middleware/validate.js';
import {
  handleCancelBooking,
  handleListMyBookings,
} from './bookings.controller.js';
import { cancelBookingSchema } from './bookings.schema.js';

export const bookingsRouter = Router();

bookingsRouter.use(authenticate);

bookingsRouter.get('/me', handleListMyBookings);
bookingsRouter.post('/:id/cancel', validate(cancelBookingSchema), handleCancelBooking);

