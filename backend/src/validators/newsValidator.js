import { z } from 'zod'

export const listNewsQuerySchema = z.object({
  tag: z
    .string()
    .max(60)
    .optional()
    .transform((v) => (v ? v.trim() : undefined)),
  limit: z
    .string()
    .optional()
    .transform((val) => (val === undefined || val === '' ? undefined : Number(val)))
    .refine((val) => val === undefined || (Number.isInteger(val) && val >= 1 && val <= 50), {
      message: 'limit phải là số nguyên từ 1 đến 50',
    }),
})
