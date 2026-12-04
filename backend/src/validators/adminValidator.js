import { z } from 'zod'
import { ADMIN_ROLES } from '../models/AdminUser.js'

const VALID_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL']
const VALID_COLOR_FAMILIES = ['black', 'white', 'silver', 'blue', 'green', 'red', 'pink', 'yellow', 'brown']
const ORDER_STATUSES = ['pending', 'confirmed', 'shipping', 'completed', 'cancelled']
const CONTACT_STATUSES = ['new', 'in_progress', 'resolved']

const isSafeHttpUrl = (val) => /^https?:\/\//i.test(val)
const isSafeMediaUrl = (val) => /^https?:\/\//i.test(val) || /^\/(images|video)\//i.test(val)

const safeOptionalExternalUrl = z
  .string()
  .trim()
  .max(1000)
  .optional()
  .default('')
  .refine((val) => val === '' || isSafeHttpUrl(val), {
    message: 'Liên kết chỉ được phép sử dụng giao thức http:// hoặc https://',
  })

const safeMediaUrl = z
  .string()
  .trim()
  .min(1, 'Vui lòng nhập đường dẫn hình ảnh')
  .max(1000)
  .refine((val) => isSafeMediaUrl(val), {
    message: 'Đường dẫn ảnh phải bắt đầu bằng https://, http:// hoặc /images/',
  })

const safeOptionalMediaUrl = z
  .string()
  .trim()
  .max(1000)
  .nullable()
  .optional()
  .default(null)
  .refine((val) => val === null || val === '' || isSafeMediaUrl(val), {
    message: 'Đường dẫn ảnh phải bắt đầu bằng https://, http:// hoặc /images/',
  })

const localizedText = z.object({
  vi: z.string().trim().min(1, 'Thiếu nội dung Tiếng Việt'),
  en: z.string().trim().min(1, 'Thiếu nội dung Tiếng Anh'),
})

const optionalQueryStr = z
  .string({ invalid_type_error: 'Tham số truy vấn không hợp lệ' })
  .trim()
  .max(120)
  .optional()

const optionalQueryInt = (min, max) =>
  z
    .string({ invalid_type_error: 'Tham số số không hợp lệ' })
    .optional()
    .transform((val) => (val === undefined || val === '' ? undefined : Number(val)))
    .refine((val) => val === undefined || (Number.isInteger(val) && val >= min && val <= max), {
      message: `Giá trị phải là số nguyên từ ${min} đến ${max}`,
    })

export const adminListQuerySchema = z.object({
  q: optionalQueryStr,
  status: optionalQueryStr,
  category: optionalQueryStr,
  badge: optionalQueryStr,
  featured: optionalQueryStr,
  tag: optionalQueryStr,
  role: optionalQueryStr,
  resource: optionalQueryStr,
  action: optionalQueryStr,
  days: optionalQueryStr,
  page: optionalQueryInt(1, 10000),
  limit: optionalQueryInt(1, 100),
})

export const adminLoginSchema = z.object({
  username: z.string({ required_error: 'Vui lòng nhập tên đăng nhập' }).trim().min(2).max(100),
  password: z.string({ required_error: 'Vui lòng nhập mật khẩu' }).min(6).max(128),
})

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(6, 'Vui lòng nhập mật khẩu hiện tại'),
  newPassword: z.string().min(8, 'Mật khẩu mới phải có ít nhất 8 ký tự').max(128),
})

export const updateOrderStatusSchema = z.object({
  status: z.enum(ORDER_STATUSES, { errorMap: () => ({ message: 'Trạng thái đơn hàng không hợp lệ' }) }),
})

export const updateContactStatusSchema = z.object({
  status: z.enum(CONTACT_STATUSES, { errorMap: () => ({ message: 'Trạng thái liên hệ không hợp lệ' }) }),
})

export const upsertCategorySchema = z.object({
  id: z
    .string()
    .trim()
    .min(2)
    .max(60)
    .regex(/^[a-z0-9-]+$/, 'Mã danh mục chỉ gồm chữ thường, số và dấu gạch ngang'),
  name: localizedText,
  image: safeMediaUrl,
  sortOrder: z.number().int().min(0).optional().default(0),
})

export const updateCategorySchema = upsertCategorySchema.omit({ id: true })

const variantsArraySchema = z
  .array(
    z.object({
      id: z.string().trim().min(1, 'Thiếu mã biến thể'),
      image: safeMediaUrl,
      color: localizedText,
      colorFamily: z.enum(VALID_COLOR_FAMILIES),
    })
  )
  .min(1, 'Sản phẩm cần ít nhất 1 biến thể màu')
  .refine((arr) => new Set(arr.map((v) => v.id)).size === arr.length, {
    message: 'Mã biến thể màu (variant id) không được trùng lặp trong cùng sản phẩm',
  })

