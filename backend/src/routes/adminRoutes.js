import { Router } from 'express'
import { requireAuth, requireRole } from '../middlewares/authMiddleware.js'
import { authRateLimiter } from '../middlewares/rateLimiter.js'
import { validate } from '../middlewares/validate.js'
import {
  adminListQuerySchema,
  adminLoginSchema,
  changePasswordSchema,
  createAdminUserSchema,
  resetAdminPasswordSchema,
  updateAdminUserSchema,
  updateCategorySchema,
  updateCollectionSchema,
  updateContactStatusSchema,
  updateNewsSchema,
  updateOrderStatusSchema,
  updateProductSchema,
  updateStoreSchema,
  upsertCategorySchema,
  upsertCollectionSchema,
  upsertNewsSchema,
  upsertProductSchema,
} from '../validators/adminValidator.js'
import { adminAuthController } from '../controllers/adminAuthController.js'
import { adminDashboardController } from '../controllers/adminDashboardController.js'
import { adminCatalogController } from '../controllers/adminCatalogController.js'
import { adminOperationsController } from '../controllers/adminOperationsController.js'
import { adminSystemController } from '../controllers/adminSystemController.js'

const router = Router()

// Public auth endpoint
router.post('/auth/login', authRateLimiter, validate(adminLoginSchema, 'body'), adminAuthController.login)

// All routes below require valid Admin JWT
router.use(requireAuth)

// Auth profile
router.get('/auth/me', adminAuthController.me)
router.post('/auth/change-password', validate(changePasswordSchema, 'body'), adminAuthController.changePassword)
router.post('/auth/logout', adminAuthController.logout)

// Dashboard (all authenticated admin roles)
router.get('/dashboard', validate(adminListQuerySchema, 'query'), adminDashboardController.getOverview)

// Orders
router.get('/orders', validate(adminListQuerySchema, 'query'), adminOperationsController.listOrders)
router.get('/orders/:id', adminOperationsController.getOrder)
router.patch(
  '/orders/:id/status',
  requireRole('super_admin', 'admin', 'staff'),
  validate(updateOrderStatusSchema, 'body'),
  adminOperationsController.updateOrderStatus
)
router.delete('/orders/:id', requireRole('super_admin', 'admin'), adminOperationsController.deleteOrder)

// Contacts
router.get('/contacts', validate(adminListQuerySchema, 'query'), adminOperationsController.listContacts)
router.patch(
  '/contacts/:id/status',
  requireRole('super_admin', 'admin', 'staff'),
  validate(updateContactStatusSchema, 'body'),
  adminOperationsController.updateContactStatus
)
router.delete('/contacts/:id', requireRole('super_admin', 'admin'), adminOperationsController.deleteContact)

// Categories
router.get('/categories', adminCatalogController.listCategories)
router.post(
  '/categories',
  requireRole('super_admin', 'admin'),
  validate(upsertCategorySchema, 'body'),
  adminCatalogController.createCategory
)
router.put(
  '/categories/:id',
  requireRole('super_admin', 'admin'),
  validate(updateCategorySchema, 'body'),
  adminCatalogController.updateCategory
)
router.delete('/categories/:id', requireRole('super_admin', 'admin'), adminCatalogController.deleteCategory)

// Products
router.get('/products', validate(adminListQuerySchema, 'query'), adminCatalogController.listProducts)
router.get('/products/:id', adminCatalogController.getProduct)
router.post(
  '/products',
  requireRole('super_admin', 'admin'),
  validate(upsertProductSchema, 'body'),
  adminCatalogController.createProduct
)
router.put(
  '/products/:id',
  requireRole('super_admin', 'admin'),
  validate(updateProductSchema, 'body'),
  adminCatalogController.updateProduct
)
router.delete('/products/:id', requireRole('super_admin', 'admin'), adminCatalogController.deleteProduct)

// Collections (Lookbook)
router.get('/collections', adminCatalogController.listCollections)
router.post(
  '/collections',
  requireRole('super_admin', 'admin'),
  validate(upsertCollectionSchema, 'body'),
  adminCatalogController.createCollection
)
router.put(
  '/collections/:id',
  requireRole('super_admin', 'admin'),
  validate(updateCollectionSchema, 'body'),
  adminCatalogController.updateCollection
)
router.delete('/collections/:id', requireRole('super_admin', 'admin'), adminCatalogController.deleteCollection)

// News
router.get('/news', validate(adminListQuerySchema, 'query'), adminCatalogController.listNews)
router.post(
  '/news',
  requireRole('super_admin', 'admin'),
  validate(upsertNewsSchema, 'body'),
  adminCatalogController.createNews
)
router.put(
  '/news/:id',
  requireRole('super_admin', 'admin'),
  validate(updateNewsSchema, 'body'),
  adminCatalogController.updateNews
)
router.delete('/news/:id', requireRole('super_admin', 'admin'), adminCatalogController.deleteNews)

// Store Settings
router.get('/store', adminOperationsController.getStore)
router.put(
  '/store',
  requireRole('super_admin', 'admin'),
  validate(updateStoreSchema, 'body'),
  adminOperationsController.updateStore
)

// Admin Users (RBAC protected)
router.get('/users', requireRole('super_admin', 'admin'), validate(adminListQuerySchema, 'query'), adminSystemController.listUsers)
router.get('/users/:id', requireRole('super_admin', 'admin'), adminSystemController.getUser)
router.post(
  '/users',
  requireRole('super_admin'),
  validate(createAdminUserSchema, 'body'),
  adminSystemController.createUser
)
router.put(
  '/users/:id',
  requireRole('super_admin'),
  validate(updateAdminUserSchema, 'body'),
  adminSystemController.updateUser
)
router.patch(
  '/users/:id/password',
  requireRole('super_admin'),
  validate(resetAdminPasswordSchema, 'body'),
  adminSystemController.resetUserPassword
)
router.delete('/users/:id', requireRole('super_admin'), adminSystemController.deleteUser)

// Audit Logs
router.get('/audit-logs', requireRole('super_admin', 'admin'), validate(adminListQuerySchema, 'query'), adminSystemController.listAuditLogs)

export default router
