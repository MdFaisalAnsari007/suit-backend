import { Request, Response } from 'express';
import Razorpay from 'razorpay';
import crypto from 'crypto';
import Order from '../models/Order';
import Product from '../models/Product';
import AppError from '../utils/AppError';
import asyncHandler from '../utils/asyncHandler';
import { AuthRequest } from '../middleware/auth.middleware';
import mongoose from 'mongoose';

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID as string,
  key_secret: process.env.RAZORPAY_KEY_SECRET as string,
});

// ─── Helper: Decrement stock for each ordered item ───────────────
async function syncInventory(items: { product: string; quantity: number }[]) {
  const bulkOps = items.map(item => ({
    updateOne: {
      filter: { _id: item.product },
      update: { $inc: { stock: -item.quantity } },
    },
  }));
  if (bulkOps.length > 0) {
    await Product.bulkWrite(bulkOps);
  }
}

// @desc    Create Razorpay order
// @route   POST /api/orders/razorpay
export const createRazorpayOrder = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { amount } = req.body;
  const options = {
    amount: Math.round(amount * 100), // paise
    currency: 'INR',
    receipt: `receipt_${Date.now()}`,
  };
  const order = await razorpay.orders.create(options);
  res.json({ success: true, order });
});

// @desc    Verify Razorpay payment & create order
// @route   POST /api/orders/verify-payment
export const verifyPayment = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature, orderData } = req.body;

  const body = razorpay_order_id + '|' + razorpay_payment_id;
  const expectedSignature = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET as string)
    .update(body)
    .digest('hex');

  if (expectedSignature !== razorpay_signature) {
    throw new AppError('Payment verification failed.', 400);
  }

  const order = await Order.create({
    ...orderData,
    user: req.user!._id,
    isPaid: true,
    paidAt: new Date(),
    paymentResult: { razorpay_order_id, razorpay_payment_id, razorpay_signature },
    status: 'confirmed',
  });

  // Sync inventory
  if (orderData?.items?.length) {
    await syncInventory(orderData.items);
  }

  res.status(201).json({ success: true, order });
});

// @desc    Create COD order
// @route   POST /api/orders
export const createOrder = asyncHandler(async (req: AuthRequest, res: Response) => {
  const order = await Order.create({
    ...req.body,
    user: req.user!._id,
    status: 'pending',
    paymentMethod: req.body.paymentMethod || 'cod',
  });

  // Sync inventory for COD orders too
  if (req.body.items?.length) {
    await syncInventory(req.body.items);
  }

  res.status(201).json({ success: true, order });
});

// @desc    Get logged-in user's orders
// @route   GET /api/orders/my
export const getMyOrders = asyncHandler(async (req: AuthRequest, res: Response) => {
  const orders = await Order.find({ user: req.user!._id }).sort({ createdAt: -1 });
  res.json({ success: true, orders });
});

// @desc    Get single order
// @route   GET /api/orders/:id
export const getOrderById = asyncHandler(async (req: AuthRequest, res: Response) => {
  const order = await Order.findById(req.params.id).populate('user', 'name email');
  if (!order) throw new AppError('Order not found.', 404);

  // Type-safe user ID comparison — order.user may be ObjectId or populated object
  const orderUserId = (order.user as any)?._id ?? order.user;
  const isOwner = orderUserId?.toString() === req.user!._id.toString();
  const isAdmin = req.user!.role === 'admin';

  if (!isOwner && !isAdmin) {
    throw new AppError('Not authorized.', 403);
  }

  res.json({ success: true, order });
});

// @desc    Get all orders (admin)
// @route   GET /api/orders
export const getAllOrders = asyncHandler(async (_req: Request, res: Response) => {
  const orders = await Order.find()
    .populate('user', 'name email')
    .sort({ createdAt: -1 });
  const total = await Order.countDocuments();
  const revenue = await Order.aggregate([
    { $match: { status: { $ne: 'cancelled' } } },
    { $group: { _id: null, total: { $sum: '$totalPrice' } } },
  ]);
  res.json({ success: true, orders, total, revenue: revenue[0]?.total || 0 });
});

// @desc    Update order status (admin)
// @route   PUT /api/orders/:id/status
export const updateOrderStatus = asyncHandler(async (req: Request, res: Response) => {
  const { status, trackingNumber } = req.body;
  const order = await Order.findByIdAndUpdate(
    req.params.id,
    {
      status,
      ...(trackingNumber && { trackingNumber }),
      ...(status === 'delivered' && { deliveredAt: new Date() }),
    },
    { new: true }
  );
  if (!order) throw new AppError('Order not found.', 404);
  res.json({ success: true, order });
});

// @desc    Admin dashboard stats
// @route   GET /api/orders/stats/dashboard
export const getDashboardStats = asyncHandler(async (_req: Request, res: Response) => {
  const [
    totalOrders,
    pendingOrders,
    totalProducts,
    revenueData,
    recentOrders,
    monthlyRevenue,
  ] = await Promise.all([
    Order.countDocuments(),
    Order.countDocuments({ status: 'pending' }),
    Product.countDocuments(),
    Order.aggregate([{ $match: { status: { $ne: 'cancelled' } } }, { $group: { _id: null, total: { $sum: '$totalPrice' } } }]),
    Order.find().sort({ createdAt: -1 }).limit(5).populate('user', 'name email'),
    Order.aggregate([
      { $match: { status: { $ne: 'cancelled' } } },
      {
        $group: {
          _id: { month: { $month: '$createdAt' }, year: { $year: '$createdAt' } },
          revenue: { $sum: '$totalPrice' },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': -1, '_id.month': -1 } },
      { $limit: 6 },
    ]),
  ]);

  res.json({
    success: true,
    stats: {
      totalOrders,
      pendingOrders,
      totalProducts,
      totalRevenue: revenueData[0]?.total || 0,
      recentOrders,
      monthlyRevenue,
    },
  });
});
