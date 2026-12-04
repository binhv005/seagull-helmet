import { z } from 'zod'

const phoneRegex = /^[0-9+\-\s().]{8,18}$/

export const createContactSchema = z.object({
  name: z.string({ required_error: 'Vui lòng nhập họ tên' }).trim().min(2, 'Họ tên tối thiểu 2 ký tự').max(120),
  phone: z
    .string({ required_error: 'Vui lòng nhập số điện thoại' })
    .trim()
    .regex(phoneRegex, 'Số điện thoại không hợp lệ'),
  email: z
    .string()
    .trim()
    .max(160)
    .optional()
    .default('')
    .refine((val) => val === '' || z.string().email().safeParse(val).success, {
      message: 'Email không hợp lệ',
    }),
  topic: z.string({ required_error: 'Vui lòng chọn chủ đề' }).trim().min(2, 'Vui lòng chọn chủ đề').max(120),
  message: z.string({ required_error: 'Vui lòng nhập nội dung' }).trim().min(5, 'Nội dung tối thiểu 5 ký tự').max(2000),
})
