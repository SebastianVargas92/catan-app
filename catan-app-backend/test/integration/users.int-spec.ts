import request from 'supertest';
import { INestApplication } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { createTestApp, authHeader } from '../helpers/app.helper';
import { seedUser, cleanupUsers } from '../helpers/seed.helper';
import { UserRole } from '../../src/users/enums/userRole';

describe('Users — /api/users (section 2)', () => {
  let app: INestApplication;
  let ds: DataSource;

  let admin: { id: string; supabaseId: string; email: string };
  let userA: { id: string; supabaseId: string; email: string };
  let userB: { id: string; supabaseId: string; email: string };

  beforeAll(async () => {
    ({ app, dataSource: ds } = await createTestApp());
    admin = await seedUser(ds, { role: UserRole.ADMIN, email: `admin-users-${Date.now()}@test.com` });
    userA = await seedUser(ds, { role: UserRole.USER, email: `usera-${Date.now()}@test.com` });
    userB = await seedUser(ds, { role: UserRole.USER, email: `userb-${Date.now()}@test.com` });
  });

  afterAll(async () => {
    await cleanupUsers(ds, [admin.id, userA.id, userB.id]);
    await app.close();
  });

  it('2.1 returns 401 with no token', async () => {
    await request(app.getHttpServer()).get('/api/users').expect(401);
  });

  it('2.2 user can list users', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/users')
      .set('Authorization', authHeader(userA.supabaseId, userA.email))
      .expect(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it('2.3 admin can list users', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/users')
      .set('Authorization', authHeader(admin.supabaseId, admin.email))
      .expect(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it('2.4 user can get own profile via /me', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', authHeader(userA.supabaseId, userA.email))
      .expect(200);
    expect(res.body.user.id).toBe(userA.id);
  });

  it('2.5 user can get another user by id', async () => {
    const res = await request(app.getHttpServer())
      .get(`/api/users/${userB.id}`)
      .set('Authorization', authHeader(userA.supabaseId, userA.email))
      .expect(200);
    expect(res.body.id).toBe(userB.id);
  });

  it('2.6 user can update own name', async () => {
    const res = await request(app.getHttpServer())
      .patch(`/api/users/${userA.id}`)
      .set('Authorization', authHeader(userA.supabaseId, userA.email))
      .send({ name: 'Updated Name' })
      .expect(200);
    expect(res.body.name).toBe('Updated Name');
  });

  it('2.7 user cannot update another user profile (403)', async () => {
    await request(app.getHttpServer())
      .patch(`/api/users/${userB.id}`)
      .set('Authorization', authHeader(userA.supabaseId, userA.email))
      .send({ name: 'Hacked' })
      .expect(403);
  });

  it('2.8 user cannot set role via PATCH (rejected by ValidationPipe)', async () => {
    await request(app.getHttpServer())
      .patch(`/api/users/${userA.id}`)
      .set('Authorization', authHeader(userA.supabaseId, userA.email))
      .send({ name: 'Fine', role: 'admin' })
      .expect(400);
  });

  it('2.9 admin can update any user', async () => {
    const res = await request(app.getHttpServer())
      .patch(`/api/users/${userB.id}`)
      .set('Authorization', authHeader(admin.supabaseId, admin.email))
      .send({ name: 'Admin Updated' })
      .expect(200);
    expect(res.body.name).toBe('Admin Updated');
  });

  it('2.10 user cannot delete a user (403)', async () => {
    await request(app.getHttpServer())
      .delete(`/api/users/${userB.id}`)
      .set('Authorization', authHeader(userA.supabaseId, userA.email))
      .expect(403);
  });

  it('2.11 admin can delete a user', async () => {
    const target = await seedUser(ds, { email: `delete-target-${Date.now()}@test.com` });
    await request(app.getHttpServer())
      .delete(`/api/users/${target.id}`)
      .set('Authorization', authHeader(admin.supabaseId, admin.email))
      .expect(200);
  });

  it('2.12 admin deleting non-existent user returns 404', async () => {
    await request(app.getHttpServer())
      .delete('/api/users/00000000-0000-0000-0000-000000000000')
      .set('Authorization', authHeader(admin.supabaseId, admin.email))
      .expect(404);
  });
});
