# SEAGULL HELMETS — Full-Stack E-Commerce & Admin Platform

Website thương mại điện tử song ngữ (**Tiếng Việt / English**) kèm hệ thống quản trị (**Admin Dashboard**) cho cửa hàng mũ bảo hiểm chính hãng **SEAGULL HELMETS** (68 Út Tịch, Tân Bình, TP. Hồ Chí Minh).

---

## Tính năng chính

### Storefront (Khách hàng)
- **Trang chủ & Lookbook:** Video hero, trình diễn danh mục tương tác, sản phẩm nổi bật, 4 bộ sưu tập chiến dịch.
- **Danh mục & Sản phẩm:** Tìm kiếm, lọc đa tiêu chí (danh mục, kích cỡ, nhóm màu, khoảng giá), sắp xếp, phân trang, xem chi tiết với vòng xoay chọn màu 360°.
- **Giỏ hàng & Đặt hàng:** Giỏ hàng drawer lưu trạng thái cục bộ, gộp dòng sản phẩm trùng và tính giá hoàn toàn phía server (`POST /api/orders`).
- **Tin tức, Giới thiệu & Liên hệ:** Lọc bài viết theo chủ đề, gửi yêu cầu tư vấn trực tiếp (`POST /api/contacts`), chuyển đổi ngôn ngữ `VI / EN`.

### Admin Dashboard (`/admin`)
- **Xác thực & Phân quyền RBAC:** Đăng nhập JWT + `bcryptjs`, hỗ trợ 3 vai trò (`super_admin`, `admin`, `staff`), thu hồi token tức thì khi đăng xuất/đổi mật khẩu (`tokenVersion`), bảo vệ brute-force.
- **Dashboard tổng quan:** KPI doanh thu, đơn hàng, sản phẩm, liên hệ, biểu đồ doanh thu 7/14/30 ngày, đơn hàng và nhật ký hoạt động gần đây.
- **Quản lý toàn diện:** CRUD Sản phẩm (kèm biến thể màu & size), Danh mục, Lookbook, Tin tức; cập nhật trạng thái Đơn hàng & Liên hệ; cấu hình Cửa hàng đồng bộ tức thì với Storefront; quản lý Tài khoản Admin & Nhật ký thao tác (`Audit Logs`).
- **Giao diện hiện đại:** Responsive trên Desktop/Tablet/Mobile, hỗ trợ Dark Mode, modal xác nhận và thông báo Toast.

---

## Công nghệ sử dụng

| Tầng | Công nghệ |
|---|---|
| **Frontend** | React 18, React Router 6, Vite 5, Lucide React, CSS thuần (font `Saira` & `Be Vietnam Pro`) |
| **Backend** | Node.js (ESM), Express 4, Zod, Helmet, CORS, Express Rate Limit, `jsonwebtoken`, `bcryptjs` |
| **Database** | MongoDB + Mongoose ODM (MongoDB Atlas / Local) |
| **Media CDN** | Cloudinary (toàn bộ ảnh chuẩn WebP `f_webp,q_auto` & video `q_auto`) |
| **Testing** | `node:test`, `supertest` (19/19 integration & security tests) |
| **Deployment** | Frontend: Vercel · Backend: Render |

---

## Cấu trúc thư mục

```text
seagull-helmet/
├── frontend/                   # React + Vite (Storefront + Admin UI)
│   ├── src/
│   │   ├── admin/              # Giao diện & logic Admin Dashboard (/admin/*)
│   │   ├── components/         # Header, Footer, CartDrawer, ProductCard, ...
│   │   ├── context/            # StoreContext, CartContext
│   │   ├── i18n/               # Song ngữ VI/EN
│   │   ├── pages/              # Home, Products, ProductDetail, Lookbook, News, Contact, ...
│   │   ├── services/           # HTTP client gọi REST API
│   │   └── utils/              # mediaUrl() (Cloudinary) & text helpers
│   ├── .env.example
│   ├── vercel.json             # SPA rewrites cho React Router
│   └── vite.config.js
├── backend/                    # Express + MongoDB RESTful API
│   ├── database/seeds/         # seed.js, seedAdminDemo.js, seedData.json
│   ├── scripts/                # uploadToCloudinary.js (upload media lên Cloudinary)
│   ├── src/
│   │   ├── config/             # env.js, db.js, cloudinary.js
│   │   ├── controllers/        # Public & Admin controllers
│   │   ├── middlewares/        # authMiddleware (JWT/RBAC), validate, rateLimiter, errorHandler
│   │   ├── models/             # Mongoose schemas (9 collections)
│   │   ├── repositories/       # Truy vấn MongoDB
│   │   ├── routes/             # /api/* và /api/admin/*
│   │   ├── services/           # Business logic & auditService
│   │   └── validators/         # Zod schemas
│   ├── tests/                  # api.test.js & admin.test.js
│   └── .env.example
└── README.md
```

