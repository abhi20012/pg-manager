import { describe, it, expect } from 'vitest';
import { loginAs, seedRoom, tenantBody } from './helpers.js';

describe('rooms and tenants', () => {
  it('rejects a duplicate room number in a building with 409', async () => {
    const a = await loginAs('a@example.com');
    const { buildingId } = await seedRoom(a);
    const res = await a
      .post(`/api/buildings/${buildingId}/rooms`)
      .send({ number: '101', rent: 5000 });
    expect(res.status).toBe(409);
  });

  it('refuses a tenant when the room is full', async () => {
    const a = await loginAs('a@example.com');
    const { roomId } = await seedRoom(a, { capacity: 1 });
    expect((await a.post(`/api/rooms/${roomId}/tenants`).send(tenantBody())).status).toBe(201);
    const second = await a
      .post(`/api/rooms/${roomId}/tenants`)
      .send(tenantBody({ name: 'Second One' }));
    expect(second.status).toBe(409);
  });

  it('validates the phone number', async () => {
    const a = await loginAs('a@example.com');
    const { roomId } = await seedRoom(a);
    const res = await a.post(`/api/rooms/${roomId}/tenants`).send(tenantBody({ phone: '12345' }));
    expect(res.status).toBe(400);
  });

  it('does not allow capacity below the current tenant count', async () => {
    const a = await loginAs('a@example.com');
    const { roomId } = await seedRoom(a, { capacity: 2 });
    await a.post(`/api/rooms/${roomId}/tenants`).send(tenantBody());
    await a.post(`/api/rooms/${roomId}/tenants`).send(tenantBody({ name: 'Second One' }));
    const res = await a.patch(`/api/rooms/${roomId}`).send({ capacity: 1 });
    expect(res.status).toBe(400);
  });

  it('check-out frees the bed but keeps the tenant record', async () => {
    const a = await loginAs('a@example.com');
    const { roomId } = await seedRoom(a, { capacity: 1 });
    const t = await a.post(`/api/rooms/${roomId}/tenants`).send(tenantBody());
    const out = await a.post(`/api/tenants/${t.body.tenant.id}/checkout`);
    expect(out.status).toBe(200);
    expect(out.body.tenant.leftOn).not.toBeNull();
    expect(
      (await a.post(`/api/rooms/${roomId}/tenants`).send(tenantBody({ name: 'New One' }))).status
    ).toBe(201);
  });
});
