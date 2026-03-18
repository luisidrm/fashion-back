"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const order_controller_1 = require("../controllers/order.controller");
const auth_middleware_1 = require("../middleware/auth.middleware");
const router = (0, express_1.Router)();
router.post('/checkout', auth_middleware_1.authenticate, order_controller_1.createCheckout);
router.get('/', auth_middleware_1.authenticate, order_controller_1.getUserOrders);
router.get('/:id', auth_middleware_1.authenticate, order_controller_1.getOrder);
exports.default = router;
//# sourceMappingURL=order.routes.js.map