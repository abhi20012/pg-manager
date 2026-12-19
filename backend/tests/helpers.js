import request from 'supertest';
import app from '../src/app.js';

export const PASSWORD = 'StrongPass123';

// A supertest agent that keeps its cookie, so it behaves like a logged-in browser
export async function loginAs(email, name = 'Test Owner') {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/register').send({ name, email, password: PASSWORD });
  if (res.status !== 201) throw new Error(`register failed: ${res.status}`);
  agent.owner = res.body.owner;
  return agent;
}

export async function seedRoom(agent, { capacity = 2, rent = 6500 } = {}) {
  const b = await agent
    .post('/api/buildings')
    .send({ name: 'Sunrise PG', address: 'Sector 15', city: 'Delhi' });
  const buildingId = b.body.building.id;
  const r = await agent
    .post(`/api/buildings/${buildingId}/rooms`)
    .send({ number: '101', floor: 1, capacity, rent });
  return { buildingId, roomId: r.body.room.id };
}

export const tenantBody = (over = {}) => ({
  name: 'Rahul Sharma',
  phone: '9876543210',
  deposit: 6500,
  ...over,
});
