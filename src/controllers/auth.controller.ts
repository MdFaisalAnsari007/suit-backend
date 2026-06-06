import { Request, Response } from 'express';
import User from '../models/User';
import generateToken from '../utils/generateToken';
import AppError from '../utils/AppError';
import asyncHandler from '../utils/asyncHandler';
import { AuthRequest } from '../middleware/auth.middleware';

const isProduction = process.env.NODE_ENV === 'production';

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: isProduction,
  // 'none' required for cross-origin requests (e.g., separate Vercel deployments).
  // 'strict' is fine for same-origin (monorepo) deploys — both work correctly here.
  sameSite: (isProduction ? 'none' : 'strict') as 'none' | 'strict',
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
};

// @desc    Register new user
// @route   POST /api/auth/register
export const register = asyncHandler(async (req: Request, res: Response) => {
  const { name, email, password, phone } = req.body;

  if (!name || !email || !password) {
    throw new AppError('Please provide name, email and password.', 400);
  }

  const existingUser = await User.findOne({ email });
  if (existingUser) throw new AppError('Email already registered.', 400);

  const user = await User.create({ name, email, password, phone });
  const token = generateToken(user._id.toString());

  res.cookie('token', token, COOKIE_OPTIONS);
  res.status(201).json({
    success: true,
    message: 'Account created successfully.',
    user: { _id: user._id, name: user.name, email: user.email, role: user.role },
    token,
  });
});

// @desc    Login user
// @route   POST /api/auth/login
export const login = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = req.body;
  if (!email || !password) throw new AppError('Please provide email and password.', 400);

  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    throw new AppError('Invalid email or password.', 401);
  }

  const token = generateToken(user._id.toString());
  res.cookie('token', token, COOKIE_OPTIONS);

  res.json({
    success: true,
    message: 'Logged in successfully.',
    user: { _id: user._id, name: user.name, email: user.email, role: user.role },
    token,
  });
});

// @desc    Logout user
// @route   POST /api/auth/logout
export const logout = asyncHandler(async (_req: Request, res: Response) => {
  res.cookie('token', '', { httpOnly: true, expires: new Date(0) });
  res.json({ success: true, message: 'Logged out successfully.' });
});

// @desc    Get current user
// @route   GET /api/auth/me
export const getMe = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = await User.findById(req.user?._id).populate('wishlist', 'name slug images price');
  res.json({ success: true, user });
});

// @desc    Update profile
// @route   PUT /api/auth/profile
export const updateProfile = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { name, phone, address } = req.body;
  const user = await User.findByIdAndUpdate(
    req.user?._id,
    { name, phone, address },
    { new: true, runValidators: true }
  );
  res.json({ success: true, user });
});

// @desc    Update password
// @route   PUT /api/auth/password
export const updatePassword = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user?._id).select('+password');
  if (!user || !(await user.comparePassword(currentPassword))) {
    throw new AppError('Current password is incorrect.', 401);
  }
  user.password = newPassword;
  await user.save();
  res.json({ success: true, message: 'Password updated successfully.' });
});
