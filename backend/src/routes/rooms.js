import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db.js';
import { idSchema, parse } from '../utils.js';

const router = Router();

const fields = {
  number: z.string().trim().min(1).max(20),
  floor: z.number().int().min(0).max(100),
  capacity: z.number().int().min(1).max(20),
  rent: z.number().int().min(0).max(1000000),
};
const createSchema = z.object({
  ...fields,
  floor: fields.floor.default(0),
  capacity: fields.capacity.default(1),
});
const updateSchema = z
  .object(fields)
  .partial()
  .refine((o) => Object.keys(o).length > 0, { message: 'No fields to update' });

const activeCount = { _count: { select: { tenants: { where: { leftOn: null } } } } };

// List rooms of one building
router.get('/buildings/:buildingId/rooms', async (req, res, next) => {
  try {
    const buildingId = parse(idSchema, req.params.buildingId, res);
    if (!buildingId) return;
    const building = await prisma.building.findFirst({
      where: { id: buildingId, ownerId: req.ownerId },
      select: { id: true },
    });
    if (!building) return res.status(404).json({ error: 'Building not found' });

    const rooms = await prisma.room.findMany({
      where: { buildingId },
      orderBy: { number: 'asc' },
      include: activeCount,
    });
    res.json({ rooms });
  } catch (err) {
    next(err);
  }
});

// Add a room to a building
router.post('/buildings/:buildingId/rooms', async (req, res, next) => {
  try {
    const buildingId = parse(idSchema, req.params.buildingId, res);
    const data = buildingId && parse(createSchema, req.body, res);
    if (!buildingId || !data) return;
    const building = await prisma.building.findFirst({
      where: { id: buildingId, ownerId: req.ownerId },
      select: { id: true },
    });
    if (!building) return res.status(404).json({ error: 'Building not found' });

    const room = await prisma.room.create({ data: { ...data, buildingId } });
    res.status(201).json({ room });
  } catch (err) {
    next(err); // duplicate room number is handled in app.js (P2002 -> 409)
  }
});

router.get('/rooms/:id', async (req, res, next) => {
  try {
    const id = parse(idSchema, req.params.id, res);
    if (!id) return;
    const room = await prisma.room.findFirst({
      where: { id, building: { ownerId: req.ownerId } },
      include: { tenants: { where: { leftOn: null }, orderBy: { joinedOn: 'asc' } } },
    });
    if (!room) return res.status(404).json({ error: 'Room not found' });
    res.json({ room });
  } catch (err) {
    next(err);
  }
});

router.patch('/rooms/:id', async (req, res, next) => {
  try {
    const id = parse(idSchema, req.params.id, res);
    const data = id && parse(updateSchema, req.body, res);
    if (!id || !data) return;

    const room = await prisma.room.findFirst({
      where: { id, building: { ownerId: req.ownerId } },
      include: activeCount,
    });
    if (!room) return res.status(404).json({ error: 'Room not found' });

    if (data.capacity !== undefined && data.capacity < room._count.tenants) {
      return res.status(400).json({
        error: `Capacity cannot be below current tenants (${room._count.tenants})`,
      });
    }
    const updated = await prisma.room.update({ where: { id }, data });
    res.json({ room: updated });
  } catch (err) {
    next(err);
  }
});

router.delete('/rooms/:id', async (req, res, next) => {
  try {
    const id = parse(idSchema, req.params.id, res);
    if (!id) return;
    const { count } = await prisma.room.deleteMany({
      where: { id, building: { ownerId: req.ownerId } },
    });
    if (count === 0) return res.status(404).json({ error: 'Room not found' });
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

export default router;
