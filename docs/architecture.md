# Architecture

## Technology Stack

### Backend
| Concern | Technology |
|---|---|
| Framework | NestJS v11 |
| Language | TypeScript |
| ORM | TypeORM v0.3 |
| Database | PostgreSQL (hosted on Supabase) |
| Auth provider | Supabase (`@supabase/supabase-js` v2) |
| Validation | `class-validator` + `class-transformer` |
| Runtime | Node.js 20 |

### Frontend
| Concern | Technology |
|---|---|
| Framework | React 19 |
| Language | TypeScript |
| Bundler | Vite 8 |
| Routing | React Router v7 |
| Data fetching | TanStack Query v5 |
| UI components | shadcn/ui (Radix UI primitives) |
| Styling | Tailwind CSS v3 |
| State management | Zustand v5 (installed; no usages found in reviewed code) |
| HTTP | Native `fetch` (Axios is installed but not used in reviewed code) |

---

## Project Structure

The repository is organized as a monorepo with two top-level packages:

```
CatanApp/
├── catan-app-backend/    # NestJS API
└── catan-app-frontend/   # React SPA
```

There is no shared packages directory or workspace tooling (e.g., Turborepo, nx). Each package manages its own `package.json` and `node_modules`.

---

## Backend Architecture

### Module Organization

NestJS modules follow a domain-per-module pattern:

```
src/
├── app.module.ts           # Root module — wires all feature modules
├── main.ts                 # Bootstrap (port 3000, global prefix /api, CORS)
├── supabase.client.ts      # Supabase SDK singleton (service role key)
├── auth/                   # JWT guard + token-to-user sync
├── users/                  # User CRUD
├── games/                  # Game creation and querying
├── game-players/           # Per-player stat updates
└── tournaments/            # Tournament creation, listing, ranking
```

Each domain module contains:
- `*.module.ts` — NestJS module declaration
- `*.controller.ts` — HTTP route handlers
- `*.service.ts` — Business logic
- `entities/*.entity.ts` — TypeORM entity
- `dto/*.ts` — Input validation shapes
- `enums/*.ts` — Domain enumerations (where applicable)

### Global Configuration

