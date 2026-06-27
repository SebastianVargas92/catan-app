# Spec: Tournaments

## Purpose

Allow players to organize competitive Catan tournaments by grouping a set of registered users under a named tournament context. A tournament provides the scope for recording games and computing a cumulative ranking.

## Scope

- Creating a tournament with a name, game type, and a set of participant users.
- Listing all tournaments.
- Computing and returning a ranking for a specific tournament.

Out of scope: editing or deleting tournaments, adding/removing players after creation, tournament status or phases.

## User Roles Involved

- Any user (no role-based access control is currently enforced).

## Business Rules

1. A tournament must have a `name` (string, max 100 characters).
2. A tournament must have a `type` — one of `CATAN` or `CITIES`.
3. A tournament must be created with at least one user (`userIds` must be non-empty). The frontend enforces a minimum of 3 users in the creation form.
4. All `userIds` provided must correspond to existing `User` records. If any are not found, the creation fails with `400 Bad Request`.
5. The tournament's `type` constrains the type of games that can be recorded under it — a game inherits the tournament's type.
6. Rankings are computed on-demand from the `game_players` and `games` tables — they are not stored.
7. Ranking order: first by `totalPoints` DESC, then `wins` DESC, then `avgPoints` DESC.

## User Flows

### Create a Tournament

1. User opens the Tournaments page and taps "Create Tournament".
2. A modal opens. The user enters a tournament name, selects a game type, and selects participants from the list of registered users (minimum 3 required by the UI).
3. The form submits `POST /api/tournaments` with `{ name, type, userIds[] }`.
4. On success, the modal closes, and the tournaments list is refreshed.

### Browse Tournaments

1. User opens the Tournaments tab (`/`).
2. All tournaments are fetched from `GET /api/tournaments` and displayed as cards sorted newest-first.
3. Each card shows the tournament name, type, participant count, and creation date.
4. Tapping a card navigates to `/tournaments/:id`.

### View Tournament Detail

1. The `TournamentDetailPage` loads tournaments (from cache) and games for the specific tournament.
2. The page displays:
   - A stats bar showing total games played and player count.
   - A "Positions" tab with a leaderboard computed client-side from game data.
   - A "Games" tab listing all games in the tournament sorted newest-first.
3. The client-side leaderboard sorts by: wins DESC → totalPoints DESC → averageRank ASC.
4. A "New Game" button opens the `CreateGameModal` pre-populated with the tournament's type and users.

### View Server-Side Ranking

- `GET /api/tournaments/:id/ranking` returns an aggregated ranking from the database. This endpoint exists but is not called by the current frontend implementation — the frontend computes its own leaderboard client-side.

## API Endpoints Involved

| Method | Path | Description |
|---|---|---|
| POST | `/api/tournaments` | Create a tournament |
| GET | `/api/tournaments` | List all tournaments (with users, newest first) |
| GET | `/api/tournaments/:id/ranking` | Get server-computed ranking for a tournament |

## Database Entities Involved

- `tournaments` — primary entity.
- `users` — resolved from `userIds` during creation.
- `tournament_users` — join table populated during creation.
- `games` — read for ranking computation.
- `game_players` — aggregated for ranking computation.

## Validation Rules

- `name`: required string.
- `type`: must be a valid `GameType` enum value (`CATAN` or `CITIES`).
- `userIds`: must be a non-empty array of valid UUID strings; all must resolve to existing `User` records.
- Frontend additionally validates: `name` must be non-empty, at least 3 users must be selected.

## Acceptance Criteria (Inferred)

- `POST /api/tournaments` with valid data returns the created tournament with its `users` array populated.
- `POST /api/tournaments` with a `userId` that doesn't exist returns 400.
- `POST /api/tournaments` with an empty `userIds` array returns a validation error.
- `GET /api/tournaments` returns an array ordered by `createdAt` DESC, each with a `users` array.
- `GET /api/tournaments/:id/ranking` returns an array of `{ userId, name, gamesPlayed, wins, totalPoints, avgPoints }` ordered by total points.
- A tournament with no games returns an empty array from the ranking endpoint.

## Known Assumptions and Limitations

- There is no endpoint to fetch a single tournament by ID. The `TournamentDetailPage` resolves the tournament by filtering the full list returned by `GET /api/tournaments` client-side.
- Players cannot be added to a tournament after creation. The `users` membership is fixed at creation time.
- The server-side ranking endpoint (`GET /api/tournaments/:id/ranking`) and the frontend leaderboard use different sorting logic: the server sorts by totalPoints → wins → avgPoints, while the frontend sorts by wins → totalPoints → averageRank. Results may differ.
- No validation is performed to ensure the tournament exists when requesting its ranking — if the ID is invalid, an empty array is returned rather than a 404.
