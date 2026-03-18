"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isAdmin = void 0;
const error_middleware_1 = require("./error.middleware");
const isAdmin = (req, _res, next) => {
    if (req.userRole !== 'ADMIN') {
        return next(new error_middleware_1.AppError('Admin access required', 403));
    }
    next();
};
exports.isAdmin = isAdmin;
//# sourceMappingURL=admin.middleware.js.map