- `ConfigModule.forRoot({ isGlobal: true })` — makes `process.env` values available application-wide via `.env`.
- TypeORM is configured with `synchronize: true` — the schema is auto-migrated on every startup. A separate `data-source.ts` exists for the TypeORM CLI with `synchronize: false` and a migrations directory, but no migration files have been generated yet.
- Database connection pool is capped at `max: 1` connection (suitable for Supabase's connection pooler).
- SSL is enabled with `rejectUnauthorized: false` for Supabase compatibility.

---

## Frontend Architecture

### Application Shell

```
src/
├── main.tsx            # React root — wraps App in QueryClientProvider
├── App.tsx             # Router definition + TabNavigation layout
├── lib/
│   ├── api.ts          # Shared fetch wrapper (adds Content-Type, proxies to /api)
│   └── utils.ts        # cn() (class merge) + formatDate()
├── components/
│   ├── TabNavigation.tsx
│   └── ui/             # Shared UI primitives (button, modal, user-selector)
├── features/           # Domain feature folders
└── shared/types/       # Cross-feature TypeScript types
```

### Feature Module Pattern

Each feature under `src/features/` follows the same internal structure:

```
features/<domain>/
├── api/        # Pure async functions that call the backend
├── hooks/      # TanStack Query hooks (useQuery / useMutation wrappers)
├── components/ # Presentational UI components
├── pages/      # Route-level page components
└── types.ts    # TypeScript types for the domain
```

### Routing

React Router v7 is used. All routes are defined in `App.tsx`:

| Path | Component |
|---|---|
| `/` | `TournamentsPage` |
| `/tournaments/:id` | `TournamentDetailPage` |
| `/games` | `GamesPage` |
| `/games/:id/players` | `GamePlayersPage` |
| `/profile` | `DashboardPage` |

A persistent `TabNavigation` bar (fixed bottom) links to `/`, `/games`, and `/profile`.

### API Communication

Vite's dev server proxies all `/api/*` requests to `http://localhost:3000`, so the frontend uses relative paths (e.g., `/api/tournaments`). The `api()` utility in `lib/api.ts` wraps `fetch` with `Content-Type: application/json` and throws on non-OK responses.

The `getCurrentUser` API call uses `credentials: 'include'` but does **not** attach an `Authorization: Bearer <token>` header. The backend `SupabaseAuthGuard` requires a Bearer token, so this call always returns 401 and is handled gracefully (returns `null`).

---

## Database Architecture

### Entities and Relationships

```
users
  id            UUID PK
  supabaseId    VARCHAR UNIQUE NULLABLE
  name          VARCHAR(100)
  email         VARCHAR(100)
  role          ENUM('admin','user') DEFAULT 'user'
  createdAt     TIMESTAMP
  updatedAt     TIMESTAMP

tournaments
  id            UUID PK
  name          VARCHAR(100)
  type          ENUM('CATAN','CITIES')
  createdAt     TIMESTAMP

tournament_users  (join table)
  tournaments_id  UUID FK → tournaments.id
  users_id        UUID FK → users.id

games
  id            UUID PK
  type          ENUM('CATAN','CITIES')
  winnerId      UUID NULLABLE (denormalized reference to users.id)
  photoUrl      VARCHAR NULLABLE
  tournamentId  UUID FK → tournaments.id (CASCADE DELETE)
  createdAt     TIMESTAMP
  updatedAt     TIMESTAMP

game_players
  id                UUID PK
  gameId            UUID FK → games.id (CASCADE DELETE)
  userId            UUID FK → users.id (eager loaded)
  victoryPoints     INT
  finalRank         INT
  roadsWin          BOOLEAN DEFAULT FALSE
  knightsWin        BOOLEAN DEFAULT FALSE
  victoryCardPoints INT DEFAULT 0
  expansionPoints   INT
```

### Notes
- `Game.winnerId` is a plain UUID column (not a foreign key constraint), denormalized for fast winner lookup.
- `GamePlayer` loads its `user` relation eagerly (`eager: true`).
- `Game.players` cascade-saves on game creation.
- Schema is managed via `synchronize: true` in development; a CLI-based migration workflow is configured but not yet used.

---

## API Architecture

### Base URL

All endpoints are prefixed with `/api` (set via `app.setGlobalPrefix('api')` in `main.ts`).

### Route Summary

| Method | Path | Module | Auth Guard |
|---|---|---|---|
| GET | `/api/auth/me` | Auth | SupabaseAuthGuard |
| GET | `/api/users` | Users | None (guard commented out) |
| GET | `/api/users/me` | Users | None (guard commented out) |
| GET | `/api/users/:id` | Users | None |
| POST | `/api/users` | Users | None |
| PATCH | `/api/users/:id` | Users | None |
| DELETE | `/api/users/:id` | Users | None |
| POST | `/api/tournaments` | Tournaments | None |
| GET | `/api/tournaments` | Tournaments | None |
| GET | `/api/tournaments/:id/ranking` | Tournaments | None |
| POST | `/api/games` | Games | None |
| GET | `/api/games` | Games | None |
| GET | `/api/games/:id` | Games | None |
| GET | `/api/games/tournament/:tournamentId` | Games | None |
| PATCH | `/api/game-players/player/:id` | GamePlayers | None |

> **Note:** The `SupabaseAuthGuard` is applied only to `GET /api/auth/me`. The `UsersController` has the guard decorator commented out. All other routes are currently unprotected.

### Validation

`class-validator` decorators are used on all DTOs. Global validation pipe is **not** explicitly configured in `main.ts` — validation may not be automatically applied unless added.

> **Assumption:** Validation may be non-functional at runtime without a `ValidationPipe` registered globally. This should be verified.

---

## External Services and Integrations

### Supabase

Two distinct uses:

1. **Auth (JWT verification):** The `SupabaseAuthGuard` and `AuthService` use the Supabase SDK initialized with the **service role key** to call `supabase.auth.getUser(token)`. This verifies the JWT and returns user metadata.

2. **Database:** Supabase hosts the PostgreSQL instance. TypeORM connects directly to the Postgres endpoint (not through the Supabase JS client). The connection uses the pooler host (`aws-0-us-west-2.pooler.supabase.com`).

The `supabase.client.ts` singleton is imported directly by `AuthService` and `SupabaseAuthGuard` (not injected via NestJS DI).

---

## Data Flow

### Typical Request: Create a Game

```
Frontend (CreateGameModal)
  → useCreateGame() mutation
  → POST /api/games  { type, tournamentId, players[] }
  → GamesController.create()
  → GamesService.create()
      → DataSource.transaction()
          → Validate tournament exists
          → Validate all players belong to tournament
          → Validate all user IDs exist
          → Create Game record
          → Sort players by victoryPoints DESC → assign finalRank
          → Compute expansionPoints per player
          → Create GamePlayer records
          → Set game.winnerId = player with finalRank=1
      → Return Game
  → TanStack Query invalidates ["games"] and ["games","tournament"] caches
  → UI re-renders with updated data
```

---

## Security Model

- **Authentication:** Supabase JWTs verified server-side using the service role key. Only `GET /api/auth/me` is currently protected.
- **Authorization:** No role-based access control is enforced at the API layer. The `UserRole` enum (`admin` / `user`) exists in the data model but is not checked in any guard or service.
- **CORS:** Backend allows only `http://localhost:5173` with `credentials: true`.
- **SSL:** Database connection uses SSL (`rejectUnauthorized: false`).
- **Secrets:** `SUPABASE_SERVICE_ROLE_KEY` and DB credentials are stored in `.env`. The `.env` file is present in the repository — it should not be committed to version control in production.

---

## Deployment Assumptions

> **Assumption:** No production deployment configuration was found beyond Docker files. The following is inferred.

- A `Dockerfile` is present in `catan-app-backend/`. It builds the NestJS app and runs `start:dev` (watch mode) — this is **not production-ready** (`start:prod` should be used instead).
- A `docker-compose.yml` maps the container's port 5432 to host port 5434, which suggests the compose file may be a draft or the port mapping is intentionally different.
- The frontend has no Dockerfile. It is a Vite SPA that requires a static file server or CDN for deployment.
- No CI/CD configuration, environment-specific `.env` files, or deployment scripts were found.
