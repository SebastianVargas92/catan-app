import { describe, it, expect } from 'vitest';

// ── Types ─────────────────────────────────────────────────────────────────

interface Player {
  user: { id: string; name: string };
  totalPoints: number;
  finalRank: number;
}

interface Game {
  id: string;
  type: string;
  winnerId?: string;
  players: Player[];
  createdAt: string;
}

// ── Filter helper extracted from TournamentDetailPage.tsx ─────────────────

function filterTournamentGames(
  games: Game[],
  filters: { type?: string; winnerId?: string },
): Game[] {
  return games.filter((game) => {
    if (filters.type && game.type !== filters.type) return false;
    if (filters.winnerId && game.winnerId !== filters.winnerId) return false;
    return true;
  });
}

// ── Leaderboard logic extracted from TournamentDetailPage.tsx ─────────────

interface User {
  id: string;
  name: string;
}

interface LeaderboardEntry {
  user: User;
  gamesPlayed: number;
  totalPoints: number;
  gamesWon: number;
  averagePoints: number;
  averageRank: number;
}

function buildLeaderboard(users: User[], games: Game[]): LeaderboardEntry[] {
  const stats = users.map((user) => ({
    user,
    gamesPlayed: 0,
    totalPoints: 0,
    totalRank: 0,
    gamesWon: 0,
    averagePoints: 0,
    averageRank: 0,
  }));

  const statsByUserId = new Map(stats.map((entry) => [entry.user.id, entry]));

  games.forEach((game) => {
    game.players.forEach((player) => {
      const entry = statsByUserId.get(player.user.id);
      if (!entry) return;
      entry.gamesPlayed += 1;
      entry.totalPoints += player.totalPoints;
      entry.totalRank += player.finalRank;
      if (game.winnerId === player.user.id) {
        entry.gamesWon += 1;
      }
    });
  });

  return stats
    .map((entry) => ({
      ...entry,
      averagePoints: entry.gamesPlayed
        ? +(entry.totalPoints / entry.gamesPlayed).toFixed(3)
        : 0,
      averageRank: entry.gamesPlayed
        ? +(entry.totalRank / entry.gamesPlayed).toFixed(2)
        : 0,
    }))
    .sort((a, b) => {
      if (b.gamesWon !== a.gamesWon) return b.gamesWon - a.gamesWon;
      if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
      return a.averageRank - b.averageRank;
    });
}

// ── Test data ──────────────────────────────────────────────────────────────

const alice: User = { id: 'alice', name: 'Alice' };
const bob: User = { id: 'bob', name: 'Bob' };
const charlie: User = { id: 'charlie', name: 'Charlie' };

const games: Game[] = [
  {
    id: 'g1',
    type: 'catan',
    winnerId: alice.id,
    players: [
      { user: alice, totalPoints: 10, finalRank: 1 },
      { user: bob, totalPoints: 7, finalRank: 2 },
    ],
    createdAt: '2024-01-01T00:00:00Z',
  },
  {
    id: 'g2',
    type: 'seafarers',
    winnerId: alice.id,
    players: [
      { user: alice, totalPoints: 11, finalRank: 1 },
      { user: charlie, totalPoints: 6, finalRank: 2 },
    ],
    createdAt: '2024-01-02T00:00:00Z',
  },
  {
    id: 'g3',
    type: 'catan',
    winnerId: bob.id,
    players: [
      { user: bob, totalPoints: 10, finalRank: 1 },
      { user: alice, totalPoints: 8, finalRank: 2 },
    ],
    createdAt: '2024-01-03T00:00:00Z',
  },
];

// ── Tests ──────────────────────────────────────────────────────────────────

describe('TournamentDetailPage — game filter logic (section 7.2)', () => {
  it('no filters → all games', () => {
    expect(filterTournamentGames(games, {})).toHaveLength(3);
  });

  it('filter by type → matching games only', () => {
    const result = filterTournamentGames(games, { type: 'seafarers' });
    expect(result.map((g) => g.id)).toEqual(['g2']);
  });

  it('filter by winner → games won by that player', () => {
    const result = filterTournamentGames(games, { winnerId: bob.id });
    expect(result.map((g) => g.id)).toEqual(['g3']);
  });

  it('combined filter type + winner → AND semantics', () => {
    const result = filterTournamentGames(games, {
      type: 'catan',
      winnerId: alice.id,
    });
    expect(result.map((g) => g.id)).toEqual(['g1']);
  });

  it('filter matches nothing → empty', () => {
    expect(filterTournamentGames(games, { type: 'nope' })).toHaveLength(0);
  });
});

describe('TournamentDetailPage — leaderboard logic (section 7.2)', () => {
  const users = [alice, bob, charlie];

  it('correct gamesPlayed count per user', () => {
    const lb = buildLeaderboard(users, games);
    const aliceEntry = lb.find((e) => e.user.id === alice.id)!;
    expect(aliceEntry.gamesPlayed).toBe(3);

    const charlieEntry = lb.find((e) => e.user.id === charlie.id)!;
    expect(charlieEntry.gamesPlayed).toBe(1);
  });

  it('correct gamesWon count', () => {
    const lb = buildLeaderboard(users, games);
    const aliceEntry = lb.find((e) => e.user.id === alice.id)!;
    expect(aliceEntry.gamesWon).toBe(2);
    const bobEntry = lb.find((e) => e.user.id === bob.id)!;
    expect(bobEntry.gamesWon).toBe(1);
  });

  it('averagePoints rounded to 3 decimal places', () => {
    const lb = buildLeaderboard(users, games);
    // Alice: (10 + 11 + 8) / 3 = 9.667
    const aliceEntry = lb.find((e) => e.user.id === alice.id)!;
    expect(aliceEntry.averagePoints).toBeCloseTo(9.667, 3);
  });

  it('player with no games has averagePoints = 0', () => {
    const extraUser: User = { id: 'dave', name: 'Dave' };
    const lb = buildLeaderboard([...users, extraUser], games);
    const daveEntry = lb.find((e) => e.user.id === extraUser.id)!;
    expect(daveEntry.averagePoints).toBe(0);
    expect(daveEntry.gamesPlayed).toBe(0);
  });

  it('sorted: more wins comes first', () => {
    const lb = buildLeaderboard(users, games);
    expect(lb[0].user.id).toBe(alice.id); // 2 wins
    expect(lb[1].user.id).toBe(bob.id);   // 1 win
  });

  it('tie in wins: higher totalPoints wins the tiebreak', () => {
    // alice and bob both with 1 win, alice has more total points
    const tieGames: Game[] = [
      {
        id: 'tg1',
        type: 'catan',
        winnerId: alice.id,
        players: [
          { user: alice, totalPoints: 15, finalRank: 1 },
          { user: bob, totalPoints: 5, finalRank: 2 },
        ],
        createdAt: '2024-01-01T00:00:00Z',
      },
      {
        id: 'tg2',
        type: 'catan',
        winnerId: bob.id,
        players: [
          { user: bob, totalPoints: 11, finalRank: 1 },
          { user: alice, totalPoints: 8, finalRank: 2 },
        ],
        createdAt: '2024-01-02T00:00:00Z',
      },
    ];
    const lb = buildLeaderboard([alice, bob], tieGames);
    // Both have 1 win. Alice total = 23, Bob total = 16. Alice should come first.
    expect(lb[0].user.id).toBe(alice.id);
  });

  it('player not in users list is ignored', () => {
    const lb = buildLeaderboard([alice], games);
    expect(lb).toHaveLength(1);
    expect(lb[0].user.id).toBe(alice.id);
  });
});
