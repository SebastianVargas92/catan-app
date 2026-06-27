import request from 'supertest';
import { INestApplication } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { createTestApp, authHeader } from '../helpers/app.helper';
import {
  seedUser,
  seedTournament,
  cleanupUsers,
  cleanupTournaments,
} from '../helpers/seed.helper';
import { UserRole } from '../../src/users/enums/userRole';

describe('Tournaments — /api/tournaments (section 3)', () => {
  let app: INestApplication;
  let ds: DataSource;

  let admin: { id: string; supabaseId: string; email: string };
  let member: { id: string; supabaseId: string; email: string };
  let outsider: { id: string; supabaseId: string; email: string };
  let tournamentId: string;
  let outsiderTournamentId: string;
  const createdTournamentIds: string[] = [];

  beforeAll(async () => {
    ({ app, dataSource: ds } = await createTestApp());

    admin = await seedUser(ds, { role: UserRole.ADMIN, email: `admin-tourn-${Date.now()}@test.com` });
    member = await seedUser(ds, { email: `member-${Date.now()}@test.com` });
    outsider = await seedUser(ds, { email: `outsider-${Date.now()}@test.com` });

    tournamentId = await seedTournament(ds, [member.id], { name: 'Members Tournament' });
    outsiderTournamentId = await seedTournament(ds, [outsider.id], {
      name: 'Outsider Tournament',
    });
    createdTournamentIds.push(tournamentId, outsiderTournamentId);
  });

  afterAll(async () => {
    await cleanupTournaments(ds, createdTournamentIds);
    await cleanupUsers(ds, [admin.id, member.id, outsider.id]);
    await app.close();
  });

  it('3.1 unauthenticated request returns 401', async () => {
    await request(app.getHttpServer()).get('/api/tournaments').expect(401);
  });

  it('3.2 admin can see all tournaments', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/tournaments')
      .set('Authorization', authHeader(admin.supabaseId, admin.email))
      .expect(200);
    const ids = res.body.map((t: any) => t.id);
    expect(ids).toContain(tournamentId);
    expect(ids).toContain(outsiderTournamentId);
  });

  it('3.3 member only sees tournaments they are in', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/tournaments')
      .set('Authorization', authHeader(member.supabaseId, member.email))
      .expect(200);
    const ids = res.body.map((t: any) => t.id);
    expect(ids).toContain(tournamentId);
    expect(ids).not.toContain(outsiderTournamentId);
  });

  it('3.4 member cannot see ranking of tournament they are not in (403)', async () => {
    await request(app.getHttpServer())
      .get(`/api/tournaments/${outsiderTournamentId}/ranking`)
      .set('Authorization', authHeader(member.supabaseId, member.email))
      .expect(403);
  });

  it('3.5 member can see ranking of their tournament', async () => {
    await request(app.getHttpServer())
      .get(`/api/tournaments/${tournamentId}/ranking`)
      .set('Authorization', authHeader(member.supabaseId, member.email))
      .expect(200);
  });

  it('3.6 non-admin cannot create a tournament (403)', async () => {
    await request(app.getHttpServer())
      .post('/api/tournaments')
      .set('Authorization', authHeader(member.supabaseId, member.email))
      .send({ name: 'Unauthorized Tournament' })
      .expect(403);
  });

  it('3.7 admin can create a tournament', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/tournaments')
      .set('Authorization', authHeader(admin.supabaseId, admin.email))
      .send({ name: 'New Admin Tournament', userIds: [member.id] })
      .expect(201);
    expect(res.body.id).toBeDefined();
    createdTournamentIds.push(res.body.id);
  });

  it('3.8 non-admin cannot finish a tournament (403)', async () => {
    await request(app.getHttpServer())
      .patch(`/api/tournaments/${tournamentId}/finish`)
      .set('Authorization', authHeader(member.supabaseId, member.email))
      .expect(403);
  });

  it('3.9 admin can finish a tournament', async () => {
    const toFinish = await seedTournament(ds, [member.id], { name: 'Finish Me' });
    createdTournamentIds.push(toFinish);
    const res = await request(app.getHttpServer())
      .patch(`/api/tournaments/${toFinish}/finish`)
      .set('Authorization', authHeader(admin.supabaseId, admin.email))
      .expect(200);
    expect(res.body.status).toBe('CLOSED');
  });
});
