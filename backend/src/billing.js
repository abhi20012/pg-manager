import { prisma } from './db.js';

// "2026-12" (server time, UTC)
export const currentMonth = () => new Date().toISOString().slice(0, 7);

// Payment -> tenant -> room -> building -> owner
export const owned = (ownerId) => ({ tenant: { room: { building: { ownerId } } } });

// PENDING payments from earlier months become OVERDUE.
// "YYYY-MM" strings compare correctly in alphabetical order.
export async function markOverdue(ownerId) {
  await prisma.payment.updateMany({
    where: { status: 'PENDING', month: { lt: currentMonth() }, ...owned(ownerId) },
    data: { status: 'OVERDUE' },
  });
}
