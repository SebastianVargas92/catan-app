import { DataSource } from 'typeorm';
import { UserRole } from '../../src/users/enums/userRole';
import { TournamentStatus } from '../../src/tournaments/enums/tournament-status.enum';
import { GameType } from '../../src/games/enums/game-type.enum';
import { v4 as uuid } from 'uuid';

// ─── Seed helpers ────────────────────────────────────────────────────────────

export async function seedUser(
  ds: DataSource,
  overrides: { name?: string; email?: string; role?: UserRole; supabaseId?: string } = {},
) {
  const id = uuid();
  const supabaseId = overrides.supabaseId ?? uuid();
  await ds.query(
    `INSERT INTO users (id, name, email, role, "supabaseId", "createdAt", "updatedAt")
     VALUES ($1, $2, $3, $4, $5, NOW(), NOW())`,
    [
      id,
      overrides.name ?? `User ${id.slice(0, 6)}`,
      overrides.email ?? `${id.slice(0, 6)}@test.com`,
      overrides.role ?? UserRole.USER,
      supabaseId,
    ],
  );
  return { id, supabaseId, email: overrides.email ?? `${id.slice(0, 6)}@test.com` };
}

export async function seedTournament(
  ds: DataSource,
  userIds: string[],
  overrides: { name?: string; status?: TournamentStatus } = {},
) {
  const id = uuid();
  await ds.query(
    `INSERT INTO tournaments (id, name, status, "createdAt")
     VALUES ($1, $2, $3, NOW())`,
    [id, overrides.name ?? `Tournament ${id.slice(0, 6)}`, overrides.status ?? TournamentStatus.ACTIVE],
  );
  for (const userId of userIds) {
    await ds.query(
      `INSERT INTO tournament_users ("tournamentsId", "usersId") VALUES ($1, $2)`,
      [id, userId],
    );
  }
  return id;
}

export async function seedGame(
  ds: DataSource,
  tournamentId: string,
  players: { userId: string; totalPoints: number; finalRank: number }[],
  overrides: { type?: GameType } = {},
) {
  const gameId = uuid();
  const winner = players.find((p) => p.finalRank === 1);

  await ds.query(
    `INSERT INTO games (id, type, "tournamentId", "winnerId", "createdAt")
     VALUES ($1, $2, $3, $4, NOW())`,
    [gameId, overrides.type ?? GameType.CATAN, tournamentId, winner?.userId ?? null],
  );

  for (const p of players) {
    await ds.query(
      `INSERT INTO game_players (id, "gameId", "userId", "totalPoints", "finalRank", "roadsWin", "knightsWin", "victoryCardPoints", "expansionPoints")
       VALUES ($1, $2, $3, $4, $5, false, false, 0, 0)`,
      [uuid(), gameId, p.userId, p.totalPoints, p.finalRank],
    );
  }

  return gameId;
}

// ─── Cleanup helpers ─────────────────────────────────────────────────────────

export async function cleanupUsers(ds: DataSource, ids: string[]) {
  if (!ids.length) return;
  await ds.query(`DELETE FROM users WHERE id = ANY($1::uuid[])`, [ids]);
}

export async function cleanupTournaments(ds: DataSource, ids: string[]) {
  if (!ids.length) return;
  await ds.query(`DELETE FROM tournaments WHERE id = ANY($1::uuid[])`, [ids]);
}

export async function cleanupGames(ds: DataSource, ids: string[]) {
  if (!ids.length) return;
  await ds.query(`DELETE FROM games WHERE id = ANY($1::uuid[])`, [ids]);
}
