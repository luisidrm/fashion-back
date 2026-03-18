"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const product_controllers_1 = require("../controllers/product.controllers");
const auth_middleware_1 = require("../middleware/auth.middleware");
const admin_middleware_1 = require("../middleware/admin.middleware");
const router = (0, express_1.Router)();
// Public
router.get('/', product_controllers_1.getProducts);
router.get('/:slug', product_controllers_1.getProduct);
// Admin only
router.post('/', auth_middleware_1.authenticate, admin_middleware_1.isAdmin, product_controllers_1.createProduct);
router.put('/:id', auth_middleware_1.authenticate, admin_middleware_1.isAdmin, product_controllers_1.updateProduct);
router.delete('/:id', auth_middleware_1.authenticate, admin_middleware_1.isAdmin, product_controllers_1.deleteProduct);
router.post('/:id/images', auth_middleware_1.authenticate, admin_middleware_1.isAdmin, product_controllers_1.addProductImage);
router.delete('/images/:imageId', auth_middleware_1.authenticate, admin_middleware_1.isAdmin, product_controllers_1.deleteProductImage);
exports.default = router;
//# sourceMappingURL=product.routes.js.map