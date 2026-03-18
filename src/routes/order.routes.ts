import { Router } from 'express';
import { createCheckout, getUserOrders, getOrder } from '../controllers/order.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

router.post('/checkout', authenticate, createCheckout);
router.get('/', authenticate, getUserOrders);
router.get('/:id', authenticate, getOrder);

export default router;
