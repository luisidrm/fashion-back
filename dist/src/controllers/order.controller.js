"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getOrder = exports.getUserOrders = exports.createCheckout = void 0;
const zod_1 = require("zod");
const stripe_1 = __importDefault(require("stripe"));
const prisma_1 = __importDefault(require("../config/prisma"));
const error_middleware_1 = require("../middleware/error.middleware");
const stripe = new stripe_1.default(process.env.STRIPE_SECRET_KEY);
const checkoutSchema = zod_1.z.object({
    items: zod_1.z.array(zod_1.z.object({
        productId: zod_1.z.number().int().positive(),
        quantity: zod_1.z.number().int().positive(),
    })),
});
const createCheckout = async (req, res, next) => {
    try {
        const { items } = checkoutSchema.parse(req.body);
        const now = new Date();
        const productIds = items.map(i => i.productId);
        // Fetch products with active offers
        const products = await prisma_1.default.product.findMany({
            where: { id: { in: productIds }, isActive: true },
            include: {
                offers: {
                    where: { isActive: true, startsAt: { lte: now }, endsAt: { gte: now } },
                    orderBy: [{ discountPercentage: 'desc' }, { discountFixed: 'desc' }],
                    take: 1,
                },
            },
        });
        if (products.length !== items.length)
            throw new error_middleware_1.AppError('One or more products not found', 404);
        const userId = Number(req.userId);
        // Calculate totals
        let totalAmount = 0;
        const orderItems = items.map(item => {
            const product = products.find(p => p.id === item.productId);
            const unitPrice = Number(product.price);
            const offer = product.offers[0];
            let finalPrice = unitPrice;
            if (offer) {
                if (offer.discountPercentage != null) {
                    finalPrice = unitPrice * (1 - Number(offer.discountPercentage) / 100);
                }
                else if (offer.discountFixed != null) {
                    finalPrice = unitPrice - Number(offer.discountFixed);
                }
                finalPrice = Math.max(0, finalPrice);
            }
            totalAmount += finalPrice * item.quantity;
            return {
                product: { connect: { id: item.productId } },
                quantity: item.quantity,
                unitPrice: finalPrice,
                ...(offer?.id != null && { appliedOffer: { connect: { id: offer.id } } }),
            };
        });
        // Create Stripe PaymentIntent
        const paymentIntent = await stripe.paymentIntents.create({
            amount: Math.round(totalAmount * 100), // Stripe uses cents
            currency: 'usd',
            metadata: { userId: String(userId) },
        });
        // Create order in DB
        const order = await prisma_1.default.order.create({
            data: {
                userId,
                stripePaymentIntentId: paymentIntent.id,
                totalAmount,
                items: { create: orderItems },
            },
            include: { items: true },
        });
        res.status(201).json({
            success: true,
            order,
            clientSecret: paymentIntent.client_secret,
        });
    }
    catch (err) {
        next(err);
    }
};
exports.createCheckout = createCheckout;
const getUserOrders = async (req, res, next) => {
    try {
        const orders = await prisma_1.default.order.findMany({
            where: { userId: Number(req.userId) },
            include: { items: { include: { product: { include: { images: { where: { isPrimary: true }, take: 1 } } } } } },
            orderBy: { createdAt: 'desc' },
        });
        res.json({ success: true, orders });
    }
    catch (err) {
        next(err);
    }
};
exports.getUserOrders = getUserOrders;
const getOrder = async (req, res, next) => {
    try {
        const order = await prisma_1.default.order.findFirst({
            where: { id: Number(req.params.id), userId: Number(req.userId) },
            include: { items: { include: { product: true } } },
        });
        if (!order)
            throw new error_middleware_1.AppError('Order not found', 404);
        res.json({ success: true, order });
    }
    catch (err) {
        next(err);
    }
};
exports.getOrder = getOrder;
//# sourceMappingURL=order.controller.js.map