# Spec: Games

## Purpose

Record the result of a single Catan game played within a tournament. A game captures which players participated, their individual scores and bonus achievements, and derives the final rankings and winner automatically.

## Scope

- Creating a game record with all per-player scoring data.
- Listing games globally (all tournaments) and per-tournament.
- Retrieving a single game with its full player breakdown.

Out of scope: deleting games, updating game-level fields (winner, type), photo upload (`photoUrl` field exists but is unused).

## User Roles Involved

- Any user (no role-based access control is currently enforced).

## Business Rules

1. A game must be associated with an existing tournament via `tournamentId`.
2. A game must have between 3 and 6 players (minimum enforced by the backend at ≥3; maximum of 6 enforced by the frontend UI only).
3. All players in a game must be members of the game's tournament. Players not in the tournament's `users` list are rejected with `400 Bad Request`.
4. All `userId` values in the players list must correspond to existing `User` records.
5. `finalRank` is computed server-side by sorting players by `victoryPoints` descending. The player with the highest `victoryPoints` receives `finalRank = 1`.
6. `expansionPoints` is computed as: `victoryPoints − (roadsWin ? 2 : 0) − (knightsWin ? 2 : 0) − victoryCardPoints`.
7. `winnerId` on the `Game` record is set to the `userId` of the player with `finalRank = 1`.
8. Game type is inherited from the DTO (`type` field), which should match the tournament's type (no server-side cross-validation observed).
9. Game creation is atomic — all records (game + all game players + winnerId update) are saved within a single database transaction.

## User Flows

### Record a Game

1. From a `TournamentDetailPage`, the user taps "New Game".
2. The `CreateGameModal` opens, pre-loaded with the tournament's registered users.
3. The user selects 3–6 participants from the tournament roster.
4. For each selected participant, the user enters:
   - `victoryPoints` (integer ≥ 0)
   - `roadsWin` (boolean checkbox — Longest Road achievement)
   - `knightsWin` (boolean checkbox — Largest Army achievement)
   - `victoryCardPoints` (integer ≥ 0)
5. The user submits the form. `POST /api/games` is called.
6. On success, the games and tournament query caches are invalidated and the UI refreshes.

### Browse All Games

1. User navigates to the Games tab (`/games`).
2. `GET /api/games?page=1&limit=50` is called.
3. Games are displayed sorted by `createdAt` DESC.
4. Each card shows a sequential game number (per tournament), the winner's name and victory points, player count, and date.
5. Tapping a game card navigates to `/games/:id/players`.

### Browse Games by Tournament

1. On `TournamentDetailPage`, the "Games" tab shows games fetched via `GET /api/games/tournament/:tournamentId?page=1&limit=50`.
2. Games are sorted newest-first.

### View Game Detail

1. `GET /api/games/:id` returns the game with all players sorted by `finalRank` ASC.
2. `GamePlayersPage` displays each player's rank, name, total points, and bonus details.

## API Endpoints Involved

| Method | Path | Description |
|---|---|---|
| POST | `/api/games` | Create a game with player results |
| GET | `/api/games` | List all games (paginated) |
| GET | `/api/games/:id` | Get a single game with players |
| GET | `/api/games/tournament/:tournamentId` | List games for a tournament (paginated) |

## Database Entities Involved

- `games` — primary entity.
- `game_players` — created atomically with each game.
- `tournaments` — read to validate tournament existence and player membership.
- `users` — read to validate player existence.

## Validation Rules (Backend DTO)

- `type`: required, must be a valid `GameType` (`CATAN` or `CITIES`).
- `tournamentId`: required, must be a valid UUID.
- `players`: required array, validated with `ValidateNested` on each item.
  - `userId`: required UUID.
  - `victoryPoints`: required integer, minimum 0.
  - `roadsWin`: required boolean.
  - `knightsWin`: required boolean.
  - `victoryCardPoints`: required integer, minimum 0.

## Acceptance Criteria (Inferred)

- `POST /api/games` with valid data creates the game, all `GamePlayer` records, and returns the saved `Game`.
- `POST /api/games` with fewer than 3 players returns 400.
- `POST /api/games` with a non-existent `tournamentId` returns 404.
- `POST /api/games` with a player not in the tournament returns 400.
- `POST /api/games` with a non-existent `userId` returns 400.
- `GET /api/games/:id` returns the game with players sorted by `finalRank` ASC.
- `GET /api/games/:id` returns 404 for a non-existent game ID.
- The player with the highest `victoryPoints` has `finalRank = 1` and their `userId` matches `game.winnerId`.
- `expansionPoints` = `victoryPoints − bonus` where bonus accounts for road/knights wins and victory card points.

## Known Assumptions and Limitations

- The maximum of 6 players is enforced only by the frontend. The backend enforces only a minimum of 3.
- No tie-breaking rule exists if two players have equal `victoryPoints` — the sort is unstable for ties.
- `game.type` is provided directly in the DTO and is not validated against `tournament.type` on the server.
- The `photoUrl` field on the `Game` entity exists but is not included in `CreateGameDto` and cannot be set through the current API.
- Global games pagination (`GET /api/games`) has a default limit of 10 on the backend, but the frontend requests `limit=50` explicitly.
