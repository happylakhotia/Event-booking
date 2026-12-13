import { z } from 'zod';

const CATEGORIES = ['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE', 'OTHER'];

const categorySchema = z
  .string()
  .trim()
  .transform((v) => v.toUpperCase())
  .pipe(z.enum(CATEGORIES));

const priceSchema = z
  .number()
  .finite('ticketPrice must be a finite number')
  .min(0, 'ticketPrice must be 0 or more')
  .refine(
    (val) => Math.round(val * 100) / 100 === val,
    'ticketPrice can have at most 2 decimal places'
  );

const optionalNumberParam = z.preprocess(
  (v) => (v === '' || v === undefined ? undefined : v),
  z.coerce.number().finite().min(0).optional()
);

const seatsSchema = z
  .number()
  .int('seatsAvailable must be an integer')
  .min(0, 'seatsAvailable must be 0 or more')
  .max(1_000_000, 'seatsAvailable cannot exceed 1,000,000');

const dateOrDateTimeSchema = z.string().trim().refine((val) => {
  if (/^\d{4}-\d{2}-\d{2}$/.test(val)) {
    const parsed = new Date(`${val}T00:00:00.000Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(val);
  }
  return z.iso.datetime({ offset: true }).safeParse(val).success;
}, 'Must be YYYY-MM-DD or ISO 8601 datetime with timezone');

export const eventIdParamSchema = {
  params: z.object({
    id: z.uuid('Invalid event id'),
  }),
};

export const createEventSchema = {
  body: z.object({
    eventCode: z
      .string()
      .trim()
      .min(1, 'eventCode is required')
      .max(64, 'eventCode is too long')
      .transform((v) => v.toUpperCase()),
    name: z.string().trim().min(1, 'name is required').max(200),
    venue: z.string().trim().min(1, 'venue is required').max(200),
    category: categorySchema,
    startsAt: z.iso.datetime({ offset: true, message: 'startsAt must be ISO 8601 with timezone' }),
    ticketPrice: priceSchema,
    seatsAvailable: seatsSchema,
  }),
};

export const updateEventSchema = {
  params: eventIdParamSchema.params,
  body: z
    .object({
      eventCode: z
        .string()
        .trim()
        .min(1, 'eventCode cannot be empty')
        .max(64, 'eventCode is too long')
        .transform((v) => v.toUpperCase())
        .optional(),
      name: z.string().trim().min(1, 'name cannot be empty').max(200).optional(),
      venue: z.string().trim().min(1, 'venue cannot be empty').max(200).optional(),
      category: categorySchema.optional(),
      startsAt: z.iso
        .datetime({ offset: true, message: 'startsAt must be ISO 8601 with timezone' })
        .optional(),
      ticketPrice: priceSchema.optional(),
      seatsAvailable: seatsSchema.optional(),
    })
    .refine((obj) => Object.keys(obj).length > 0, {
      message: 'At least one field must be provided for update',
    }),
};

export const addSeatsSchema = {
  params: eventIdParamSchema.params,
  body: z.object({
    seats: z
      .number()
      .int('seats must be a whole number')
      .min(1, 'seats must be at least 1')
      .max(1_000_000, 'seats cannot exceed 1,000,000'),
  }),
};

export const searchEventsSchema = {
  query: z
    .object({
      name: z.string().trim().min(1).optional(),
      venue: z.string().trim().min(1).optional(),
      category: categorySchema.optional(),
      from: dateOrDateTimeSchema.optional(),
      to: dateOrDateTimeSchema.optional(),
      minPrice: optionalNumberParam,
      maxPrice: optionalNumberParam,
    })
    .superRefine((q, ctx) => {
      if (q.from && q.to) {
        const fromDate = /^\d{4}-\d{2}-\d{2}$/.test(q.from)
          ? new Date(`${q.from}T00:00:00.000Z`)
          : new Date(q.from);
        const toDate = /^\d{4}-\d{2}-\d{2}$/.test(q.to)
          ? new Date(`${q.to}T23:59:59.999Z`)
          : new Date(q.to);

        if (fromDate.getTime() > toDate.getTime()) {
          ctx.addIssue({
            code: 'custom',
            path: ['from'],
            message: 'from date must not be after to date',
          });
        }
      }

      if (
        q.minPrice !== undefined &&
        q.maxPrice !== undefined &&
        q.minPrice > q.maxPrice
      ) {
        ctx.addIssue({
          code: 'custom',
          path: ['minPrice'],
          message: 'minPrice must not exceed maxPrice',
        });
      }
    }),
};
