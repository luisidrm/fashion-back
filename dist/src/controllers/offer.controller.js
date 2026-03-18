"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteOffer = exports.updateOffer = exports.createOffer = exports.getActiveOffers = void 0;
const zod_1 = require("zod");
const prisma_1 = __importDefault(require("../config/prisma"));
const offerSchema = zod_1.z.object({
    productId: zod_1.z.coerce.number().int().positive(),
    discountPercentage: zod_1.z.number().min(0).max(100).optional(),
    discountFixed: zod_1.z.number().min(0).optional(),
    startsAt: zod_1.z.string().datetime(),
    endsAt: zod_1.z.string().datetime(),
    isActive: zod_1.z.boolean().default(true),
}).refine((data) => data.discountPercentage != null || data.discountFixed != null, { message: 'Either discountPercentage or discountFixed is required' });
const getActiveOffers = async (_req, res, next) => {
    try {
        const now = new Date();
        const offers = await prisma_1.default.offer.findMany({
            where: { isActive: true, startsAt: { lte: now }, endsAt: { gte: now } },
            include: {
                product: {
                    include: { images: { where: { isPrimary: true }, take: 1 } }
                },
            },
        });
        res.json({ success: true, offers });
    }
    catch (err) {
        next(err);
    }
};
exports.getActiveOffers = getActiveOffers;
const createOffer = async (req, res, next) => {
    try {
        const data = offerSchema.parse(req.body);
        const offer = await prisma_1.default.offer.create({
            data: {
                productId: data.productId,
                discountPercentage: data.discountPercentage ?? null,
                discountFixed: data.discountFixed ?? null,
                startsAt: new Date(data.startsAt),
                endsAt: new Date(data.endsAt),
                isActive: data.isActive,
            },
        });
        res.status(201).json({ success: true, offer });
    }
    catch (err) {
        next(err);
    }
};
exports.createOffer = createOffer;
const updateOffer = async (req, res, next) => {
    try {
        const data = zod_1.z.object({
            productId: zod_1.z.coerce.number().int().positive().optional(),
            discountPercentage: zod_1.z.number().min(0).max(100).optional(),
            discountFixed: zod_1.z.number().min(0).optional(),
            startsAt: zod_1.z.string().datetime().optional(),
            endsAt: zod_1.z.string().datetime().optional(),
            isActive: zod_1.z.boolean().optional(),
        }).parse(req.body);
        const id = Number(req.params.id);
        if (!Number.isInteger(id))
            throw new Error('Invalid offer id');
        const offer = await prisma_1.default.offer.update({
            where: { id },
            data: {
                ...(data.startsAt != null && { startsAt: new Date(data.startsAt) }),
                ...(data.endsAt != null && { endsAt: new Date(data.endsAt) }),
                ...(data.isActive != null && { isActive: data.isActive }),
                ...(data.discountPercentage != null && { discountPercentage: data.discountPercentage }),
                ...(data.discountFixed != null && { discountFixed: data.discountFixed }),
                ...(data.productId != null && { productId: data.productId }),
            },
        });
        res.json({ success: true, offer });
    }
    catch (err) {
        next(err);
    }
};
exports.updateOffer = updateOffer;
const deleteOffer = async (req, res, next) => {
    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id))
            throw new Error('Invalid offer id');
        await prisma_1.default.offer.delete({ where: { id } });
        res.json({ success: true, message: 'Offer deleted' });
    }
    catch (err) {
        next(err);
    }
};
exports.deleteOffer = deleteOffer;
//# sourceMappingURL=offer.controller.js.map