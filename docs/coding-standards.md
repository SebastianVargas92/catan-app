# Coding Standards

Conventions observed in the existing codebase. New code should follow these patterns to maintain consistency.

---

## TypeScript Conventions

- **Strict mode** is enabled (`tsconfig.json`). Non-null assertions (`!`) are used where the developer is certain a value exists (e.g., `id!: string` on entity primary keys).
- Entity properties that are guaranteed by the database are typed with `!` (definite assignment assertion): `name!: string`.
- Optional properties use `?`: `supabaseId?: string`, `winnerId?: string`.
- Enums are defined as TypeScript `const` enums in separate files under an `enums/` folder and are also used as PostgreSQL enum column types.
- DTOs use `class-validator` decorators for runtime validation on the backend.
- Frontend types are plain TypeScript `type` aliases (not `interface` or `class`).
- `as const` is used for tuple-like constants on the frontend (e.g., `GAME_TYPES`).

---

## Naming Conventions

### Backend
- **Files:** `kebab-case` for all files (e.g., `game-players.service.ts`, `create-game.dto.ts`).
- **Classes:** `PascalCase` (e.g., `GamesService`, `CreateGameDto`, `GamePlayer`).
- **Methods/properties:** `camelCase`.
- **Entities:** Named as singular nouns (e.g., `User`, `Game`, `Tournament`).
- **DTOs:** Prefixed with action (e.g., `CreateGameDto`, `UpdateGamePlayerDto`).
- **Enums:** `PascalCase` for enum name, `UPPER_SNAKE_CASE` for values (e.g., `GameType.CATAN`). Exception: `UserRole` uses lowercase values (`'admin'`, `'user'`).
- **Controllers:** `@Controller('resource-name')` uses `kebab-case` route segments (e.g., `game-players`).
- **Decorators:** Custom parameter decorators use `PascalCase` with `Decorator` omitted from the name (e.g., `@CurrentUser()`).

### Frontend
- **Files:** `PascalCase` for React components and page files (e.g., `TournamentsPage.tsx`, `GameCard.tsx`). `camelCase` for non-component files (e.g., `useGames.ts`, `createGame.ts`, `utils.ts`).
- **Components:** `PascalCase` function declarations exported as named exports.
- **Hooks:** `use` prefix in `camelCase` (e.g., `useTournaments`, `useCreateGame`).
- **Types:** `PascalCase` type aliases (e.g., `Tournament`, `GamePlayer`, `User`).
- **API functions:** `camelCase` verbs describing the action (e.g., `getTournaments`, `createGame`).

---

## Folder Organization

### Backend

```
src/<domain>/
  <domain>.module.ts
  <domain>.controller.ts
  <domain>.service.ts
  entities/
    <entity>.entity.ts
  dto/
    <action>-<entity>-dto.ts
  enums/
    <name>.ts             (only when domain owns the enum)
```

### Frontend

```
src/features/<domain>/
  api/
    <action><Entity>.ts   (e.g., createGame.ts, getTournaments.ts)
  hooks/
    use<Entity>s.ts       (e.g., useGames.ts, useTournaments.ts)
  components/
    <ComponentName>.tsx
  pages/
    <PageName>Page.tsx
  types.ts                (domain-specific types)

src/shared/types/
  <topic>.ts              (types shared across multiple features)

src/components/ui/
  <component>.tsx         (reusable primitive UI components)
```

---

## Component Patterns (Frontend)

- **Function components** only — no class components.
- Named exports for all components (no default exports in feature files; `App` in `App.tsx` uses a default export).
- Page components are suffixed with `Page` (e.g., `TournamentsPage`, `DashboardPage`).
- Modal components are suffixed with `Modal` (e.g., `CreateTournamentModal`, `CreateGameModal`).
- Card components are suffixed with `Card` (e.g., `TournamentCard`, `GameCard`).
- Loading states render a centered spinner with a descriptive text label.
- Empty states render a centered icon with a heading and description.
- `useMemo` is used to derive computed values from props or query data within page components to avoid inline JSX computation.

---

## Service Patterns (Backend)

