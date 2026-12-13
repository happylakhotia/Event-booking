import { z } from 'zod';

export const bookEventSchema = {
  params: z.object({
    id: z.uuid('Invalid event id'),
  }),
  body: z.object({
    tickets: z
      .number()
      .finite('tickets must be a finite number')
      .int('tickets must be a whole number')
      .min(1, 'tickets must be at least 1'),
  }),
};

export const cancelBookingSchema = {
  params: z.object({
    id: z.uuid('Invalid booking id'),
  }),
};

