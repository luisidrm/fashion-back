"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authenticate = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const error_middleware_1 = require("./error.middleware");
const authenticate = (req, _res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
        return next(new error_middleware_1.AppError('No token provided', 401));
    }
    const token = authHeader.split(' ')[1];
    if (!token)
        return next(new error_middleware_1.AppError('No token provided', 401));
    const secret = process.env.JWT_SECRET;
    if (!secret)
        return next(new error_middleware_1.AppError('Server misconfiguration', 500));
    try {
        const decoded = jsonwebtoken_1.default.verify(token, secret);
        req.userId = decoded.userId;
        req.userRole = decoded.role;
        next();
    }
    catch {
        next(new error_middleware_1.AppError('Invalid or expired token', 401));
    }
};
exports.authenticate = authenticate;
//# sourceMappingURL=auth.middleware.js.map