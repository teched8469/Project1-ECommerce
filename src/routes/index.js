import { Router } from 'express';
import { authenticate, optionalAuth, requireRole } from '../middleware/auth.js';
import { issueCsrf } from '../middleware/csrf.js';
import { authLimiter } from '../middleware/rateLimiters.js';
import { upload, verifyImages } from '../middleware/upload.js';
import * as auth from '../controllers/auth.controller.js';
import * as cat from '../controllers/catalog.controller.js';
import * as cust from '../controllers/customer.controller.js';
import * as admin from '../controllers/admin.controller.js';

const router = Router();

// ----- Auth -----
router.get('/auth/csrf', issueCsrf);
router.get('/auth/me', optionalAuth, auth.me);
router.post('/auth/register', authLimiter, auth.register);
router.post('/auth/login', authLimiter, auth.login);
router.post('/auth/admin-login', authLimiter, auth.adminLogin);
router.post('/auth/logout', auth.logout);
router.post('/auth/forgot-password', authLimiter, auth.forgotPassword);
router.post('/auth/reset-password', authLimiter, auth.resetPassword);

// ----- Public (visitors) -----
router.get('/home', cat.homeData);
router.get('/settings', cat.publicSettings);
router.get('/products', cat.listProducts);
router.get('/products/:idOrSlug', cat.getProduct);
router.get('/categories', cat.listCategories);
router.get('/categories/:slug', cat.getCategory);

// ----- Customer (must be logged in as CUSTOMER) -----
const customer = Router();
customer.use(authenticate, requireRole('CUSTOMER'));
customer.put('/profile', cust.updateProfile);
customer.put('/password', cust.changePassword);
customer.get('/addresses', cust.listAddresses);
customer.post('/addresses', cust.createAddress);
customer.put('/addresses/:id', cust.updateAddress);
customer.delete('/addresses/:id', cust.deleteAddress);
customer.get('/cart', cust.getCart);
customer.post('/cart/items', cust.addToCart);
customer.put('/cart/items/:productId', cust.updateCartItem);
customer.delete('/cart/items/:productId', cust.removeCartItem);
customer.post('/orders', cust.placeOrder);
customer.get('/orders', cust.listOrders);
customer.get('/orders/:id', cust.getOrder);
customer.get('/orders/:id/invoice', cust.downloadInvoice);
customer.post('/orders/:id/cancel', cust.cancelOrder);
customer.post('/products/:productId/reviews', cust.submitReview);
router.use('/me', customer);

// ----- Admin (must be logged in as ADMIN) -----
const adm = Router();
adm.use(authenticate, requireRole('ADMIN'));
const images = (field, max) => [upload.array(field, max), verifyImages];
adm.get('/dashboard', admin.dashboard);
adm.get('/categories', admin.adminListCategories);
adm.get('/categories/:id', admin.adminGetCategory);
adm.post('/categories', upload.single('image'), verifyImages, admin.createCategory);
adm.put('/categories/:id', upload.single('image'), verifyImages, admin.updateCategory);
adm.delete('/categories/:id', admin.deleteCategory);
adm.get('/products', admin.adminListProducts);
adm.get('/products/:id', admin.adminGetProduct);
adm.post('/products', ...images('images', 8), admin.createProduct);
adm.put('/products/:id', ...images('images', 8), admin.updateProduct);
adm.delete('/products/:id', admin.deleteProduct);
adm.get('/customers', admin.listCustomers);
adm.get('/customers/:id', admin.getCustomer);
adm.patch('/customers/:id/status', admin.setCustomerStatus);
adm.get('/orders', admin.adminListOrders);
adm.get('/orders/:id', admin.adminGetOrder);
adm.get('/orders/:id/invoice', admin.adminInvoice);
adm.patch('/orders/:id/status', admin.adminSetStatus);
adm.patch('/orders/:id/payment', admin.adminSetPayment);
adm.get('/settings', admin.adminGetSettings);
adm.put('/settings', upload.fields([{ name: 'logo', maxCount: 1 }, { name: 'heroImage', maxCount: 1 }, { name: 'promoImage', maxCount: 1 }]), verifyImages, admin.adminSaveSettings);
router.use('/admin', adm);

export default router;