- Services are `@Injectable()` classes.
- Repository injection uses `@InjectRepository(Entity)`.
- `NotFoundException` is thrown when a resource looked up by ID does not exist.
- `BadRequestException` is thrown for business-rule violations (e.g., minimum player count, user not in tournament).
- `DataSource.transaction()` is used for multi-step writes that must be atomic (e.g., game creation).
- Relations are loaded explicitly via `relations` option or `createQueryBuilder` — lazy loading is not used.
- Raw SQL is used only when TypeORM's query builder is insufficient (e.g., the tournament ranking aggregation).

---

## API Patterns (Backend)

- Global prefix: `/api`.
- Route parameters that are UUIDs use `ParseUUIDPipe` (e.g., `@Param('id', ParseUUIDPipe)`).
- Pagination via query params `page` and `limit` with defaults (`page = 1`, `limit = 10`). Computed as `skip = (page - 1) * limit`.
- Controllers are thin — business logic lives entirely in services.
- No response transformation DTOs are used — entities are returned directly (TypeORM entities serialized as-is).

---

## Database Patterns

- All primary keys are `uuid` generated with `@PrimaryGeneratedColumn('uuid')`.
- Timestamps use `@CreateDateColumn()` and `@UpdateDateColumn()` (no manual date management).
- Cascade deletes are configured on child-to-parent relations: `GamePlayer` cascades on `Game` deletion; `Game` cascades on `Tournament` deletion.
- The `GamePlayer.user` relation is `eager: true` to always load user data with game players.
- Join table for the `Tournament` ↔ `User` many-to-many relation is named `tournament_users`.
- `synchronize: true` is used in the runtime TypeORM config (development). The CLI `data-source.ts` uses `synchronize: false` with a migrations directory.

---

## Testing Patterns

- Unit test files use the `.spec.ts` suffix and are co-located with the file they test (e.g., `games.service.spec.ts` next to `games.service.ts`).
- E2E tests live in the `test/` directory at the root of the backend package.
- NestJS Testing module (`@nestjs/testing`) is the standard test setup.
- Test files were observed to exist (auto-generated by NestJS CLI) but their content was not reviewed.

> **Assumption:** Test implementations may be largely placeholder/empty (NestJS CLI scaffolding), not fully implemented.

---

## Error Handling Patterns

### Backend
- NestJS built-in HTTP exceptions are used: `NotFoundException`, `UnauthorizedException`, `BadRequestException`.
- No custom exception filters were observed.
- Errors propagate up from services to controllers, where NestJS maps them to HTTP responses.

### Frontend
- TanStack Query handles loading, error, and success states per query/mutation.
- API errors in mutations are caught with `try/catch` inside `handleSubmit` handlers and logged to `console.error`.
- 401/403 responses from `GET /api/auth/me` return `null` gracefully (not thrown as errors).
- Query errors are generally not surfaced to the user in the current UI — error states simply show fallback content (e.g., "not found" views).

---

## Existing Architectural Decisions to Preserve

1. **Domain-per-module on the backend.** Each domain (users, games, tournaments, game-players, auth) is a self-contained NestJS module. Cross-domain access goes through injected services, not direct repository access.

2. **Feature-per-folder on the frontend.** Each domain feature is a self-contained folder with its own `api/`, `hooks/`, `components/`, and `pages/`. Shared concerns go in `src/shared/` or `src/components/`.

3. **TanStack Query as the data layer.** All server state is managed through `useQuery` / `useMutation`. Cache invalidation is performed in `onSuccess` callbacks of mutations using `queryClient.invalidateQueries`.

4. **Vite proxy for local development.** The frontend uses `/api` relative paths; Vite proxies them to `http://localhost:3000`. No hardcoded backend URLs exist in the frontend source.

5. **Supabase service role key on the backend only.** The Supabase client on the backend uses the service role key for server-to-server verification. The frontend does not interact with Supabase directly — it goes through the NestJS API.

6. **Computed fields on game creation.** `finalRank`, `expansionPoints`, and `winnerId` are computed server-side and stored; they are not accepted from the client. The same recalculation logic runs on `PATCH /api/game-players/player/:id`.

7. **`@CurrentUser()` parameter decorator.** Custom decorator that reads `req.user` (populated by `SupabaseAuthGuard`). Should only be used on routes protected by `SupabaseAuthGuard`.
