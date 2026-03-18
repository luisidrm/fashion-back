"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createCategory = exports.getCategories = void 0;
const zod_1 = require("zod");
const prisma_1 = __importDefault(require("../config/prisma"));
const categorySchema = zod_1.z.object({
    name: zod_1.z.string().min(1),
    parentId: zod_1.z.coerce.number().int().positive().optional(),
});
const getCategories = async (_req, res, next) => {
    try {
        const categories = await prisma_1.default.category.findMany({
            where: { parentId: null },
            include: { children: true },
        });
        res.json({ success: true, categories });
    }
    catch (err) {
        next(err);
    }
};
exports.getCategories = getCategories;
const createCategory = async (req, res, next) => {
    try {
        const { name, parentId } = categorySchema.parse(req.body);
        const slug = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
        const category = await prisma_1.default.category.create({
            data: { name, slug, ...(parentId !== undefined && { parentId }) },
        });
        res.status(201).json({ success: true, category });
    }
    catch (err) {
        next(err);
    }
};
exports.createCategory = createCategory;
//# sourceMappingURL=category.controller.js.map