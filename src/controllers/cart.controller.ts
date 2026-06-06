import { Request, Response } from 'express';
import Cart from '../models/Cart';
import asyncHandler from '../utils/asyncHandler';
import { AuthRequest } from '../middleware/auth.middleware';

// @desc    Get user's cart
// @route   GET /api/cart
export const getCart = asyncHandler(async (req: AuthRequest, res: Response) => {
  let cart = await Cart.findOne({ user: req.user!._id }).populate('items.product', 'name images price stock');
  if (!cart) {
    cart = await Cart.create({ user: req.user!._id, items: [] });
  }
  res.json({ success: true, cart });
});

// @desc    Sync full cart (replace server cart with client cart)
// @route   PUT /api/cart/sync
export const syncCart = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { items } = req.body;
  const cart = await Cart.findOneAndUpdate(
    { user: req.user!._id },
    { items: items || [], user: req.user!._id },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  res.json({ success: true, cart });
});

// @desc    Add item to cart
// @route   POST /api/cart
export const addToCart = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { product, name, image, price, quantity, size, color } = req.body;

  let cart = await Cart.findOne({ user: req.user!._id });
  if (!cart) {
    cart = await Cart.create({ user: req.user!._id, items: [] });
  }

  const existingIndex = cart.items.findIndex(
    (i) => i.product.toString() === product && i.size === size && i.color === color
  );

  if (existingIndex >= 0) {
    cart.items[existingIndex].quantity += quantity || 1;
  } else {
    cart.items.push({ product, name, image, price, quantity: quantity || 1, size, color } as any);
  }

  await cart.save();
  res.json({ success: true, cart });
});

// @desc    Update item quantity
// @route   PUT /api/cart/:itemId
export const updateCartItem = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { quantity } = req.body;
  const cart = await Cart.findOne({ user: req.user!._id });
  if (!cart) return res.status(404).json({ success: false, message: 'Cart not found' });

  // const item = cart.items.id(req.params.itemId);
  const item = cart.items.find(
    (i: any) => i._id?.toString() === req.params.itemId
  );
  if (!item) return res.status(404).json({ success: false, message: 'Item not found' });

  // if (quantity <= 0) {
  //   item.deleteOne();
  // } else {
  //   item.quantity = quantity;
  // }
  if (quantity <= 0) {
    cart.items = cart.items.filter(
      (i: any) => i._id?.toString() !== req.params.itemId
    ) as any;
  } else {
    item.quantity = quantity;
  }

  await cart.save();
  res.json({ success: true, cart });
});

// @desc    Remove item from cart
// @route   DELETE /api/cart/:itemId
export const removeFromCart = asyncHandler(async (req: AuthRequest, res: Response) => {
  const cart = await Cart.findOne({ user: req.user!._id });
  if (!cart) return res.status(404).json({ success: false, message: 'Cart not found' });

  // cart.items = cart.items.filter((i) => i._id?.toString() !== req.params.itemId) as any;
  cart.items = cart.items.filter(
    (i: any) => i._id?.toString() !== req.params.itemId
  ) as any;
  await cart.save();
  res.json({ success: true, cart });
});

// @desc    Clear cart
// @route   DELETE /api/cart
export const clearCart = asyncHandler(async (req: AuthRequest, res: Response) => {
  await Cart.findOneAndUpdate({ user: req.user!._id }, { items: [] });
  res.json({ success: true, message: 'Cart cleared.' });
});
