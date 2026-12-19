import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db.js';
import { idSchema, parse } from '../utils.js';

const router = Router();

const fields = {
  name: z.string().trim().min(2).max(80),
  address: z.string().trim().min(3).max(200),
  city: z.string().trim().min(2).max(60),
};
const createSchema = z.object(fields);
const updateSchema = z
  .object(fields)
  .partial()
  .refine((o) => Object.keys(o).length > 0, { message: 'No fields to update' });

router.get('/', async (req, res, next) => {
  try {
    const buildings = await prisma.building.findMany({
      where: { ownerId: req.ownerId },
      orderBy: { createdAt: 'desc' },
      include: { _count: { select: { rooms: true } } },
    });
    res.json({ buildings });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const data = parse(createSchema, req.body, res);
    if (!data) return;
    const building = await prisma.building.create({
      data: { ...data, ownerId: req.ownerId },
    });
    res.status(201).json({ building });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const id = parse(idSchema, req.params.id, res);
    if (!id) return;
    const building = await prisma.building.findFirst({
      where: { id, ownerId: req.ownerId },
      include: {
        rooms: {
          orderBy: { number: 'asc' },
          include: {
            _count: { select: { tenants: { where: { leftOn: null } } } },
          },
        },
      },
    });
    if (!building) return res.status(404).json({ error: 'Building not found' });
    res.json({ building });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', async (req, res, next) => {
  try {
    const id = parse(idSchema, req.params.id, res);
    const data = id && parse(updateSchema, req.body, res);
    if (!id || !data) return;
    const { count } = await prisma.building.updateMany({
      where: { id, ownerId: req.ownerId },
      data,
    });
    if (count === 0) return res.status(404).json({ error: 'Building not found' });
    const building = await prisma.building.findFirst({ where: { id, ownerId: req.ownerId } });
    res.json({ building });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const id = parse(idSchema, req.params.id, res);
    if (!id) return;
    const { count } = await prisma.building.deleteMany({
      where: { id, ownerId: req.ownerId },
    });
    if (count === 0) return res.status(404).json({ error: 'Building not found' });
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

export default router;
