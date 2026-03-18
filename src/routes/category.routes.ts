import { Router } from 'express';
import { getCategories, createCategory } from '../controllers/category.controller';
import { authenticate } from '../middleware/auth.middleware';
import { isAdmin } from '../middleware/admin.middleware';

const router = Router();

router.get('/',    getCategories);
router.post('/',   authenticate, isAdmin, createCategory);

export default router;