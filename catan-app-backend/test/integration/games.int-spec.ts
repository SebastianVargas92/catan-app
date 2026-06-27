import request from 'supertest';
import { INestApplication } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { createTestApp, authHeader } from '../helpers/app.helper';
import {
  seedUser,
  seedTournament,
  seedGame,
  cleanupUsers,
  cleanupTournaments,
  cleanupGames,
} from '../helpers/seed.helper';
import { UserRole } from '../../src/users/enums/userRole';
import { GameType } from '../../src/games/enums/game-type.enum';

describe('Games — /api/games (section 4)', () => {
  let app: INestApplication;
  let ds: DataSource;

  let admin: { id: string; supabaseId: string; email: string };
  let member: { id: string; supabaseId: string; email: string };
  let member2: { id: string; supabaseId: string; email: string };
  let member3: { id: string; supabaseId: string; email: string };
  let outsider: { id: string; supabaseId: string; email: string };
  let tournamentId: string;
  let outsiderTournamentId: string;
  let gameId: string;
  let outsiderGameId: string;
  const createdGameIds: string[] = [];
  const createdTournamentIds: string[] = [];

  beforeAll(async () => {
    ({ app, dataSource: ds } = await createTestApp());

    admin = await seedUser(ds, { role: UserRole.ADMIN, email: `admin-games-${Date.now()}@test.com` });
    member = await seedUser(ds, { email: `gm-member-${Date.now()}@test.com` });
    member2 = await seedUser(ds, { email: `gm-member2-${Date.now()}@test.com` });
    member3 = await seedUser(ds, { email: `gm-member3-${Date.now()}@test.com` });
    outsider = await seedUser(ds, { email: `gm-outsider-${Date.now()}@test.com` });

    tournamentId = await seedTournament(ds, [member.id, member2.id, member3.id]);
    outsiderTournamentId = await seedTournament(ds, [outsider.id]);
    createdTournamentIds.push(tournamentId, outsiderTournamentId);

    gameId = await seedGame(ds, tournamentId, [
      { userId: member.id, totalPoints: 10, finalRank: 1 },
    ]);
    outsiderGameId = await seedGame(ds, outsiderTournamentId, [
      { userId: outsider.id, totalPoints: 8, finalRank: 1 },
    ]);
    createdGameIds.push(gameId, outsiderGameId);
  });

  afterAll(async () => {
    await cleanupGames(ds, createdGameIds);
    await cleanupTournaments(ds, createdTournamentIds);
    await cleanupUsers(ds, [admin.id, member.id, member2.id, member3.id, outsider.id]);
    await app.close();
  });

  it('4.1 unauthenticated request returns 401', async () => {
    await request(app.getHttpServer()).get('/api/games').expect(401);
  });

  it('4.2 admin sees all games', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/games')
      .set('Authorization', authHeader(admin.supabaseId, admin.email))
      .expect(200);
    const ids = res.body.map((g: any) => g.id);
    expect(ids).toContain(gameId);
    expect(ids).toContain(outsiderGameId);
  });

  it('4.3 member only sees games in their tournaments', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/games')
      .set('Authorization', authHeader(member.supabaseId, member.email))
      .expect(200);
    const ids = res.body.map((g: any) => g.id);
    expect(ids).toContain(gameId);
    expect(ids).not.toContain(outsiderGameId);
  });

  it('4.4 member can get game from own tournament', async () => {
    await request(app.getHttpServer())
      .get(`/api/games/${gameId}`)
      .set('Authorization', authHeader(member.supabaseId, member.email))
      .expect(200);
  });

  it('4.5 member cannot get game from another tournament (403)', async () => {
    await request(app.getHttpServer())
      .get(`/api/games/${outsiderGameId}`)
      .set('Authorization', authHeader(member.supabaseId, member.email))
      .expect(403);
  });

  it('4.6 member cannot get games by outsider tournament (403)', async () => {
    await request(app.getHttpServer())
      .get(`/api/games/tournament/${outsiderTournamentId}`)
      .set('Authorization', authHeader(member.supabaseId, member.email))
      .expect(403);
  });

  it('4.7 non-admin cannot create a game (403)', async () => {
    await request(app.getHttpServer())
      .post('/api/games')
      .set('Authorization', authHeader(member.supabaseId, member.email))
      .send({
        type: GameType.CATAN,
        tournamentId,
        players: [
          { userId: member.id, expansionPoints: 6, roadsWin: true, knightsWin: false, victoryCardPoints: 2 },
          { userId: member2.id, expansionPoints: 5, roadsWin: false, knightsWin: true, victoryCardPoints: 0 },
          { userId: member3.id, expansionPoints: 4, roadsWin: false, knightsWin: false, victoryCardPoints: 0 },
        ],
      })
      .expect(403);
  });

  it('4.8 admin can create a game', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/games')
      .set('Authorization', authHeader(admin.supabaseId, admin.email))
      .send({
        type: GameType.CATAN,
        tournamentId,
        players: [
          { userId: member.id, expansionPoints: 6, roadsWin: true, knightsWin: false, victoryCardPoints: 2 },
          { userId: member2.id, expansionPoints: 5, roadsWin: false, knightsWin: true, victoryCardPoints: 0 },
          { userId: member3.id, expansionPoints: 4, roadsWin: false, knightsWin: false, victoryCardPoints: 0 },
        ],
      })
      .expect(201);
    expect(res.body.id).toBeDefined();
    createdGameIds.push(res.body.id);
  });
});
