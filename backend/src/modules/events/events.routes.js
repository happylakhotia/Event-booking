import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { requireAdmin } from '../../middleware/requireAdmin.js';
import { validate } from '../../middleware/validate.js';
import { handleBookEvent } from '../bookings/bookings.controller.js';
import { bookEventSchema } from '../bookings/bookings.schema.js';
import {
  handleAddSeats,
  handleCreateEvent,
  handleDeleteEvent,
  handleListEvents,
  handleSearchEvents,
  handleUpdateEvent,
} from './events.controller.js';
import {
  addSeatsSchema,
  createEventSchema,
  eventIdParamSchema,
  searchEventsSchema,
  updateEventSchema,
} from './events.schema.js';

export const eventsRouter = Router();

eventsRouter.use(authenticate);

eventsRouter.get('/', handleListEvents);
eventsRouter.get('/search', validate(searchEventsSchema), handleSearchEvents);
eventsRouter.post('/', requireAdmin, validate(createEventSchema), handleCreateEvent);
eventsRouter.put('/:id', requireAdmin, validate(updateEventSchema), handleUpdateEvent);
eventsRouter.delete('/:id', requireAdmin, validate(eventIdParamSchema), handleDeleteEvent);
eventsRouter.post('/:id/add-seats', requireAdmin, validate(addSeatsSchema), handleAddSeats);
eventsRouter.post('/:id/book', validate(bookEventSchema), handleBookEvent);