---

## Hướng dẫn cài đặt & chạy cục bộ

Yêu cầu: **Node.js >= 20**, **MongoDB** (local hoặc MongoDB Atlas), tài khoản **Cloudinary**.

### 1. Cài đặt dependencies

```bash
cd backend && npm install
cd ../frontend && npm install
```

### 2. Cấu hình biến môi trường

Sao chép `.env.example` thành `.env` ở cả 2 thư mục:

**`backend/.env`:**
```env
PORT=4000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/seagull_helmets
CORS_ORIGIN=http://localhost:5173,http://127.0.0.1:5173
RATE_LIMIT_WINDOW_MS=60000
RATE_LIMIT_MAX=120
WRITE_RATE_LIMIT_MAX=15
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
CLOUDINARY_FOLDER=seagull-helmet
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=12h
ADMIN_DEFAULT_USERNAME=admin
ADMIN_DEFAULT_EMAIL=admin@seagullhelmets.vn
ADMIN_DEFAULT_PASSWORD=ChangeMe@123456
```

**`frontend/.env`:**
```env
VITE_API_URL=/api
VITE_CLOUDINARY_CLOUD_NAME=your_cloud_name
VITE_CLOUDINARY_FOLDER=seagull-helmet
```

### 3. Nạp dữ liệu & khởi chạy

```bash
# Terminal 1 – Backend (http://localhost:4000)
cd backend
npm run seed          # Seed dữ liệu cửa hàng, danh mục, sản phẩm, lookbook, tin tức & Super Admin
npm run seed:demo     # (Tùy chọn) Seed đơn hàng, liên hệ, nhân viên & audit logs mẫu
npm run dev

# Terminal 2 – Frontend (http://localhost:5173)
cd frontend
npm run dev
```

- Storefront: `http://localhost:5173`
- Admin Dashboard: `http://localhost:5173/admin/login`
- Health check API: `http://localhost:4000/api/health`

### 4. Upload ảnh/video lên Cloudinary & Chạy Test

```bash
cd backend
npm run upload:media  # Upload toàn bộ ảnh/video từ frontend/public lên Cloudinary
npm test              # Chạy 19 integration & security tests
```

---

## RESTful API chính

### Public API (`/api/*`)
| Method | Endpoint | Mô tả |
|---|---|---|
| `GET` | `/api/health` | Kiểm tra trạng thái server & kết nối MongoDB |
| `GET` | `/api/store` | Thông tin cửa hàng, MXH, bản đồ, giờ mở cửa |
| `GET` | `/api/categories` | Danh sách danh mục kèm thống kê số SP, số màu, giá từ |
| `GET` | `/api/products` | Lọc, tìm kiếm, sắp xếp, phân trang sản phẩm |
| `GET` | `/api/products/:id` | Chi tiết sản phẩm, sản phẩm liên quan & spotlight |
| `GET` | `/api/collections` | Danh sách bộ sưu tập Lookbook |
| `GET` | `/api/news`, `/api/news/:id` | Danh sách & chi tiết bài viết tin tức |
| `POST` | `/api/orders` | Tạo đơn đặt hàng mới (tính giá phía server) |
| `POST` | `/api/contacts` | Gửi yêu cầu liên hệ / tư vấn |

### Admin API (`/api/admin/*` — yêu cầu `Authorization: Bearer <JWT>`)
- **Auth:** `POST /auth/login`, `GET /auth/me`, `POST /auth/change-password`, `POST /auth/logout`
- **Dashboard:** `GET /dashboard?days=7|14|30`
- **Vận hành:** `GET/PATCH/DELETE /orders`, `GET/PATCH/DELETE /contacts`, `GET/PUT /store`
- **Nội dung:** CRUD `/products`, `/categories`, `/collections`, `/news`
- **Hệ thống:** CRUD & reset mật khẩu `/users`, xem `/audit-logs`

---

## Triển khai Production

- **Backend (Render):**
  - Root Directory: `backend`
  - Build Command: `npm install`
  - Start Command: `npm start`
  - Thiết lập đủ biến môi trường (`MONGODB_URI`, `CORS_ORIGIN`, `JWT_SECRET`, `CLOUDINARY_*`, `NODE_ENV=production`).
- **Frontend (Vercel):**
  - Root Directory: `frontend` · Framework Preset: `Vite`
  - Build Command: `npm run build` · Output Directory: `dist`
  - Biến môi trường: `VITE_API_URL=https://<backend-domain>/api`, `VITE_CLOUDINARY_CLOUD_NAME`, `VITE_CLOUDINARY_FOLDER=seagull-helmet`.
