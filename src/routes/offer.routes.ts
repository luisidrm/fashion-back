import { Router } from 'express';
import {
  getActiveOffers,
  createOffer,
  updateOffer,
  deleteOffer,
} from '../controllers/offer.controller';
import { authenticate } from '../middleware/auth.middleware';
import { isAdmin } from '../middleware/admin.middleware';

const router = Router();

// Public
router.get('/active', getActiveOffers);

// Admin only
router.post('/',      authenticate, isAdmin, createOffer);
router.put('/:id',    authenticate, isAdmin, updateOffer);
router.delete('/:id', authenticate, isAdmin, deleteOffer);

export default router;