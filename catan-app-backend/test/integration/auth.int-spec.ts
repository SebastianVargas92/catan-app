import request from 'supertest';
import { INestApplication } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { createTestApp, authHeader } from '../helpers/app.helper';
import { seedUser, cleanupUsers } from '../helpers/seed.helper';
import { UserRole } from '../../src/users/enums/userRole';

describe('Auth — /api/auth/me (section 1)', () => {
  let app: INestApplication;
  let ds: DataSource;
  const seededUserIds: string[] = [];

  beforeAll(async () => {
    ({ app, dataSource: ds } = await createTestApp());
  });

  afterAll(async () => {
    await cleanupUsers(ds, seededUserIds);
    await app.close();
  });

  it('1.1 returns 401 when no Authorization header', async () => {
    await request(app.getHttpServer()).get('/api/auth/me').expect(401);
  });

  it('1.2 returns 401 with invalid token', async () => {
    await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', 'Bearer bad-token')
      .expect(401);
  });

  it('1.3 creates a new DB user on first sync (returns 200)', async () => {
    const supabaseId = 'new-supa-' + Date.now();
    const email = `new-${Date.now()}@test.com`;

    const res = await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', authHeader(supabaseId, email))
      .expect(200);

    expect(res.body.user).toBeDefined();
    expect(res.body.user.email).toBe(email);
    expect(res.body.user.role).toBe('user');
    seededUserIds.push(res.body.user.id);
  });

  it('1.4 returns existing user without creating duplicate', async () => {
    const seed = await seedUser(ds, { email: `existing-${Date.now()}@test.com` });
    seededUserIds.push(seed.id);

    const res1 = await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', authHeader(seed.supabaseId, seed.email))
      .expect(200);

    const res2 = await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', authHeader(seed.supabaseId, seed.email))
      .expect(200);

    expect(res1.body.user.id).toBe(res2.body.user.id);
  });

  it('1.5 links existing DB user by email when supabaseId is null', async () => {
    const email = `unseeded-${Date.now()}@test.com`;
    const seed = await seedUser(ds, { email, supabaseId: undefined });
    // override supabaseId to null in DB to simulate unseeded account
    await ds.query(`UPDATE users SET "supabaseId" = NULL WHERE id = $1`, [seed.id]);
    seededUserIds.push(seed.id);

    const newSupabaseId = 'linked-supa-' + Date.now();
    const res = await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', authHeader(newSupabaseId, email))
      .expect(200);

    expect(res.body.user.id).toBe(seed.id);
    // Verify the supabaseId was linked
    const [row] = await ds.query(`SELECT "supabaseId" FROM users WHERE id = $1`, [seed.id]);
    expect(row.supabaseId).toBe(newSupabaseId);
  });

  it('1.6 ignores role in payload — new user always gets role=user', async () => {
    const supabaseId = 'role-test-' + Date.now();
    const email = `role-${Date.now()}@test.com`;

    const res = await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', authHeader(supabaseId, email))
      .send({ role: 'admin' })
      .expect(200);

    expect(res.body.user.role).toBe('user');
    seededUserIds.push(res.body.user.id);
  });
});
