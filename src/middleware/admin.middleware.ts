import { Response, NextFunction } from 'express';
import { AuthRequest } from './auth.middleware';
import { AppError } from './error.middleware';

export const isAdmin = (req: AuthRequest, _res: Response, next: NextFunction) => {
  if (req.userRole !== 'ADMIN') {
    return next(new AppError('Admin access required', 403));
  }
  next();
};