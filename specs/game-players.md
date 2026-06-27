# Spec: Game Players

## Purpose

Represent and manage an individual player's participation record in a specific game, including their score details and computed ranking. Allow correction of a player's stats after a game has been recorded.

## Scope

- Reading game player data as part of game responses (no standalone list endpoint).
- Updating a game player's scoring data and triggering automatic rank recalculation across the entire game.

Out of scope: creating game player records directly (these are created as part of game creation), deleting game player records.

## User Roles Involved

- Any user (no role-based access control is currently enforced).

## Business Rules

1. A `GamePlayer` record links one `User` to one `Game` with a set of scoring fields.
2. The following fields are stored per player per game:
   - `victoryPoints` — total victory points scored.
   - `finalRank` — rank within the game (1 = winner), derived from `victoryPoints`.
   - `roadsWin` — whether this player held the Longest Road card at game end.
   - `knightsWin` — whether this player held the Largest Army card at game end.
   - `victoryCardPoints` — points contributed by victory point cards.
   - `expansionPoints` — points from settlements, cities, and harbors (computed as `victoryPoints − bonusPoints`).
3. When a player's stats are updated, the server recomputes `expansionPoints` using the same formula as game creation: `victoryPoints − (roadsWin ? 2 : 0) − (knightsWin ? 2 : 0) − victoryCardPoints`.
4. After updating one player, the server re-sorts all players in the same game by `victoryPoints` DESC and reassigns `finalRank` to every player (1-indexed).
5. The `game.winnerId` is updated to reflect the player with the new `finalRank = 1`.
6. The endpoint returns the full updated `Game` object (with all players).

## User Flows

### View Game Players

1. User taps a game card from any games list.
2. `GET /api/games/:id` is called; the result includes a `players` array sorted by `finalRank` ASC.
3. `GamePlayersPage` renders each player's rank, name, victory points, bonus flags, and expansion points.

### Update a Player's Stats

1. The backend `PATCH /api/game-players/player/:id` endpoint exists and is functional.
2. *(No edit UI was found on `GamePlayersPage`. A `GamePlayerdCard` component exists but links to `/gamePlayers/:id`, which is not a defined route. This flow may be partially implemented.)*

> **Assumption:** The update flow is backend-complete but frontend-incomplete. The `GamePlayerdCard` component is unused by any page in the current routing configuration.

## API Endpoints Involved

| Method | Path | Description |
|---|---|---|
| PATCH | `/api/game-players/player/:id` | Update a player's stats and recalculate game rankings |

Note: `GamePlayer` data is also returned as nested data in `GET /api/games/:id` and `GET /api/games/tournament/:tournamentId`.

## Database Entities Involved

- `game_players` — primary entity, read and updated.
- `games` — updated (`winnerId`) after recalculation.
- `users` — loaded via eager relation on `GamePlayer`.

## Validation Rules

`UpdateGamePlayerDto`:
- `victoryPoints`: required integer, minimum 0.
- `roadsWin`: required boolean.
- `knightsWin`: required boolean.
- `victoryCardPoints`: required integer, minimum 0.

`finalRank` and `expansionPoints` are not accepted from the client — they are recomputed server-side.

## Acceptance Criteria (Inferred)

- `PATCH /api/game-players/player/:id` with valid data returns the full updated `Game` with recalculated `finalRank` for all players and updated `winnerId`.
- `PATCH /api/game-players/player/:id` for a non-existent `id` returns 404.
- After a successful update, the player with the highest `victoryPoints` in the game has `finalRank = 1` and their `userId` is stored in `game.winnerId`.
- `expansionPoints` is always equal to `victoryPoints − (roadsWin ? 2 : 0) − (knightsWin ? 2 : 0) − victoryCardPoints`.

## Known Assumptions and Limitations

- The `GamePlayerdCard` component has a typo in its filename (`GamePlayerdCard.tsx`) and component name. It renders a `Link` to `/gamePlayers/:id`, which is not a defined route in `App.tsx`. This component is not used by any currently routed page.
- No tie-breaking rule exists when two players share the same `victoryPoints` after an update. The sort order is unstable for ties.
- Only `victoryPoints`, `roadsWin`, `knightsWin`, and `victoryCardPoints` can be updated. `userId`, `gameId`, and `finalRank` cannot be changed through this endpoint.
