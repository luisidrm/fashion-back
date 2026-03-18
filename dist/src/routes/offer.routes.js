"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const offer_controller_1 = require("../controllers/offer.controller");
const auth_middleware_1 = require("../middleware/auth.middleware");
const admin_middleware_1 = require("../middleware/admin.middleware");
const router = (0, express_1.Router)();
// Public
router.get('/active', offer_controller_1.getActiveOffers);
// Admin only
router.post('/', auth_middleware_1.authenticate, admin_middleware_1.isAdmin, offer_controller_1.createOffer);
router.put('/:id', auth_middleware_1.authenticate, admin_middleware_1.isAdmin, offer_controller_1.updateOffer);
router.delete('/:id', auth_middleware_1.authenticate, admin_middleware_1.isAdmin, offer_controller_1.deleteOffer);
exports.default = router;
//# sourceMappingURL=offer.routes.js.map