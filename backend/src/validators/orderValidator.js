import { z } from 'zod'

const phoneRegex = /^[0-9+\-\s().]{8,18}$/

export const createOrderSchema = z.object({
  name: z.string({ required_error: 'Vui lòng nhập họ tên' }).trim().min(2, 'Họ tên tối thiểu 2 ký tự').max(120),
  phone: z
    .string({ required_error: 'Vui lòng nhập số điện thoại' })
    .trim()
    .regex(phoneRegex, 'Số điện thoại không hợp lệ'),
  address: z.string({ required_error: 'Vui lòng nhập địa chỉ nhận hàng' }).trim().min(5, 'Địa chỉ quá ngắn').max(300),
  note: z
    .string()
    .trim()
    .max(500, 'Ghi chú tối đa 500 ký tự')
    .optional()
    .default(''),
  items: z
    .array(
      z.object({
        productId: z.string().trim().min(1, 'Thiếu mã sản phẩm'),
        variantId: z.string().trim().min(1, 'Thiếu mã màu sắc'),
        size: z.string().trim().max(10).optional().default(''),
        quantity: z.number().int().min(1, 'Số lượng tối thiểu là 1').max(99, 'Số lượng tối đa là 99'),
      })
    )
    .min(1, 'Giỏ hàng không được trống')
    .max(50, 'Số dòng sản phẩm tối đa là 50'),
})
