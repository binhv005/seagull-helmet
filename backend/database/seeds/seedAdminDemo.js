import bcrypt from 'bcryptjs'
import { connectDb, closeDb } from '../../src/config/db.js'
import { Product } from '../../src/models/Product.js'
import { Order } from '../../src/models/Order.js'
import { ContactMessage } from '../../src/models/ContactMessage.js'
import { AdminUser } from '../../src/models/AdminUser.js'
import { AuditLog } from '../../src/models/AuditLog.js'

const daysAgo = (days, hour = 10, minute = 15) => {
  const d = new Date()
  d.setDate(d.getDate() - days)
  d.setHours(hour, minute, 0, 0)
  return d
}

const formatCodeDate = (date) => {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}${m}${d}`
}

async function main() {
  await connectDb()

  const products = await Product.find({}).lean()
  if (!products.length) {
    throw new Error('Chưa có sản phẩm trong MongoDB. Hãy chạy "npm run seed" trước.')
  }
  const prodById = new Map(products.map((p) => [p.id, p]))

  // 1. Seed additional Admin users (1 admin + 1 staff) if not present
  const extraAdmins = [
    {
      username: 'manager',
      email: 'manager@seagullhelmets.vn',
      fullName: 'Nguyễn Minh Quân',
      password: 'Manager@123',
      role: 'admin',
      isActive: true,
      lastLoginAt: daysAgo(0, 9, 20),
    },
    {
      username: 'staff01',
      email: 'cskh@seagullhelmets.vn',
      fullName: 'Trần Thu Thảo',
      password: 'Staff@123',
      role: 'staff',
      isActive: true,
      lastLoginAt: daysAgo(0, 8, 45),
    },
  ]

  let createdAdmins = 0
  for (const acc of extraAdmins) {
    const exists = await AdminUser.findOne({ username: acc.username }).lean()
    if (!exists) {
      const passwordHash = await bcrypt.hash(acc.password, 10)
      await AdminUser.create({
        username: acc.username,
        email: acc.email,
        fullName: acc.fullName,
        passwordHash,
        role: acc.role,
        isActive: acc.isActive,
        lastLoginAt: acc.lastLoginAt,
      })
      createdAdmins++
    }
  }

  // 2. Seed realistic Orders across the last 14 days
  const sampleOrders = [
    {
      daysBack: 13,
      codeSuffix: 'A101',
      name: 'Nguyễn Hoàng Nam',
      phone: '0903112233',
      address: '124 Lê Văn Sỹ, Phú Nhuận, TP.HCM',
      note: 'Gọi trước khi giao 15 phút',
      status: 'completed',
      lines: [{ productId: 'tw-500tx-fc-mexican-butcher', qty: 1, size: 'L' }],
    },
    {
      daysBack: 12,
      codeSuffix: 'B204',
      name: 'Trần Minh Anh',
      phone: '0918445566',
      address: '45 Nguyễn Đình Chiểu, Quận 3, TP.HCM',
      note: '',
      status: 'completed',
      lines: [
        { productId: 'tw-786-city', qty: 1, size: 'M' },
        { productId: 'bubble-visor', qty: 1, size: '' },
      ],
    },
    {
      daysBack: 11,
      codeSuffix: 'C309',
      name: 'Lê Quốc Bảo',
      phone: '0937778899',
      address: '89 Cộng Hòa, Tân Bình, TP.HCM',
      note: 'Giao giờ hành chính',
      status: 'completed',
      lines: [{ productId: 'tw-786-flying-tigers', qty: 1, size: 'XL' }],
    },
    {
      daysBack: 10,
      codeSuffix: 'D412',
      name: 'Phạm Thị Lan Hương',
      phone: '0982123456',
      address: '210 Điện Biên Phủ, Bình Thạnh, TP.HCM',
      note: '',
      status: 'cancelled',
      lines: [{ productId: 'tw-863', qty: 1, size: 'M' }],
    },
    {
      daysBack: 9,
      codeSuffix: 'E518',
      name: 'Võ Thành Đạt',
      phone: '0909554433',
      address: '15 Phan Xích Long, Phú Nhuận, TP.HCM',
      note: 'Đóng gói kỹ giúp mình làm quà tặng',
      status: 'completed',
      lines: [
        { productId: 'tw-500tx-f', qty: 2, size: 'L' },
        { productId: 'helmet-stand', qty: 1, size: '' },
      ],
    },
    {
      daysBack: 8,
      codeSuffix: 'F621',
      name: 'Đặng Ngọc Trinh',
      phone: '0932667788',
      address: '72 Thảo Điền, TP. Thủ Đức, TP.HCM',
      note: '',
      status: 'completed',
      lines: [{ productId: 'tw-780-cartoon', qty: 2, size: 'S' }],
    },
    {
      daysBack: 7,
      codeSuffix: 'A725',
      name: 'Bùi Đức Thắng',
      phone: '0977889900',
      address: '302 Cách Mạng Tháng 8, Quận 10, TP.HCM',
      note: 'Kiểm tra size XL kỹ giúp shop',
      status: 'completed',
      lines: [{ productId: 'tw-980', qty: 1, size: 'XL' }],
    },
    {
      daysBack: 6,
      codeSuffix: 'B830',
      name: 'Hoàng Gia Huy',
      phone: '0912334455',
      address: '18A Nguyễn Thị Minh Khai, Quận 1, TP.HCM',
      note: '',
      status: 'completed',
      lines: [
        { productId: 'tw-786-artisan', qty: 1, size: 'L' },
        { productId: 'bubble-visor', qty: 1, size: '' },
      ],
    },
    {
      daysBack: 5,
      codeSuffix: 'C934',
      name: 'Ngô Thanh Vân',
      phone: '0908223344',
      address: '55 Hoàng Văn Thụ, Tân Bình, TP.HCM',
      note: 'Nhận tại sảnh tòa nhà',
      status: 'completed',
      lines: [{ productId: 'tw-777p', qty: 2, size: 'M' }],
    },
    {
      daysBack: 4,
      codeSuffix: 'D140',
      name: 'Phan Anh Tuấn',
      phone: '0945667788',
      address: '190 Võ Văn Ngân, TP. Thủ Đức, TP.HCM',
      note: '',
      status: 'shipping',
      lines: [{ productId: 'tw-500tx-fc', qty: 1, size: 'L' }],
    },
    {
      daysBack: 3,
      codeSuffix: 'E245',
      name: 'Đinh Thị Mai Phương',
      phone: '0963778899',
      address: '88 Nguyễn Văn Trỗi, Phú Nhuận, TP.HCM',
      note: 'Giao buổi chiều sau 14h',
      status: 'shipping',
      lines: [
        { productId: 'tw-786-wind-rider', qty: 1, size: 'M' },
        { productId: 'helmet-stand', qty: 1, size: '' },
      ],
    },
    {
      daysBack: 2,
      codeSuffix: 'F351',
      name: 'Lý Quang Vinh',
      phone: '0906889911',
      address: '412 Sư Vạn Hạnh, Quận 10, TP.HCM',
      note: '',
      status: 'confirmed',
      lines: [{ productId: 'tw-500tx-fc-mexican-butcher', qty: 1, size: 'XL' }],
    },
    {
      daysBack: 1,
      codeSuffix: 'A458',
      name: 'Trương Quốc Khánh',
      phone: '0938990011',
      address: '66 Út Tịch, Tân Bình, TP.HCM',
      note: 'Khách gần showroom, giao nhanh trong ngày',
      status: 'confirmed',
      lines: [
        { productId: 'tw-786-city', qty: 2, size: 'L' },
        { productId: 'bubble-visor', qty: 2, size: '' },
      ],
    },
    {
      daysBack: 1,
      codeSuffix: 'B562',
      name: 'Nguyễn Thùy Dung',
      phone: '0919001122',
      address: '250 Pasteur, Quận 3, TP.HCM',
      note: '',
      status: 'pending',
      lines: [{ productId: 'tw-863', qty: 1, size: 'M' }],
    },
    {
      daysBack: 0,
      codeSuffix: 'C670',
      name: 'Đỗ Hữu Phước',
      phone: '0902445566',
      address: '115 Hai Bà Trưng, Quận 1, TP.HCM',
      note: 'Cần xuất hóa đơn VAT cho công ty',
      status: 'pending',
      lines: [
        { productId: 'tw-786-flying-tigers', qty: 2, size: 'L' },
        { productId: 'tw-500tx-f', qty: 1, size: 'M' },
      ],
    },
    {
      daysBack: 0,
      codeSuffix: 'D779',
      name: 'Huỳnh Tấn Phát',
      phone: '0988776655',
      address: '33 Nguyễn Hữu Cảnh, Bình Thạnh, TP.HCM',
      note: 'Tư vấn thêm kính râm gắn mũ 3/4',
      status: 'pending',
      lines: [{ productId: 'tw-786-artisan-stripe', qty: 1, size: 'L' }],
    },
  ]

  let createdOrders = 0
  for (let i = 0; i < sampleOrders.length; i++) {
    const o = sampleOrders[i]
    const createdAt = daysAgo(o.daysBack, 9 + (i % 9), (i * 11) % 60)
    const orderCode = `SG-${formatCodeDate(createdAt)}-${o.codeSuffix}`

    const exists = await Order.findOne({ orderCode }).lean()
    if (exists) continue

    const items = []
    let subtotal = 0
    for (const line of o.lines) {
      const prod = prodById.get(line.productId) || products[i % products.length]
      const variant = prod.variants[i % prod.variants.length] || prod.variants[0]
      const size = prod.sizes.length ? (prod.sizes.includes(line.size) ? line.size : prod.sizes[0]) : ''
      const lineTotal = prod.price * line.qty
      subtotal += lineTotal
      items.push({
        productId: prod.id,
        variantId: variant.id,
        productNameVi: prod.name.vi,
        productNameEn: prod.name.en,
        variantColorVi: variant.color.vi,
        variantColorEn: variant.color.en,
        variantImage: variant.image,
        size,
        unitPrice: prod.price,
        quantity: line.qty,
        lineTotal,
      })
    }

    await Order.collection.insertOne({
      orderCode,
      customerName: o.name,
      customerPhone: o.phone,
      customerAddress: o.address,
      note: o.note,
      subtotal,
      totalAmount: subtotal,
      status: o.status,
      items,
      createdAt,
      updatedAt: createdAt,
    })
    createdOrders++
  }

  // 3. Seed realistic Contact Messages
  const sampleContacts = [
    {
      name: 'Phạm Minh Khoa',
      phone: '0905123789',
      email: 'khoa.pham@gmail.com',
      topic: 'full-face',
      message: 'Vòng đầu mình 59cm thì nên chọn size L hay XL cho dòng TW-500TX Fullface ạ?',
      status: 'new',
      daysBack: 0,
    },
    {
      name: 'Nguyễn Ngọc Ánh',
      phone: '0933456123',
      email: 'ngocanh.design@gmail.com',
      topic: 'three-quarter',
      message: 'Shop cho mình hỏi mẫu TW-786 Flying Tigers màu kem có sẵn tại showroom Út Tịch không để chiều mình ghé thử?',
      status: 'new',
      daysBack: 0,
    },
    {
      name: 'Lê Thanh Sơn',
      phone: '0914789456',
      email: 'son.le@company.vn',
      topic: 'wholesale',
      message: 'Bên công ty mình cần đặt 25 mũ 3/4 in logo cho sự kiện roadshow tháng tới, shop báo giá chiết khấu giúp mình.',
      status: 'in_progress',
      daysBack: 1,
    },
    {
      name: 'Trần Văn Hải',
      phone: '0989321654',
      email: '',
      topic: 'accessories',
      message: 'Kính Bubble Visor có gắn vừa cho mũ TW-786 City không shop? Mình muốn mua thêm kính khói.',
      status: 'in_progress',
      daysBack: 2,
    },
    {
      name: 'Vũ Thị Cẩm Tú',
      phone: '0907654321',
      email: 'camtu.vu@gmail.com',
      topic: 'warranty',
      message: 'Mũ mình mua tháng trước bị lỏng nút bấm kính, mang ra showroom có được bảo hành miễn phí không?',
      status: 'resolved',
      daysBack: 4,
    },
    {
      name: 'Đoàn Quốc Trung',
      phone: '0968112244',
      email: 'trung.doan@gmail.com',
      topic: 'large-size',
      message: 'Mình vòng đầu 62cm, shop tư vấn giúp các mẫu có size XXL hoặc XXXL đội thoải mái đi tour xa.',
      status: 'resolved',
      daysBack: 6,
    },
  ]

  let createdContacts = 0
  for (const c of sampleContacts) {
    const exists = await ContactMessage.findOne({ phone: c.phone, topic: c.topic }).lean()
    if (exists) continue
    const createdAt = daysAgo(c.daysBack, 11, 30)
    await ContactMessage.collection.insertOne({
      name: c.name,
      phone: c.phone,
      email: c.email,
      topic: c.topic,
      message: c.message,
      status: c.status,
      createdAt,
      updatedAt: createdAt,
    })
    createdContacts++
  }

  // 4. Seed realistic Audit Logs
  const superAdmin = await AdminUser.findOne({ username: 'admin' }).lean()
  const manager = await AdminUser.findOne({ username: 'manager' }).lean()
  const staff = await AdminUser.findOne({ username: 'staff01' }).lean()

  const existingLogs = await AuditLog.countDocuments()
  let createdLogs = 0
  if (existingLogs < 5) {
    const logs = [
      {
        actor: superAdmin,
        action: 'LOGIN',
        resource: 'auth',
        summary: 'admin đăng nhập hệ thống quản trị',
        daysBack: 2,
      },
      {
        actor: manager || superAdmin,
        action: 'UPDATE',
        resource: 'products',
        resourceId: 'tw-500tx-fc-mexican-butcher',
        summary: 'Cập nhật hình ảnh WebP Cloudinary cho TW-500TX FC Mexican Butcher',
        daysBack: 2,
      },
      {
        actor: staff || superAdmin,
        action: 'UPDATE_STATUS',
        resource: 'contacts',
        summary: 'Cập nhật liên hệ của "Vũ Thị Cẩm Tú": in_progress → resolved',
        daysBack: 1,
      },
      {
        actor: manager || superAdmin,
        action: 'UPDATE_STATUS',
        resource: 'orders',
        summary: 'Đổi trạng thái đơn hàng: pending → shipping',
        daysBack: 1,
      },
      {
        actor: staff || superAdmin,
        action: 'UPDATE_STATUS',
        resource: 'orders',
        summary: 'Xác nhận đơn hàng mới từ khách hàng gần showroom Út Tịch',
        daysBack: 0,
      },
      {
        actor: superAdmin,
        action: 'UPDATE',
        resource: 'store_settings',
        resourceId: 'default',
        summary: 'Đồng bộ thông tin cửa hàng SEAGULL HELMETS',
        daysBack: 0,
      },
    ]

    for (const l of logs) {
      if (!l.actor) continue
      const createdAt = daysAgo(l.daysBack, 14, 10)
      await AuditLog.collection.insertOne({
        actorId: l.actor._id,
        actorUsername: l.actor.username,
        actorRole: l.actor.role,
        action: l.action,
        resource: l.resource,
        resourceId: l.resourceId || '',
        summary: l.summary,
        meta: {},
        ip: '127.0.0.1',
        createdAt,
      })
      createdLogs++
    }
  }

  console.log('Seeded Admin demo data:', {
    createdAdmins,
    createdOrders,
    createdContacts,
    createdLogs,
  })
}

main()
  .catch((err) => {
    console.error(err)
    process.exitCode = 1
  })
  .finally(() => closeDb())
