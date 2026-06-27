# Design: Games

## Architectural Overview

The `games` module is the most complex module in the backend. Game creation is a transactional operation that validates multiple entities, computes derived fields, and saves multiple records atomically. Querying games always eagerly loads the nested `players → user` relation tree.

`GamesModule` depends on `UsersModule` and `TournamentsModule` for cross-entity validation.

---

## Component / Module Structure

```
src/games/
  games.module.ts          # Registers Game, GamePlayer, User, Tournament entities
  games.controller.ts      # HTTP routes
  games.service.ts         # Business logic (create + queries)
  entities/
    game.entity.ts         # TypeORM entity
  dto/
    create-game.dto.ts     # CreateGameDto + nested GamePlayerInputDto
  enums/
    game-type.enum.ts      # GameType: CATAN | CITIES
```

`GamesService` is exported from `GamesModule` so that `GamePlayersModule` can call `getGameById()` after stat updates.

---

## Service Interactions

```
GamesService depends on:
  - Repository<Game>
  - Repository<GamePlayer>
  - Repository<User>
  - Repository<Tournament>
  - DataSource              (for transactions)

GamesModule is imported by:
  - GamePlayersModule  → injects GamesService.getGameById()
```

---

## Data Model

```
@Entity('games')
class Game {
  @PrimaryGeneratedColumn('uuid')
  id: string

  @Column({ type: 'enum', enum: GameType })
  type: GameType

  @Column({ type: 'uuid', nullable: true })
  winnerId?: string                          // Denormalized; not a FK constraint

  @Column({ type: 'varchar', nullable: true })
  photoUrl?: string                          // Present but unused

  @Index()
  @Column({ type: 'uuid' })
  tournamentId: string

  @ManyToOne(() => Tournament, (t) => t.games, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'tournamentId' })
  tournament: Tournament

  @OneToMany(() => GamePlayer, (gp) => gp.game, { cascade: true })
  players: GamePlayer[]

  @CreateDateColumn()
  createdAt: Date

  @UpdateDateColumn()
  updatedAt: Date
}
```

`tournamentId` has a database index for efficient filtering (`GET /api/games/tournament/:tournamentId`).

---

## Creation Transaction Flow

```
GamesService.create(CreateGameDto)
  │
  └─ DataSource.transaction(manager => {
        1. manager.findOne(Tournament, { where: { id: tournamentId }, relations: ['users'] })
           → 404 if not found
        2. Filter: any player.userId not in tournament.users → 400
        3. manager.find(User, { where: userIds.map(id => ({ id })) })
           → 400 if users.length !== userIds.length
        4. manager.create(Game, { type, tournamentId }) → manager.save(game)
        5. Sort players by victoryPoints DESC
        6. For each player (i):
             bonusPoints = (roadsWin?2:0) + (knightsWin?2:0) + victoryCardPoints
             expansionPoints = victoryPoints - bonusPoints
             finalRank = i + 1
             manager.create(GamePlayer, { game, user, ...stats }) → collect
        7. manager.save(gamePlayers[])
        8. game.winnerId = gamePlayers[0].user.id  (rank 1)
        9. manager.save(game)
       10. return game
     })
```

---

## API Structure

### `POST /api/games`

**Input (`CreateGameDto`):**
```json
{
  "type": "CATAN",
  "tournamentId": "uuid",
  "players": [
    {
      "userId": "uuid",
      "victoryPoints": 10,
      "roadsWin": true,
      "knightsWin": false,
      "victoryCardPoints": 1
    }
  ]
}
```

**Response:** The saved `Game` entity (without nested players in the return from the transaction; players are returned as partially populated objects).

---

### `GET /api/games`

**Query params:** `page` (default 1), `limit` (default 10).

**Response:** Array of `Game`, each with `players → user` relation, ordered by `createdAt DESC`.

---

### `GET /api/games/:id`

**Response:** Single `Game` with `players → user` and `tournament` relations. Players ordered by `finalRank ASC`.

---

### `GET /api/games/tournament/:tournamentId`

**Query params:** `page` (default 1), `limit` (default 10).

**Response:** Array of `Game` for the given tournament, with `players → user` and `tournament` relations, ordered by `createdAt DESC`.

---

## Frontend Integration

### Games List Page (`/games`)

- `useGames()` → `GET /api/games?page=1&limit=50`
- Games are grouped by `tournamentId` to assign sequential game numbers per tournament.
- `GameCard` navigates to `/games/:id/players` on click.

### Game Detail Page (`/games/:id/players`)

- `useGame(id)` → `GET /api/games/:id`
- `useGamesByTournament(game.tournamentId)` → used to compute the game's sequential number within its tournament.
- `GamePlayersPage` renders sorted players with rank badges and scoring breakdown.

### Create Game Modal (within `TournamentDetailPage`)

- `useCreateGame()` mutation → `POST /api/games`
- On success: invalidates `["games"]` and `["games","tournament"]` query keys.
- Modal receives `tournamentId`, `tournamentType`, and `tournamentUsers` as props.
- Player selection is limited to tournament members.
- Per-player stats form is rendered inline after player selection.

---

## Security Considerations

- No authentication is applied to any game endpoint.
- All repository queries use parameterized conditions — no raw string interpolation.
- The transaction ensures no partial game state is persisted if any validation fails.

---

## External Dependencies

None beyond TypeORM and other internal modules.

---

## Important Implementation Details

- `game.players` relation is declared with `cascade: true`, but game player creation uses the transaction manager directly (`manager.create`/`manager.save`) rather than relying on cascade saves.
- The `GamesService` constructor receives four repositories plus `DataSource` — it is the heaviest dependency graph in the backend.
- `POST /api/games` returns the `Game` from the transaction. The `players` array on the returned game is the in-memory array populated during the transaction, not a freshly loaded entity. The `user` within each `GamePlayer` is set from the `users` array resolved during the transaction.
- `winnerId` is a plain UUID column without a foreign key constraint. It is not validated against the `users` table at the DB level.
- The `photoUrl` field exists on the entity and is nullable, but there is no endpoint or DTO field to set it.