export const upsertProductSchema = z.object({
  id: z
    .string()
    .trim()
    .min(2)
    .max(100)
    .regex(/^[a-z0-9-]+$/, 'Mã sản phẩm chỉ gồm chữ thường, số và dấu gạch ngang'),
  sku: z.string().trim().min(1, 'Vui lòng nhập mã SKU').max(80),
  category: z.string().trim().min(1, 'Vui lòng chọn danh mục'),
  price: z.number().min(0, 'Giá phải lớn hơn hoặc bằng 0'),
  badge: z.enum(['new', 'hot']).nullable().optional().default(null),
  featured: z.boolean().optional().default(false),
  sizes: z.array(z.enum(VALID_SIZES)).optional().default([]),
  variants: variantsArraySchema,
  name: localizedText,
  short: localizedText,
  desc: localizedText,
  specs: z
    .object({
      vi: z.array(z.string().trim().min(1)).default([]),
      en: z.array(z.string().trim().min(1)).default([]),
    })
    .optional()
    .default({ vi: [], en: [] }),
  sortOrder: z.number().int().min(0).optional().default(0),
})

export const updateProductSchema = upsertProductSchema.omit({ id: true })

export const upsertCollectionSchema = z.object({
  id: z
    .string()
    .trim()
    .min(2)
    .max(100)
    .regex(/^[a-z0-9-]+$/, 'Mã bộ sưu tập chỉ gồm chữ thường, số và dấu gạch ngang'),
  product: z.string().trim().min(1, 'Vui lòng chọn sản phẩm đại diện'),
  cover: safeMediaUrl,
  name: z.string().trim().min(1, 'Vui lòng nhập tên bộ sưu tập'),
  line: z.string().trim().min(1, 'Vui lòng nhập dòng sản phẩm'),
  tagline: localizedText,
  story: localizedText,
  forWho: localizedText,
  gallery: z
    .array(
      z.object({
        src: safeMediaUrl,
        kind: z.enum(['photo', 'cutout']).default('photo'),
      })
    )
    .optional()
    .default([]),
  sortOrder: z.number().int().min(0).optional().default(0),
})

export const updateCollectionSchema = upsertCollectionSchema.omit({ id: true })

export const upsertNewsSchema = z.object({
  id: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9-]+$/, 'Slug bài viết chỉ gồm chữ thường, số và dấu gạch ngang'),
  cover: safeOptionalMediaUrl,
  date: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Ngày đăng phải theo định dạng YYYY-MM-DD'),
  helmets: z.array(safeMediaUrl).optional().default([]),
  featured: z.boolean().optional().default(false),
  spotlight: z.boolean().optional().default(false),
  tag: localizedText,
  title: localizedText,
  excerpt: localizedText,
  body: z.object({
    vi: z.array(z.string().trim().min(1)).min(1, 'Cần ít nhất 1 đoạn nội dung Tiếng Việt'),
    en: z.array(z.string().trim().min(1)).min(1, 'Cần ít nhất 1 đoạn nội dung Tiếng Anh'),
  }),
  sortOrder: z.number().int().min(0).optional().default(0),
})

export const updateNewsSchema = upsertNewsSchema.omit({ id: true })

export const updateStoreSchema = z.object({
  name: z.string().trim().min(2).max(120),
  address: z.string().trim().min(5).max(300),
  contactPerson: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(8).max(30),
  phoneRaw: z.string().trim().min(8).max(20),
  facebook: safeOptionalExternalUrl,
  zalo: safeOptionalExternalUrl,
  instagram: safeOptionalExternalUrl,
  tiktok: safeOptionalExternalUrl,
  mapLink: safeOptionalExternalUrl,
  mapEmbed: safeOptionalExternalUrl,
  hours: localizedText,
})

export const createAdminUserSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, 'Tên đăng nhập tối thiểu 3 ký tự')
    .max(40)
    .regex(/^[a-z0-9._-]+$/, 'Tên đăng nhập chỉ gồm chữ thường, số, ., _, -'),
  email: z.string().trim().toLowerCase().email('Email không hợp lệ'),
  fullName: z.string().trim().min(2, 'Họ tên tối thiểu 2 ký tự').max(100),
  password: z.string().min(8, 'Mật khẩu tối thiểu 8 ký tự').max(128),
  role: z.enum(ADMIN_ROLES),
  isActive: z.boolean().optional().default(true),
})

export const updateAdminUserSchema = z.object({
  email: z.string().trim().toLowerCase().email('Email không hợp lệ'),
  fullName: z.string().trim().min(2).max(100),
  role: z.enum(ADMIN_ROLES),
  isActive: z.boolean(),
})

export const resetAdminPasswordSchema = z.object({
  newPassword: z.string().min(8, 'Mật khẩu tối thiểu 8 ký tự').max(128),
})
