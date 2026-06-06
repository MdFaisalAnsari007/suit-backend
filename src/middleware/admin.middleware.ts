import { Response, NextFunction } from 'express';
import { AuthRequest } from './auth.middleware';
import AppError from '../utils/AppError';

export const adminOnly = (req: AuthRequest, res: Response, next: NextFunction) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    next(new AppError('Access denied. Admins only.', 403));
  }
};
