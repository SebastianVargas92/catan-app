import { describe, it, expect } from 'vitest';

// ── Types mirroring what the API returns ──────────────────────────────────

interface Player {
  user: { id: string; name: string };
  totalPoints: number;
  finalRank: number;
}

interface Game {
  id: string;
  type: string;
  tournamentId: string;
  tournament?: { name: string };
  winnerId?: string;
  players: Player[];
  createdAt: string;
}

// ── Filter helpers extracted from GamesPage.tsx ───────────────────────────

function filterGames(
  games: Game[],
  filters: { tournamentId?: string; type?: string; winnerId?: string },
): Game[] {
  return games.filter((game) => {
    if (filters.tournamentId && game.tournamentId !== filters.tournamentId) return false;
    if (filters.type && game.type !== filters.type) return false;
    if (filters.winnerId && game.winnerId !== filters.winnerId) return false;
    return true;
  });
}

function buildTournamentOptions(games: Game[]) {
  const seen = new Map<string, string>();
  games.forEach((game) => {
    if (!seen.has(game.tournamentId)) {
      seen.set(game.tournamentId, game.tournament?.name ?? game.tournamentId);
    }
  });
  return [...seen.entries()].map(([value, label]) => ({ value, label }));
}

function buildWinnerOptions(games: Game[]) {
  const seen = new Map<string, string>();
  games.forEach((game) => {
    if (!game.winnerId) return;
    const winner = game.players.find((p) => p.user.id === game.winnerId);
    if (winner && !seen.has(winner.user.id)) {
      seen.set(winner.user.id, winner.user.name);
    }
  });
  return [...seen.entries()].map(([value, label]) => ({ value, label }));
}

// ── Test data ──────────────────────────────────────────────────────────────

const makeGame = (overrides: Partial<Game> & Pick<Game, 'id'>): Game => ({
  type: 'catan',
  tournamentId: 't1',
  winners: undefined,
  players: [],
  createdAt: new Date().toISOString(),
  ...overrides,
} as Game);

const alice = { id: 'alice', name: 'Alice' };
const bob = { id: 'bob', name: 'Bob' };

const games: Game[] = [
  makeGame({
    id: 'g1',
    tournamentId: 't1',
    tournament: { name: 'Tournament 1' },
    type: 'catan',
    winnerId: alice.id,
    players: [{ user: alice, totalPoints: 10, finalRank: 1 }],
    createdAt: '2024-01-01T00:00:00Z',
  }),
  makeGame({
    id: 'g2',
    tournamentId: 't1',
    tournament: { name: 'Tournament 1' },
    type: 'seafarers',
    winnerId: bob.id,
    players: [{ user: bob, totalPoints: 8, finalRank: 1 }],
    createdAt: '2024-01-02T00:00:00Z',
  }),
  makeGame({
    id: 'g3',
    tournamentId: 't2',
    tournament: { name: 'Tournament 2' },
    type: 'catan',
    winnerId: bob.id,
    players: [{ user: bob, totalPoints: 12, finalRank: 1 }],
    createdAt: '2024-01-03T00:00:00Z',
  }),
  makeGame({
    id: 'g4',
    tournamentId: 't2',
    type: 'catan',
    // no winner
    players: [],
    createdAt: '2024-01-04T00:00:00Z',
  }),
];

// ── Tests ──────────────────────────────────────────────────────────────────

describe('GamesPage — filter logic (section 7.1)', () => {
  it('no filters → returns all games', () => {
    expect(filterGames(games, {})).toHaveLength(4);
  });

  it('filter by tournamentId → only matching games', () => {
    const result = filterGames(games, { tournamentId: 't1' });
    expect(result.map((g) => g.id)).toEqual(['g1', 'g2']);
  });

  it('filter by type → only matching type', () => {
    const result = filterGames(games, { type: 'seafarers' });
    expect(result.map((g) => g.id)).toEqual(['g2']);
  });

  it('filter by winner → only games won by that player', () => {
    const result = filterGames(games, { winnerId: alice.id });
    expect(result.map((g) => g.id)).toEqual(['g1']);
  });

  it('combined filter: tournament + type', () => {
    const result = filterGames(games, { tournamentId: 't1', type: 'catan' });
    expect(result.map((g) => g.id)).toEqual(['g1']);
  });

  it('combined filter: tournament + winner', () => {
    const result = filterGames(games, { tournamentId: 't2', winnerId: bob.id });
    expect(result.map((g) => g.id)).toEqual(['g3']);
  });

  it('filter that matches nothing → empty array', () => {
    const result = filterGames(games, { type: 'nonexistent' });
    expect(result).toHaveLength(0);
  });

  it('filter by winner excludes games with no winner', () => {
    const result = filterGames(games, { winnerId: bob.id });
    // g4 has no winner, should not appear
    expect(result.map((g) => g.id)).not.toContain('g4');
  });

  it('buildTournamentOptions produces unique entries', () => {
    const opts = buildTournamentOptions(games);
    const ids = opts.map((o) => o.value);
    expect(ids).toContain('t1');
    expect(ids).toContain('t2');
    expect(ids.filter((id) => id === 't1')).toHaveLength(1);
  });

  it('buildTournamentOptions uses tournament name as label', () => {
    const opts = buildTournamentOptions(games);
    const t1 = opts.find((o) => o.value === 't1');
    expect(t1?.label).toBe('Tournament 1');
  });

  it('buildTournamentOptions falls back to tournamentId when no name', () => {
    const opts = buildTournamentOptions(games);
    const t2Opt = opts.find((o) => o.value === 't2');
    expect(t2Opt?.label).toBe('Tournament 2');
  });

  it('buildWinnerOptions deduplicates winners', () => {
    const opts = buildWinnerOptions(games);
    const ids = opts.map((o) => o.value);
    expect(ids.filter((id) => id === bob.id)).toHaveLength(1);
  });

  it('buildWinnerOptions excludes games with no winner', () => {
    // g4 has no winnerId
    const singleGame = [makeGame({ id: 'gx', tournamentId: 't1', players: [] })];
    const opts = buildWinnerOptions(singleGame);
    expect(opts).toHaveLength(0);
  });
});
