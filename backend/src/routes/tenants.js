import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db.js';
import { idSchema, parse } from '../utils.js';

const router = Router();

const fields = {
  name: z.string().trim().min(2).max(80),
  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number'),
  email: z.string().trim().toLowerCase().email().optional(),
  // We store only the TYPE of ID proof, never the ID number (privacy by design)
  idProofType: z.enum(['AADHAAR', 'PAN', 'PASSPORT', 'DRIVING_LICENSE', 'VOTER_ID']).optional(),
  deposit: z.number().int().min(0).max(1000000),
};
const createSchema = z.object({ ...fields, deposit: fields.deposit.default(0) });
const updateSchema = z
  .object(fields)
  .partial()
  .refine((o) => Object.keys(o).length > 0, { message: 'No fields to update' });

const listQuery = z.object({
  roomId: idSchema.optional(),
  active: z.enum(['true', 'false']).optional(),
});

const owned = (ownerId) => ({ room: { building: { ownerId } } });

router.get('/tenants', async (req, res, next) => {
  try {
    const q = parse(listQuery, req.query, res);
    if (!q) return;
    const tenants = await prisma.tenant.findMany({
      where: {
        ...owned(req.ownerId),
        ...(q.roomId && { roomId: q.roomId }),
        ...(q.active === 'true' && { leftOn: null }),
        ...(q.active === 'false' && { leftOn: { not: null } }),
      },
      orderBy: { joinedOn: 'desc' },
      include: {
        room: { select: { number: true, building: { select: { id: true, name: true } } } },
      },
    });
    res.json({ tenants });
  } catch (err) {
    next(err);
  }
});

// Add a tenant to a room (checks the room has a free bed)
router.post('/rooms/:roomId/tenants', async (req, res, next) => {
  try {
    const roomId = parse(idSchema, req.params.roomId, res);
    const data = roomId && parse(createSchema, req.body, res);
    if (!roomId || !data) return;

    const room = await prisma.room.findFirst({
      where: { id: roomId, building: { ownerId: req.ownerId } },
      include: { _count: { select: { tenants: { where: { leftOn: null } } } } },
    });
    if (!room) return res.status(404).json({ error: 'Room not found' });
    if (room._count.tenants >= room.capacity) {
      return res.status(409).json({ error: 'Room is full' });
    }

    const tenant = await prisma.tenant.create({ data: { ...data, roomId } });
    res.status(201).json({ tenant });
  } catch (err) {
    next(err);
  }
});

router.get('/tenants/:id', async (req, res, next) => {
  try {
    const id = parse(idSchema, req.params.id, res);
    if (!id) return;
    const tenant = await prisma.tenant.findFirst({
      where: { id, ...owned(req.ownerId) },
      include: { payments: { orderBy: { month: 'desc' } } },
    });
    if (!tenant) return res.status(404).json({ error: 'Tenant not found' });
    res.json({ tenant });
  } catch (err) {
    next(err);
  }
});

router.patch('/tenants/:id', async (req, res, next) => {
  try {
    const id = parse(idSchema, req.params.id, res);
    const data = id && parse(updateSchema, req.body, res);
    if (!id || !data) return;
    const { count } = await prisma.tenant.updateMany({
      where: { id, ...owned(req.ownerId) },
      data,
    });
    if (count === 0) return res.status(404).json({ error: 'Tenant not found' });
    const tenant = await prisma.tenant.findUnique({ where: { id } });
    res.json({ tenant });
  } catch (err) {
    next(err);
  }
});

// Tenant moves out: keep the history, free the bed
router.post('/tenants/:id/checkout', async (req, res, next) => {
  try {
    const id = parse(idSchema, req.params.id, res);
    if (!id) return;
    const { count } = await prisma.tenant.updateMany({
      where: { id, leftOn: null, ...owned(req.ownerId) },
      data: { leftOn: new Date() },
    });
    if (count === 0) {
      return res.status(404).json({ error: 'Active tenant not found' });
    }
    const tenant = await prisma.tenant.findUnique({ where: { id } });
    res.json({ tenant });
  } catch (err) {
    next(err);
  }
});

router.delete('/tenants/:id', async (req, res, next) => {
  try {
    const id = parse(idSchema, req.params.id, res);
    if (!id) return;
    const { count } = await prisma.tenant.deleteMany({
      where: { id, ...owned(req.ownerId) },
    });
    if (count === 0) return res.status(404).json({ error: 'Tenant not found' });
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

export default router;
