import { z } from 'zod';

export const registerSchema = {
  body: z.object({
    name: z.string().trim().min(1, 'Name is required').max(120, 'Name is too long'),
    email: z.string().trim().toLowerCase().email('Valid email is required'),
    password: z
      .string()
      .refine((val) => {
        const bytes = Buffer.byteLength(val, 'utf8');
        return bytes >= 8 && bytes <= 72;
      }, 'Password must be 8 to 72 bytes'),
  }),
};

export const loginSchema = {
  body: z.object({
    email: z.string().trim().toLowerCase().email('Valid email is required'),
    password: z.string().min(1, 'Password is required'),
  }),
};

