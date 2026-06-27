# Vision

## Product Overview

CatanApp is a tournament and match management platform for the board game Catan. It enables a group of players to organize competitive tournaments, record individual game results with detailed scoring, and track player performance across games within a tournament.

The application is a mobile-friendly web app (bottom tab navigation, max-width constrained layout) designed to be used on a phone during or after a Catan session.

## Target Users

- Groups of Catan players who organize recurring tournaments or competitive sessions.
- A small, known set of registered users — there is no public signup flow; user accounts are managed via Supabase Auth and are pre-registered.

## Business Goals (Inferred from Implementation)

- Provide a structured way to record Catan game results, including all per-player scoring details.
- Track tournament standings and rankings automatically derived from recorded game results.
- Allow players to view their personal performance statistics across all games.

## Main Features Currently Supported

### Tournaments
- Create a tournament by specifying a name, game type (CATAN or CITIES), and selecting participants from the registered user list.
- List all tournaments ordered by creation date (newest first).
- View a tournament's detail page, including a live leaderboard and a list of all games played.
- View a tournament ranking computed server-side (total points, wins, average points per game).

### Games
- Record a game result within a tournament context, supplying per-player victory points, bonus flags (Longest Road, Largest Army), and victory card points.
- The winner and player rankings are derived automatically from victory points at creation time.
- Browse all games across all tournaments (global games list).
- View the per-player breakdown of a specific game.

### Game Player Stats
- Update an individual player's stats for a previously recorded game. Ranks and the winner are recalculated automatically across all players in that game after an update.

### User Management
- List all registered users.
- Create, read, update, and delete user records.

### Authentication
- Token-based identity resolution: the frontend calls `/api/auth/me`, which verifies a Supabase JWT and auto-provisions a local `User` record if one does not exist.

### Dashboard (Profile)
- A personal statistics page that computes win rate, average score, favorite finishing position, Longest Road count, and Largest Army count from all games stored client-side.

## Core Workflows

### Create and Run a Tournament
1. Open the Tournaments tab.
2. Tap "Create Tournament" — provide a name, select game type, and select at least 3 registered players.
3. The tournament appears in the list; tap it to open the detail page.
4. On the detail page, tap "New Game" — select 3–6 participants (must be tournament members), enter each player's scores, and submit.
5. The game is saved; rankings update automatically. The leaderboard on the detail page reflects the new game immediately.

### Record a Game Result
1. From a tournament detail page, open the "New Game" modal.
2. Select participating players from the tournament roster.
3. For each player enter: victory points, whether they held Longest Road, whether they held Largest Army, and victory card points.
4. Submit — the server calculates `expansionPoints`, sorts players by `victoryPoints` to assign `finalRank`, and sets `winnerId`.

### Edit a Game Player's Score
1. Navigate to a game's player detail page (`/games/:id/players`).
2. *(Assumption: an edit interaction exists or is reachable from this page — the backend `PATCH /api/game-players/player/:id` endpoint is implemented, but no edit UI component was found in the pages reviewed. This workflow may be partially implemented.)*

### View Personal Stats
1. Navigate to the Profile tab.
2. Stats are computed client-side from all games returned by `GET /api/games`. Because the current user identity fetch (`/api/auth/me`) does not send an Authorization header from the frontend, personal stats are currently not displayed (the `currentUser` is always `null`).

> **Assumption:** The authentication flow connecting Supabase session tokens to the `/api/auth/me` request is incomplete on the frontend. The backend logic is fully implemented.

## System Boundaries

- **In scope:** Tournament creation, game recording, ranking computation, user management, personal stats display.
- **Out of scope (not implemented):** User self-registration, password management, push notifications, image upload (the `photoUrl` field exists on the `Game` entity but is not used in any flow), game deletion, tournament deletion.
- **External dependency:** Supabase — used for authentication (JWT issuance and verification) and as the PostgreSQL database host.
