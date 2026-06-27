# Spec: Authentication

## Purpose

Allow the backend to verify the identity of a caller using a Supabase-issued JWT, and to ensure a corresponding local `User` record exists in the application database.

## Scope

- JWT verification using the Supabase service role key.
- Auto-provisioning of a local `User` record on first login.
- Exposing the authenticated user identity to downstream route handlers via the `@CurrentUser()` decorator.

Out of scope: user registration, password reset, session management, logout, refresh tokens. These are delegated entirely to Supabase.

## User Roles Involved

- Any authenticated user (both `admin` and `user` roles).

## Business Rules

1. A valid Supabase JWT must be present in the `Authorization: Bearer <token>` header for protected endpoints.
2. If the token is missing or invalid, the request is rejected with `401 Unauthorized`.
3. On a successful token verification, if no local `User` record exists with the matching `supabaseId`, one is created automatically using the email and `full_name` from Supabase user metadata. The default role is `user`.
4. If `full_name` is absent from Supabase metadata, the name defaults to `'No name'`.
5. The raw Supabase user object (not the local `User` record) is attached to `req.user` by the guard and is available via `@CurrentUser()`.

## User Flows

### Identify Current User

1. Client sends `GET /api/auth/me` with `Authorization: Bearer <supabase_jwt>`.
2. `SupabaseAuthGuard` calls `supabase.auth.getUser(token)`.
3. If valid, `req.user` is set to the Supabase user object.
4. `AuthService.verifyTokenAndSyncUser(token)` is called:
   a. Looks up local `User` by `supabaseId`.
   b. If not found, creates a new `User` with name, email, role=`user`, and `supabaseId`.
5. Returns `{ user: User }`.

## API Endpoints Involved

| Method | Path | Guard | Description |
|---|---|---|---|
| GET | `/api/auth/me` | `SupabaseAuthGuard` | Verify token and return (or create) local user |

## Database Entities Involved

- `users` — read and conditionally written during auto-provisioning.

## Validation Rules

- `Authorization` header must be present and follow the format `Bearer <token>`.
- Token must be verifiable by Supabase (`supabase.auth.getUser` must not return an error).
- The Supabase user object returned must contain a non-null `user` field.

## Acceptance Criteria (Inferred)

- `GET /api/auth/me` with a valid JWT returns `{ user: { id, name, email, role, ... } }` with status 200.
- `GET /api/auth/me` with a missing `Authorization` header returns 401.
- `GET /api/auth/me` with an invalid or expired token returns 401.
- A first-time caller gets a new `User` row created; subsequent calls return the existing row.
- The auto-provisioned user has `role = 'user'`.

## Known Assumptions and Limitations

- **Frontend does not send a Bearer token.** The `getCurrentUser` frontend API function calls `/api/auth/me` with `credentials: 'include'` but no `Authorization` header. As a result, this endpoint always returns 401 in the current frontend implementation, and `useCurrentUser` always returns `null`.
- The `SupabaseAuthGuard` is applied **only** to `GET /api/auth/me`. All other routes are currently unprotected, regardless of the `@CurrentUser()` decorator usage.
- The Supabase client is instantiated as a module-level singleton (not via NestJS DI), which means it cannot be easily mocked in unit tests.
