import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import prisma from '../config/prisma';
import { getStripe } from '../config/stripe';
import { AppError } from '../middleware/error.middleware';
import { AuthRequest } from '../middleware/auth.middleware';

const checkoutSchema = z.object({
  items: z.array(z.object({
    productId: z.number().int().positive(),
    quantity:  z.number().int().positive(),
  })),
});

export const createCheckout = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { items } = checkoutSchema.parse(req.body);
    const now = new Date();
    const productIds = items.map(i => i.productId);

    // Fetch products with active offers
    const products = await prisma.product.findMany({
      where: { id: { in: productIds }, isActive: true },
      include: {
        offers: {
          where: { isActive: true, startsAt: { lte: now }, endsAt: { gte: now } },
          orderBy: [{ discountPercentage: 'desc' }, { discountFixed: 'desc' }],
          take: 1,
        },
      },
    });

    if (products.length !== items.length) throw new AppError('One or more products not found', 404);

    const userId = Number(req.userId!);

    // Calculate totals
    let totalAmount = 0;
    const orderItems = items.map(item => {
      const product   = products.find(p => p.id === item.productId)!;
      const unitPrice = Number(product.price);
      const offer     = product.offers[0];
      let finalPrice  = unitPrice;

      if (offer) {
        if (offer.discountPercentage != null) {
          finalPrice = unitPrice * (1 - Number(offer.discountPercentage) / 100);
        } else if (offer.discountFixed != null) {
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
    const stripe = getStripe();
    const paymentIntent = await stripe.paymentIntents.create({
      amount:   Math.round(totalAmount * 100), // Stripe uses cents
      currency: 'usd',
      metadata: { userId: String(userId) },
    });

    // Create order in DB
    const order = await prisma.order.create({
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
  } catch (err) {
    next(err);
  }
};

export const getUserOrders = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const orders = await prisma.order.findMany({
      where:   { userId: Number(req.userId!) },
      include: { items: { include: { product: { include: { images: { where: { isPrimary: true }, take: 1 } } } } } },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ success: true, orders });
  } catch (err) {
    next(err);
  }
};

export const getOrder = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const order = await prisma.order.findFirst({
      where:   { id: Number(req.params.id), userId: Number(req.userId!) },
      include: { items: { include: { product: true } } },
    });
    if (!order) throw new AppError('Order not found', 404);
    res.json({ success: true, order });
  } catch (err) {
    next(err);
  }
};