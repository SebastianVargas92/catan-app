# Design: Tournaments

## Architectural Overview

The `tournaments` module manages the lifecycle of tournament entities and provides the primary ranking computation. It depends on `UsersModule` (to resolve participants at creation time) and `GamePlayersModule` / `GamesModule` (indirectly, to compute rankings via `GamePlayer` repository).

The frontend `TournamentDetailPage` computes its own client-side leaderboard from game data — the server-side ranking endpoint (`GET /api/tournaments/:id/ranking`) exists and is correct but is not used by the frontend.

---

## Component / Module Structure

```
src/tournaments/
  tournaments.module.ts      # Registers Tournament, GamePlayer, User entities; imports UsersModule
  tournaments.controller.ts  # HTTP routes
  tournaments.service.ts     # Business logic
  entities/
    tournament.entity.ts     # TypeORM entity
  dto/
    create-tournament.dto.ts # Validated input for tournament creation
    tournament-ranking-dto.ts # Output shape for ranking (used as documentation; not enforced)
```

---

## Service Interactions

```
TournamentsService depends on:
  - Repository<Tournament>   (injected)
  - Repository<GamePlayer>   (injected — for ranking aggregation)
  - Repository<User>         (injected — to resolve userIds at creation)
```

`TournamentsModule` is imported by:
- `GamesModule` — injects `Repository<Tournament>` to validate tournament existence during game creation.

---

## Data Model

```
@Entity('tournaments')
class Tournament {
  @PrimaryGeneratedColumn('uuid')
  id: string

  @Column({ type: 'varchar', length: 100 })
  name: string

  @Column({ type: 'enum', enum: GameType })
  type: GameType   // 'CATAN' | 'CITIES'

  @CreateDateColumn()
  createdAt: Date

  @ManyToMany(() => User, (u) => u.tournaments)
  @JoinTable({ name: 'tournament_users' })
  users: User[]

  @OneToMany(() => Game, (g) => g.tournament)
  games: Game[]
}
```

Join table: `tournament_users` with columns `tournaments_id` and `users_id`.

There is no `updatedAt` column on `Tournament`.

---

## API Structure

### `POST /api/tournaments`

**Input (`CreateTournamentDto`):**
```json
{
  "name": "Spring Cup",
  "type": "CATAN",
  "userIds": ["uuid1", "uuid2", "uuid3"]
}
```

**Logic:**
1. Look up all users by `userIds` using `In(userIds)`.
2. Validate `users.length === userIds.length`.
3. Create and save the tournament.
4. Re-fetch with `relations: ['users']` to return the full object.

**Response:** Created `Tournament` with `users` array.

---

### `GET /api/tournaments`

**Logic:** `find({ relations: ['users'], order: { createdAt: 'DESC' } })`

**Response:** Array of `Tournament` objects, each with `users` array, ordered newest-first.

---

### `GET /api/tournaments/:id/ranking`

**Logic:** Raw SQL aggregation via `createQueryBuilder` on `game_players`:

```sql
SELECT
  user.id        AS userId,
  user.name      AS name,
  COUNT(gp.id)   AS gamesPlayed,
  SUM(CASE WHEN gp.finalRank = 1 THEN 1 ELSE 0 END) AS wins,
  COALESCE(SUM(gp.victoryPoints), 0) AS totalPoints,
  COALESCE(AVG(gp.victoryPoints), 0) AS avgPoints
FROM game_players gp
JOIN users user ON ...
JOIN games game ON ...
WHERE game.tournamentId = :tournamentId
GROUP BY user.id, user.name
ORDER BY totalPoints DESC, wins DESC, avgPoints DESC
```

**Response:** Array of `TournamentRankingDto`:
```json
[
  {
    "userId": "uuid",
    "name": "Player Name",
    "gamesPlayed": 5,
    "wins": 2,
    "totalPoints": 48,
    "avgPoints": 9.6
  }
]
```

All numeric fields are explicitly cast with `Number()` after raw query results.

---

## Frontend Integration

### Tournaments List Page (`/`)

- `useTournaments()` → `GET /api/tournaments`
- `useCreateTournament()` mutation → `POST /api/tournaments`
- On mutation success: invalidates `["tournaments"]` query key.
- `useUsers()` → `GET /api/users` (used in create modal to populate user selector).

### Tournament Detail Page (`/tournaments/:id`)

- Tournament data comes from the cached `useTournaments()` response — **no individual tournament fetch endpoint exists**.
- `useGamesByTournament(id)` → `GET /api/games/tournament/:id?page=1&limit=50`
- The leaderboard is computed client-side in `TournamentDetailPage` using `useMemo`:
  - Groups game player records by `user.id`.
  - Sorts by: `gamesWon DESC → totalPoints DESC → averageRank ASC`.
- `GET /api/tournaments/:id/ranking` is **not called** by the frontend.

---

## Security Considerations

- No authentication or authorization is applied to tournament endpoints.
- The ranking query uses parameterized input (`where game.tournamentId = :tournamentId`), preventing SQL injection.

---

## External Dependencies

None beyond TypeORM and other internal modules.

---

## Important Implementation Details

- There is no `GET /api/tournaments/:id` endpoint. Retrieving a specific tournament by ID from the frontend requires filtering the full list.
- There is no `DELETE` or `PATCH` endpoint for tournaments.
- `Tournament` has no `updatedAt` timestamp.
- The re-fetch after creation (`findOne({ where: { id: saved.id }, relations: ['users'] })`) is necessary because `save()` does not return the `users` relation.
- The frontend client-side leaderboard (`TournamentDetailPage`) and the server-side ranking (`GET .../ranking`) use different sort criteria and may produce different orderings.
