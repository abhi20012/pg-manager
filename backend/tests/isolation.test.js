import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { loginAs, seedRoom, tenantBody } from './helpers.js';

describe('access control', () => {
  it('blocks every API route without a session', async () => {
    for (const path of ['/api/buildings', '/api/tenants', '/api/payments', '/api/dashboard']) {
      expect((await request(app).get(path)).status).toBe(401);
    }
  });

  it("owner B cannot see, change or delete owner A's data", async () => {
    const a = await loginAs('a@example.com');
    const b = await loginAs('b@example.com');
    const { buildingId, roomId } = await seedRoom(a);
    const t = await a.post(`/api/rooms/${roomId}/tenants`).send(tenantBody());
    const tenantId = t.body.tenant.id;

    expect((await b.get(`/api/buildings/${buildingId}`)).status).toBe(404);
    expect((await b.get('/api/buildings')).body.buildings).toEqual([]);
    expect((await b.get('/api/tenants')).body.tenants).toEqual([]);
    expect((await b.get(`/api/tenants/${tenantId}`)).status).toBe(404);
    expect((await b.patch(`/api/buildings/${buildingId}`).send({ name: 'Hacked' })).status).toBe(
      404
    );
    expect((await b.delete(`/api/buildings/${buildingId}`)).status).toBe(404);
    expect(
      (await b.post(`/api/buildings/${buildingId}/rooms`).send({ number: '9', rent: 1 })).status
    ).toBe(404);
    expect((await b.post(`/api/rooms/${roomId}/tenants`).send(tenantBody())).status).toBe(404);

    // A's data is untouched
    const still = await a.get(`/api/buildings/${buildingId}`);
    expect(still.status).toBe(200);
    expect(still.body.building.name).toBe('Sunrise PG');
  });

  it('ignores an ownerId sent in the request body (mass assignment)', async () => {
    const a = await loginAs('a@example.com');
    const b = await loginAs('b@example.com');
    const res = await b
      .post('/api/buildings')
      .send({ name: 'Mine', address: 'Somewhere', city: 'Delhi', ownerId: a.owner.id });
    expect(res.status).toBe(201);
    expect(res.body.building.ownerId).toBe(b.owner.id);
    expect((await a.get('/api/buildings')).body.buildings).toEqual([]);
  });
});
