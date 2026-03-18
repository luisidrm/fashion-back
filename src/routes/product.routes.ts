import { Router } from 'express';
import {
  getProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
  addProductImage,
  deleteProductImage,
} from '../controllers/product.controllers';
import { authenticate } from '../middleware/auth.middleware';
import { isAdmin } from '../middleware/admin.middleware';

const router = Router();

// Public
router.get('/',                        getProducts);
router.get('/:slug',                   getProduct);

// Admin only
router.post('/',                       authenticate, isAdmin, createProduct);
router.put('/:id',                     authenticate, isAdmin, updateProduct);
router.delete('/:id',                  authenticate, isAdmin, deleteProduct);
router.post('/:id/images',             authenticate, isAdmin, addProductImage);
router.delete('/images/:imageId',      authenticate, isAdmin, deleteProductImage);

export default router;