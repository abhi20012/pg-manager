import { describe, it, expect } from 'vitest';
import { prisma } from '../src/db.js';
import { currentMonth } from '../src/billing.js';
import { loginAs, seedRoom, tenantBody } from './helpers.js';

async function setup() {
  const a = await loginAs('a@example.com');
  const { roomId } = await seedRoom(a, { capacity: 2, rent: 6500 });
  const t = await a.post(`/api/rooms/${roomId}/tenants`).send(tenantBody());
  return { a, tenantId: t.body.tenant.id };
}

describe('payments', () => {
  it('generates dues once per tenant per month (idempotent)', async () => {
    const { a } = await setup();
    const first = await a.post('/api/payments/generate').send({});
    expect(first.status).toBe(201);
    expect(first.body).toMatchObject({ created: 1, skipped: 0 });

    const again = await a.post('/api/payments/generate').send({});
    expect(again.body).toMatchObject({ created: 0, skipped: 1 });
  });

  it('refuses to generate dues for a future month', async () => {
    const { a } = await setup();
    const res = await a.post('/api/payments/generate').send({ month: '2999-01' });
    expect(res.status).toBe(400);
  });

  it('marks paid, undoes it, and the dashboard follows', async () => {
    const { a } = await setup();
    await a.post('/api/payments/generate').send({});
    const list = await a.get('/api/payments');
    const id = list.body.payments[0].id;

    expect((await a.post(`/api/payments/${id}/pay`)).body.payment.status).toBe('PAID');
    let dash = (await a.get('/api/dashboard')).body;
    expect(dash.collectedThisMonth).toBe(6500);
    expect(dash.occupancyRate).toBe(50); // 1 tenant, 2 beds

    expect((await a.post(`/api/payments/${id}/unpay`)).body.payment.status).toBe('PENDING');
    dash = (await a.get('/api/dashboard')).body;
    expect(dash.collectedThisMonth).toBe(0);
    expect(dash.pendingThisMonth).toBe(6500);
  });

  it('turns unpaid dues from earlier months into OVERDUE', async () => {
    const { a, tenantId } = await setup();
    await prisma.tenant.update({
      where: { id: tenantId },
      data: { joinedOn: new Date(Date.UTC(2020, 0, 1)) },
    });

    const d = new Date();
    d.setUTCDate(1);
    d.setUTCMonth(d.getUTCMonth() - 1);
    const previous = d.toISOString().slice(0, 7);
    expect(previous < currentMonth()).toBe(true);

    await a.post('/api/payments/generate').send({ month: previous });
    const res = await a.get('/api/payments?status=OVERDUE');
    expect(res.body.payments).toHaveLength(1);
    expect((await a.get('/api/dashboard')).body.overdueCount).toBe(1);
  });
});
