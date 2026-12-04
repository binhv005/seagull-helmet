import { z } from 'zod'

const csvList = z
  .string()
  .optional()
  .transform((val) =>
    val
      ? val
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : []
  )

const optionalNumber = z
  .string()
  .optional()
  .transform((val) => (val === undefined || val === '' ? undefined : Number(val)))
  .refine((val) => val === undefined || (Number.isFinite(val) && val >= 0), {
    message: 'Giá phải là số không âm',
  })

export const listProductsQuerySchema = z
  .object({
    category: csvList,
    size: csvList,
    colorFamily: csvList,
    minPrice: optionalNumber,
    maxPrice: optionalNumber,
    q: z
      .string()
      .max(120)
      .optional()
      .transform((v) => (v ? v.trim() : '')),
    featured: z
      .enum(['true', 'false'])
      .optional()
      .transform((v) => (v === undefined ? undefined : v === 'true')),
    badge: z.enum(['new', 'hot', 'any']).optional(),
    sort: z.enum(['default', 'new', 'asc', 'desc', 'name']).optional().default('default'),
    lang: z.enum(['vi', 'en']).optional().default('vi'),
    page: z
      .string()
      .optional()
      .transform((val) => (val === undefined || val === '' ? 1 : Number(val)))
      .refine((val) => Number.isInteger(val) && val >= 1, { message: 'page phải là số nguyên >= 1' }),
    limit: z
      .string()
      .optional()
      .transform((val) => (val === undefined || val === '' ? 50 : Number(val)))
      .refine((val) => Number.isInteger(val) && val >= 1 && val <= 100, {
        message: 'limit phải là số nguyên từ 1 đến 100',
      }),
  })
  .refine((data) => data.minPrice === undefined || data.maxPrice === undefined || data.minPrice <= data.maxPrice, {
    message: 'minPrice không được lớn hơn maxPrice',
    path: ['minPrice'],
  })
