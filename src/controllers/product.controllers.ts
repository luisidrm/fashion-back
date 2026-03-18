import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import prisma from '../config/prisma';
import { AppError } from '../middleware/error.middleware';

const productSchema = z.object({
  name:          z.string().min(1),
  description:   z.string().optional(),
  price:         z.number().positive(),
  stock:         z.number().int().min(0).default(0),
  categoryId:    z.coerce.number().int().positive().optional(),
  isActive:      z.boolean().default(true),
});

// GET /products?category=&minPrice=&maxPrice=&hasOffer=&page=&limit=
export const getProducts = async (req: Request, res: Response, next: NextFunction) => {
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

    const [products, total] = await prisma.$transaction([
      prisma.product.findMany({
        where,
        include: {
          images:   { orderBy: { displayOrder: 'asc' } },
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
      prisma.product.count({ where: { isActive: true } }),
    ]);

    res.json({ success: true, products, total, page: Number(page), limit: Number(limit) });
  } catch (err) {
    next(err);
  }
};

// GET /products/:slug
export const getProduct = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const slug = typeof req.params.slug === 'string' ? req.params.slug : undefined;
    if (!slug) throw new AppError('Slug is required', 400);
    const now = new Date();
    const product = await prisma.product.findUnique({
      where: { slug },
      include: {
        images:   { orderBy: { displayOrder: 'asc' } },
        category: true,
        offers: {
          where: { isActive: true, startsAt: { lte: now }, endsAt: { gte: now } },
          orderBy: [{ discountPercentage: 'desc' }, { discountFixed: 'desc' }],
        },
      },
    });
    if (!product) throw new AppError('Product not found', 404);
    res.json({ success: true, product });
  } catch (err) {
    next(err);
  }
};

// POST /products (admin)
export const createProduct = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = productSchema.parse(req.body);
    const slug = data.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    const product = await prisma.product.create({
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
  } catch (err) {
    next(err);
  }
};

// PUT /products/:id (admin)
export const updateProduct = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = productSchema.partial().parse(req.body);
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) throw new AppError('Invalid product id', 400);
    const product = await prisma.product.update({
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
  } catch (err) {
    next(err);
  }
};

// DELETE /products/:id (admin)
export const deleteProduct = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) throw new AppError('Invalid product id', 400);
    await prisma.product.update({ where: { id }, data: { isActive: false } });
    res.json({ success: true, message: 'Product deactivated' });
  } catch (err) {
    next(err);
  }
};

// POST /products/:id/images (admin)
export const addProductImage = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { url, altText, displayOrder, isPrimary } = req.body;
    if (!url) throw new AppError('Image URL is required', 400);
    const productId = Number(req.params.id);
    if (!Number.isInteger(productId)) throw new AppError('Invalid product id', 400);
    const image = await prisma.productImage.create({
      data: {
        productId,
        url: String(url),
        altText: altText != null ? String(altText) : null,
        displayOrder: displayOrder != null ? Number(displayOrder) : 0,
        isPrimary: isPrimary === true,
      },
    });
    res.status(201).json({ success: true, image });
  } catch (err) {
    next(err);
  }
};

// DELETE /products/images/:imageId (admin)
export const deleteProductImage = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const imageId = Number(req.params.imageId);
    if (!Number.isInteger(imageId)) throw new AppError('Invalid image id', 400);
    await prisma.productImage.delete({ where: { id: imageId } });
    res.json({ success: true, message: 'Image deleted' });
  } catch (err) {
    next(err);
  }
};
