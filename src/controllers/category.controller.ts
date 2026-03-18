import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import prisma from '../config/prisma';

const categorySchema = z.object({
  name:     z.string().min(1),
  parentId: z.coerce.number().int().positive().optional(),
});

export const getCategories = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const categories = await prisma.category.findMany({
      where:   { parentId: null },
      include: { children: true },
    });
    res.json({ success: true, categories });
  } catch (err) {
    next(err);
  }
};

export const createCategory = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, parentId } = categorySchema.parse(req.body);
    const slug = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    const category = await prisma.category.create({
      data: { name, slug, ...(parentId !== undefined && { parentId }) },
    });
    res.status(201).json({ success: true, category });
  } catch (err) {
    next(err);
  }
};