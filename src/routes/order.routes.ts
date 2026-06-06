import { Router } from 'express';
import {
  createOrder,
  getMyOrders,
  getOrderById,
  getAllOrders,
  updateOrderStatus,
  createRazorpayOrder,
  verifyPayment,
  getDashboardStats,
} from '../controllers/order.controller';
import { protect } from '../middleware/auth.middleware';
import { adminOnly } from '../middleware/admin.middleware';

const router = Router();

// ── Static routes MUST come before /:id param routes ──

// Admin stats (must be before GET /)
router.get('/stats/dashboard', protect, adminOnly, getDashboardStats);

// User's own orders
router.get('/my', protect, getMyOrders);

// Payment routes
router.post('/razorpay', protect, createRazorpayOrder);
router.post('/verify-payment', protect, verifyPayment);

// COD order creation
router.post('/', protect, createOrder);

// Admin: all orders
router.get('/', protect, adminOnly, getAllOrders);

// Param routes last
router.get('/:id', protect, getOrderById);
router.put('/:id/status', protect, adminOnly, updateOrderStatus);

export default router;
