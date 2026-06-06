import { Request, Response } from 'express';
import User from '../models/User';
import AppError from '../utils/AppError';
import asyncHandler from '../utils/asyncHandler';
import { AuthRequest } from '../middleware/auth.middleware';

// @desc    Get all users (admin)
// @route   GET /api/users
export const getAllUsers = asyncHandler(async (_req: Request, res: Response) => {
  const users = await User.find().select('-password').sort({ createdAt: -1 });
  res.json({ success: true, users, total: users.length });
});

// @desc    Get single user (admin)
// @route   GET /api/users/:id
export const getUserById = asyncHandler(async (req: Request, res: Response) => {
  const user = await User.findById(req.params.id).select('-password');
  if (!user) throw new AppError('User not found.', 404);
  res.json({ success: true, user });
});

// @desc    Update user role (admin)
// @route   PUT /api/users/:id
export const updateUser = asyncHandler(async (req: Request, res: Response) => {
  const user = await User.findByIdAndUpdate(req.params.id, { role: req.body.role }, { new: true }).select('-password');
  if (!user) throw new AppError('User not found.', 404);
  res.json({ success: true, user });
});

// @desc    Delete user (admin)
// @route   DELETE /api/users/:id
export const deleteUser = asyncHandler(async (req: Request, res: Response) => {
  const user = await User.findByIdAndDelete(req.params.id);
  if (!user) throw new AppError('User not found.', 404);
  res.json({ success: true, message: 'User deleted.' });
});

// @desc    Toggle wishlist item
// @route   PUT /api/users/wishlist/:productId
export const toggleWishlist = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = await User.findById(req.user!._id);
  if (!user) throw new AppError('User not found.', 404);

  const productId = req.params.productId;
  const index = user.wishlist.findIndex((id) => id.toString() === productId);

  if (index === -1) {
    user.wishlist.push(productId as any);
    await user.save();
    res.json({ success: true, message: 'Added to wishlist.', action: 'added' });
  } else {
    user.wishlist.splice(index, 1);
    await user.save();
    res.json({ success: true, message: 'Removed from wishlist.', action: 'removed' });
  }
});
