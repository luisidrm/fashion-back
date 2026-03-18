import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
export declare const createCheckout: (req: AuthRequest, res: Response, next: NextFunction) => Promise<void>;
export declare const getUserOrders: (req: AuthRequest, res: Response, next: NextFunction) => Promise<void>;
export declare const getOrder: (req: AuthRequest, res: Response, next: NextFunction) => Promise<void>;
//# sourceMappingURL=order.controller.d.ts.map