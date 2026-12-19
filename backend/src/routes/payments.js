import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db.js';
import { idSchema, parse } from '../utils.js';
import { currentMonth, owned, markOverdue } from '../billing.js';

const router = Router();

const monthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Use format YYYY-MM');

const generateSchema = z.object({ month: monthSchema.optional() });
const listQuery = z.object({
  month: monthSchema.optional(),
  status: z.enum(['PENDING', 'PAID', 'OVERDUE']).optional(),
  tenantId: idSchema.optional(),
});

// Create dues for all eligible tenants for a month (safe to run twice)
router.post('/payments/generate', async (req, res, next) => {
  try {
    const body = parse(generateSchema, req.body, res);
    if (!body) return;
    const month = body.month ?? currentMonth();
    if (month > currentMonth()) {
      return res.status(400).json({ error: 'Cannot generate dues for a future month' });
    }

    const [y, m] = month.split('-').map(Number);
    const monthStart = new Date(Date.UTC(y, m - 1, 1));
    const nextMonthStart = new Date(Date.UTC(y, m, 1));

    // Eligible: joined before the month ended, and had not left before it began
    const tenants = await prisma.tenant.findMany({
      where: {
        room: { building: { ownerId: req.ownerId } },
        joinedOn: { lt: nextMonthStart },
        OR: [{ leftOn: null }, { leftOn: { gte: monthStart } }],
      },
      select: { id: true, room: { select: { rent: true } } },
    });

    const result = await prisma.payment.createMany({
      data: tenants.map((t) => ({ tenantId: t.id, month, amount: t.room.rent })),
      skipDuplicates: true,
    });
    res.status(201).json({
      month,
      created: result.count,
      skipped: tenants.length - result.count,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/payments', async (req, res, next) => {
  try {
    const q = parse(listQuery, req.query, res);
    if (!q) return;
    await markOverdue(req.ownerId);

    const payments = await prisma.payment.findMany({
      where: {
        ...owned(req.ownerId),
        ...(q.month && { month: q.month }),
        ...(q.status && { status: q.status }),
        ...(q.tenantId && { tenantId: q.tenantId }),
      },
      orderBy: [{ month: 'desc' }, { status: 'desc' }],
      take: 200,
      include: {
        tenant: {
          select: {
            id: true,
            name: true,
            phone: true,
            room: { select: { number: true, building: { select: { name: true } } } },
          },
        },
      },
    });
    res.json({ payments });
  } catch (err) {
    next(err);
  }
});

router.post('/payments/:id/pay', async (req, res, next) => {
  try {
    const id = parse(idSchema, req.params.id, res);
    if (!id) return;
    const { count } = await prisma.payment.updateMany({
      where: { id, status: { in: ['PENDING', 'OVERDUE'] }, ...owned(req.ownerId) },
      data: { status: 'PAID', paidOn: new Date() },
    });
    if (count === 0) return res.status(404).json({ error: 'Unpaid payment not found' });
    const payment = await prisma.payment.findUnique({ where: { id } });
    res.json({ payment });
  } catch (err) {
    next(err);
  }
});

// Undo a payment marked by mistake
router.post('/payments/:id/unpay', async (req, res, next) => {
  try {
    const id = parse(idSchema, req.params.id, res);
    if (!id) return;
    const { count } = await prisma.payment.updateMany({
      where: { id, status: 'PAID', ...owned(req.ownerId) },
      data: { status: 'PENDING', paidOn: null },
    });
    if (count === 0) return res.status(404).json({ error: 'Paid payment not found' });
    const payment = await prisma.payment.findUnique({ where: { id } });
    res.json({ payment });
  } catch (err) {
    next(err);
  }
});

export default router;
