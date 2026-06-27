# Design: Game Players

## Architectural Overview

The `game-players` module provides a single update endpoint for correcting an individual player's stats within an already-recorded game. After any update, it recalculates rankings and the winner for the entire game.

`GamePlayersModule` depends on `GamesModule` (to call `getGameById()` for the return value) and manages its own `GamePlayer` and `Game` repositories.

---

## Component / Module Structure

```
src/game-players/
  game-players.module.ts      # Registers GamePlayer, Game entities; imports GamesModule
  game-players.controller.ts  # PATCH /api/game-players/player/:id
  game-players.service.ts     # updateGamePlayer() logic
  entities/
    game-player.entity.ts     # TypeORM entity
  dto/
    update-game-player-dto.ts # Validated input
```

---

## Service Interactions

```
GamePlayersService depends on:
  - Repository<GamePlayer>
  - Repository<Game>
  - GamesService              (imported from GamesModule — for getGameById())
```

---

## Data Model

```
@Entity('game_players')
class GamePlayer {
  @PrimaryGeneratedColumn('uuid')
  id: string

  @ManyToOne(() => Game, (g) => g.players, { onDelete: 'CASCADE' })
  game: Game

  @ManyToOne(() => User, { eager: true })
  user: User

  @Column({ type: 'int' })
  victoryPoints: number

  @Column({ type: 'int' })
  finalRank: number

  @Column({ default: false })
  roadsWin: boolean

  @Column({ default: false })
  knightsWin: boolean

  @Column({ type: 'int', default: 0 })
  victoryCardPoints: number

  @Column({ type: 'int' })
  expansionPoints: number
}
```

`user` is loaded eagerly — every `GamePlayer` query automatically includes the `User` record.

Cascade delete: deleting a `Game` cascades to all its `GamePlayer` records.

---

## Update Flow

```
GamePlayersService.updateGamePlayer(gamePlayerId, UpdateGamePlayerDto)
  │
  ├─ 1. Find GamePlayer by id (with relations: game, user)
  │      → 404 if not found
  │
  ├─ 2. Recompute expansionPoints:
  │      bonusPoints = (roadsWin?2:0) + (knightsWin?2:0) + victoryCardPoints
  │      expansionPoints = victoryPoints - bonusPoints
  │
  ├─ 3. Update fields on the found GamePlayer record
  │      → save()
  │
  ├─ 4. Load ALL players for the same game (with user relation)
  │
  ├─ 5. Sort players by victoryPoints DESC
  │      → reassign finalRank (i + 1) for each player
  │      → save(players[])
  │
  ├─ 6. Update game.winnerId = players[0].user.id
  │      → save(game)
  │
  └─ 7. Return GamesService.getGameById(game.id)
         (full Game with all players and tournament)
```

---

## API Structure

### `PATCH /api/game-players/player/:id`

**Input (`UpdateGamePlayerDto`):**
```json
{
  "victoryPoints": 10,
  "roadsWin": false,
  "knightsWin": true,
  "victoryCardPoints": 2
}
```

**Response:** Full `Game` object with all `players` (sorted by `finalRank` ASC, via `getGameById`) and `tournament` relation.

---

## Frontend Integration

### `GamePlayersPage` (`/games/:id/players`)

- Displays a read-only list of players sorted by `finalRank`.
- No edit interaction is implemented on this page.

### `GamePlayerdCard` Component

- Located at `src/features/gamePlayer/components/GamePlayerdCard.tsx`.
- Renders a `Link` to `/gamePlayers/:id` — this route **does not exist** in `App.tsx`.
- This component is not used by any currently routed page.

> **Note:** The PATCH endpoint is backend-complete. The frontend UI to trigger it is not implemented.

---

## Security Considerations

- No authentication is applied to the update endpoint.
- The `gamePlayerId` parameter is not validated as a UUID (`ParseUUIDPipe` is not used on the `:id` param in the controller). TypeORM's `findOne` with a non-UUID string will fail gracefully (returning `null` → 404).

---

## External Dependencies

None beyond TypeORM and `GamesModule`.

---

## Important Implementation Details

- The module does **not** use a database transaction for the update flow. Steps 3–6 involve multiple separate `save()` calls. If any intermediate save fails, the game data could be left in an inconsistent state.
- `GamePlayer.user` is marked `eager: true`. This means loading any `GamePlayer` always joins the `users` table — there is no way to load `GamePlayer` without `User` via standard repository methods.
- The controller route is `PATCH /api/game-players/player/:id` (with the `player/` prefix). This is an unusual nesting — most REST conventions would use `PATCH /api/game-players/:id`.
- The service step 4 (`find all players for the game`) loads players via `{ game: { id: gamePlayer.game.id } }` — requiring the `game` relation to be loaded in step 1.
