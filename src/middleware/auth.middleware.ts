import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { AppError } from './error.middleware';

export interface AuthRequest extends Request {
  userId?: string;
  userRole?: string;
}

export const authenticate = (req: AuthRequest, _res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith('Bearer ')) {
    return next(new AppError('No token provided', 401));
  }

  const token = authHeader.split(' ')[1];
  if (!token) return next(new AppError('No token provided', 401));
  const secret = process.env.JWT_SECRET;
  if (!secret) return next(new AppError('Server misconfiguration', 500));

  try {
    const decoded = jwt.verify(token, secret) as unknown as { userId: string; role: string };
    req.userId   = decoded.userId;
    req.userRole = decoded.role;
    next();
  } catch {
    next(new AppError('Invalid or expired token', 401));
  }
};