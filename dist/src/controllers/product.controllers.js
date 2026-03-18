"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteProductImage = exports.addProductImage = exports.deleteProduct = exports.updateProduct = exports.createProduct = exports.getProduct = exports.getProducts = void 0;
const zod_1 = require("zod");
const prisma_1 = __importDefault(require("../config/prisma"));
const error_middleware_1 = require("../middleware/error.middleware");
const productSchema = zod_1.z.object({
    name: zod_1.z.string().min(1),
    description: zod_1.z.string().optional(),
    price: zod_1.z.number().positive(),
    stock: zod_1.z.number().int().min(0).default(0),
    categoryId: zod_1.z.coerce.number().int().positive().optional(),
    isActive: zod_1.z.boolean().default(true),
});
// GET /products?category=&minPrice=&maxPrice=&hasOffer=&page=&limit=
const getProducts = async (req, res, next) => {
    try {
        const { category, minPrice, maxPrice, hasOffer, page = '1', limit = '20' } = req.query;
        const skip = (Number(page) - 1) * Number(limit);
        const now = new Date();
        const where = {
            isActive: true,
            ...(category ? { categoryId: Number(category) } : {}),
            ...(minPrice !== undefined && maxPrice !== undefined
                ? { price: { gte: Number(minPrice), lte: Number(maxPrice) } }
                : minPrice !== undefined
                    ? { price: { gte: Number(minPrice) } }
                    : maxPrice !== undefined
                        ? { price: { lte: Number(maxPrice) } }
                        : {}),
            ...(hasOffer === 'true' && {
                offers: { some: { isActive: true, startsAt: { lte: now }, endsAt: { gte: now } } },
            }),
        };
        const [products, total] = await prisma_1.default.$transaction([
            prisma_1.default.product.findMany({
                where,
                include: {
                    images: { orderBy: { displayOrder: 'asc' } },
                    category: { select: { id: true, name: true, slug: true } },
                    offers: {
                        where: { isActive: true, startsAt: { lte: now }, endsAt: { gte: now } },
                        orderBy: [{ discountPercentage: 'desc' }, { discountFixed: 'desc' }],
                        take: 1,
                    },
                },
                skip,
                take: Number(limit),
                orderBy: { createdAt: 'desc' },
            }),
            prisma_1.default.product.count({ where: { isActive: true } }),
        ]);
        res.json({ success: true, products, total, page: Number(page), limit: Number(limit) });
    }
    catch (err) {
        next(err);
    }
};
exports.getProducts = getProducts;
// GET /products/:slug
const getProduct = async (req, res, next) => {
    try {
        const slug = typeof req.params.slug === 'string' ? req.params.slug : undefined;
        if (!slug)
            throw new error_middleware_1.AppError('Slug is required', 400);
        const now = new Date();
        const product = await prisma_1.default.product.findUnique({
            where: { slug },
            include: {
                images: { orderBy: { displayOrder: 'asc' } },
                category: true,
                offers: {
                    where: { isActive: true, startsAt: { lte: now }, endsAt: { gte: now } },
                    orderBy: [{ discountPercentage: 'desc' }, { discountFixed: 'desc' }],
                },
            },
        });
        if (!product)
            throw new error_middleware_1.AppError('Product not found', 404);
        res.json({ success: true, product });
    }
    catch (err) {
        next(err);
    }
};
exports.getProduct = getProduct;
// POST /products (admin)
const createProduct = async (req, res, next) => {
    try {
        const data = productSchema.parse(req.body);
        const slug = data.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
        const product = await prisma_1.default.product.create({
            data: {
                name: data.name,
                slug,
                description: data.description ?? null,
                price: data.price,
                stockQuantity: data.stock,
                isActive: data.isActive,
                ...(data.categoryId != null && { categoryId: data.categoryId }),
            },
        });
        res.status(201).json({ success: true, product });
    }
    catch (err) {
        next(err);
    }
};
exports.createProduct = createProduct;
// PUT /products/:id (admin)
const updateProduct = async (req, res, next) => {
    try {
        const data = productSchema.partial().parse(req.body);
        const id = Number(req.params.id);
        if (!Number.isInteger(id))
            throw new error_middleware_1.AppError('Invalid product id', 400);
        const product = await prisma_1.default.product.update({
            where: { id },
            data: {
                ...(data.name != null && { name: data.name }),
                ...(data.description !== undefined && { description: data.description ?? null }),
                ...(data.price != null && { price: data.price }),
                ...(data.stock != null && { stockQuantity: data.stock }),
                ...(data.isActive != null && { isActive: data.isActive }),
                ...(data.categoryId !== undefined && { categoryId: data.categoryId ?? null }),
            },
        });
        res.json({ success: true, product });
    }
    catch (err) {
        next(err);
    }
};
exports.updateProduct = updateProduct;
// DELETE /products/:id (admin)
const deleteProduct = async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id))
            throw new error_middleware_1.AppError('Invalid product id', 400);
        await prisma_1.default.product.update({ where: { id }, data: { isActive: false } });
        res.json({ success: true, message: 'Product deactivated' });
    }
    catch (err) {
        next(err);
    }
};
exports.deleteProduct = deleteProduct;
// POST /products/:id/images (admin)
const addProductImage = async (req, res, next) => {
    try {
        const { url, altText, displayOrder, isPrimary } = req.body;
        if (!url)
            throw new error_middleware_1.AppError('Image URL is required', 400);
        const productId = Number(req.params.id);
        if (!Number.isInteger(productId))
            throw new error_middleware_1.AppError('Invalid product id', 400);
        const image = await prisma_1.default.productImage.create({
            data: {
                productId,
                url: String(url),
                altText: altText != null ? String(altText) : null,
                displayOrder: displayOrder != null ? Number(displayOrder) : 0,
                isPrimary: isPrimary === true,
            },
        });
        res.status(201).json({ success: true, image });
    }
    catch (err) {
        next(err);
    }
};
exports.addProductImage = addProductImage;
// DELETE /products/images/:imageId (admin)
const deleteProductImage = async (req, res, next) => {
    try {
        const imageId = Number(req.params.imageId);
        if (!Number.isInteger(imageId))
            throw new error_middleware_1.AppError('Invalid image id', 400);
        await prisma_1.default.productImage.delete({ where: { id: imageId } });
        res.json({ success: true, message: 'Image deleted' });
    }
    catch (err) {
        next(err);
    }
};
exports.deleteProductImage = deleteProductImage;
//# sourceMappingURL=product.controllers.js.map