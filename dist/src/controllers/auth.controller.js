"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getMe = exports.login = exports.register = void 0;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const zod_1 = require("zod");
const prisma_1 = __importDefault(require("../config/prisma"));
const error_middleware_1 = require("../middleware/error.middleware");
const registerSchema = zod_1.z.object({
    name: zod_1.z.string().min(2),
    email: zod_1.z.string().email(),
    password: zod_1.z.string().min(8),
});
const loginSchema = zod_1.z.object({
    email: zod_1.z.string().email(),
    password: zod_1.z.string(),
});
const signToken = (userId, role) => jsonwebtoken_1.default.sign({ userId, role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
});
const register = async (req, res, next) => {
    try {
        const { name, email, password } = registerSchema.parse(req.body);
        const existing = await prisma_1.default.user.findUnique({ where: { email } });
        if (existing)
            throw new error_middleware_1.AppError('Email already in use', 409);
        const passwordHash = await bcryptjs_1.default.hash(password, 12);
        const user = await prisma_1.default.user.create({
            data: { name, email, passwordHash },
            select: { id: true, name: true, email: true, isAdmin: true },
        });
        const role = user.isAdmin ? 'ADMIN' : 'USER';
        const token = signToken(String(user.id), role);
        res.status(201).json({ success: true, token, user });
    }
    catch (err) {
        next(err);
    }
};
exports.register = register;
const login = async (req, res, next) => {
    try {
        const { email, password } = loginSchema.parse(req.body);
        const user = await prisma_1.default.user.findUnique({ where: { email } });
        if (!user)
            throw new error_middleware_1.AppError('Invalid credentials', 401);
        const valid = await bcryptjs_1.default.compare(password, user.passwordHash);
        if (!valid)
            throw new error_middleware_1.AppError('Invalid credentials', 401);
        const role = user.isAdmin ? 'ADMIN' : 'USER';
        const token = signToken(String(user.id), role);
        const { passwordHash: _, ...safeUser } = user;
        res.json({ success: true, token, user: safeUser });
    }
    catch (err) {
        next(err);
    }
};
exports.login = login;
const getMe = async (req, res, next) => {
    try {
        const user = await prisma_1.default.user.findUnique({
            where: { id: Number(req.userId) },
            select: { id: true, name: true, email: true, isAdmin: true, createdAt: true },
        });
        if (!user)
            throw new error_middleware_1.AppError('User not found', 404);
        res.json({ success: true, user });
    }
    catch (err) {
        next(err);
    }
};
exports.getMe = getMe;
//# sourceMappingURL=auth.controller.js.map