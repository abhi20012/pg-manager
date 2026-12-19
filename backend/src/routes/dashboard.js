import { Router } from 'express';
import { prisma } from '../db.js';
import { currentMonth, owned, markOverdue } from '../billing.js';

const router = Router();

router.get('/dashboard', async (req, res, next) => {
  try {
    const ownerId = req.ownerId;
    await markOverdue(ownerId);
    const month = currentMonth();
    const payments = owned(ownerId);

    const [buildings, rooms, activeTenants, collected, pending, overdue, history] =
      await Promise.all([
        prisma.building.count({ where: { ownerId } }),
        prisma.room.aggregate({
          where: { building: { ownerId } },
          _count: true,
          _sum: { capacity: true },
        }),
        prisma.tenant.count({ where: { leftOn: null, room: { building: { ownerId } } } }),
        prisma.payment.aggregate({
          where: { ...payments, month, status: 'PAID' },
          _sum: { amount: true },
        }),
        prisma.payment.aggregate({
          where: { ...payments, month, status: 'PENDING' },
          _sum: { amount: true },
        }),
        prisma.payment.aggregate({
          where: { ...payments, status: 'OVERDUE' },
          _count: true,
          _sum: { amount: true },
        }),
        prisma.payment.groupBy({
          by: ['month'],
          where: { ...payments, status: 'PAID' },
          _sum: { amount: true },
          orderBy: { month: 'desc' },
          take: 6,
        }),
      ]);

    const totalBeds = rooms._sum.capacity ?? 0;
    res.json({
      month,
      buildings,
      rooms: rooms._count,
      totalBeds,
      occupiedBeds: activeTenants,
      vacantBeds: Math.max(totalBeds - activeTenants, 0),
      occupancyRate: totalBeds ? Math.round((activeTenants / totalBeds) * 100) : 0,
      collectedThisMonth: collected._sum.amount ?? 0,
      pendingThisMonth: pending._sum.amount ?? 0,
      overdueCount: overdue._count,
      overdueAmount: overdue._sum.amount ?? 0,
      revenueHistory: history
        .map((h) => ({ month: h.month, amount: h._sum.amount ?? 0 }))
        .reverse(),
    });
  } catch (err) {
    next(err);
  }
});

export default router;
