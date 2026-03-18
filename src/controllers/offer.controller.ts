import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import prisma from '../config/prisma';

const offerSchema = z.object({
  productId:          z.coerce.number().int().positive(),
  discountPercentage:  z.number().min(0).max(100).optional(),
  discountFixed:       z.number().min(0).optional(),
  startsAt:            z.string().datetime(),
  endsAt:              z.string().datetime(),
  isActive:            z.boolean().default(true),
}).refine(
  (data) => data.discountPercentage != null || data.discountFixed != null,
  { message: 'Either discountPercentage or discountFixed is required' }
);

export const getActiveOffers = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const now = new Date();
    const offers = await prisma.offer.findMany({
      where: { isActive: true, startsAt: { lte: now }, endsAt: { gte: now } },
      include: {
        product: {
          include: { images: { where: { isPrimary: true }, take: 1 } } },
      },
    });
    res.json({ success: true, offers });
  } catch (err) {
    next(err);
  }
};

export const createOffer = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = offerSchema.parse(req.body);
    const offer = await prisma.offer.create({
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
  } catch (err) {
    next(err);
  }
};

export const updateOffer = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = z.object({
      productId:          z.coerce.number().int().positive().optional(),
      discountPercentage: z.number().min(0).max(100).optional(),
      discountFixed:      z.number().min(0).optional(),
      startsAt:           z.string().datetime().optional(),
      endsAt:             z.string().datetime().optional(),
      isActive:           z.boolean().optional(),
    }).parse(req.body);
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) throw new Error('Invalid offer id');
    const offer = await prisma.offer.update({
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
  } catch (err) {
    next(err);
  }
};

export const deleteOffer = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) throw new Error('Invalid offer id');
    await prisma.offer.delete({ where: { id } });
    res.json({ success: true, message: 'Offer deleted' });
  } catch (err) {
    next(err);
  }
};
