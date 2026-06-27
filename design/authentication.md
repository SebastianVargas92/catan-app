# Design: Authentication

## Architectural Overview

Authentication is handled by two NestJS components in the `auth` module:

1. **`SupabaseAuthGuard`** — an `CanActivate` guard that validates the Bearer token on every request it protects. It attaches the raw Supabase user object to `req.user`.
2. **`AuthService`** — contains the business logic for token verification and local user sync. Called by `AuthController.me()`.

The Supabase SDK client is initialized once at module load time in `supabase.client.ts` and imported directly (not injected via NestJS DI).

---

## Component / Module Structure

```
src/auth/
  auth.module.ts             # Imports UsersModule; provides AuthService, SupabaseAuthGuard
  auth.controller.ts         # GET /api/auth/me
  auth.service.ts            # verifyTokenAndSyncUser()
  supabase-auth.guard.ts     # CanActivate — validates JWT, sets req.user
  current-user.decorator.ts  # @CurrentUser() — reads req.user from ExecutionContext

src/supabase.client.ts       # Supabase SDK singleton (service role key)
```

---

## Service Interactions

```
Request: GET /api/auth/me  (Authorization: Bearer <token>)
  │
  ├─ SupabaseAuthGuard.canActivate()
  │     └─ supabase.auth.getUser(token)  →  Supabase Auth API
  │         ├─ error/no user → throw UnauthorizedException (401)
  │         └─ success → req.user = data.user; return true
  │
  └─ AuthController.me()
        └─ AuthService.verifyTokenAndSyncUser(token)
              ├─ supabase.auth.getUser(token)  (second call)
              ├─ UsersService.findOptionalBySupabaseId(supabaseId)
              │     ├─ found → return existing user
              │     └─ not found → UsersService.createUser(name, email, 'user', supabaseId)
              └─ return { user }
```

> **Note:** `supabase.auth.getUser(token)` is called twice per request — once in the guard and once in the service. This is an implementation detail of the current code.

---

## Data Model

No dedicated auth table. Auth state is stored in Supabase. The local persistence is the `supabaseId` column on the `users` table:

```
users.supabaseId  VARCHAR  UNIQUE  NULLABLE
```

---

## API Structure

| Method | Path | Guard | Handler |
|---|---|---|---|
| GET | `/api/auth/me` | `SupabaseAuthGuard` | `AuthController.me()` |

**Response shape:**
```json
{
  "user": {
    "id": "<uuid>",
    "supabaseId": "<supabase-uuid>",
    "name": "Player Name",
    "email": "player@example.com",
    "role": "user",
    "createdAt": "...",
    "updatedAt": "...",
    "tournaments": []
  }
}
```

---

## Security Considerations

- The Supabase **service role key** is used for token verification — this key has admin-level access to the Supabase project. It is loaded from `process.env.SUPABASE_SERVICE_ROLE_KEY` and must never be exposed to clients.
- The Supabase client singleton is created at module load time; if environment variables are missing, the application throws immediately on startup.
- The guard is applied only to `GET /api/auth/me`. No other route is currently protected.
- `req.user` contains the raw Supabase user object (including metadata), not the sanitized local `User` entity.

---

## External Dependencies

- `@supabase/supabase-js` v2 — `supabase.auth.getUser(token)` method.
- `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` environment variables.

---

## Important Implementation Details

- `AuthModule` imports `UsersModule` to access `UsersService` for the sync logic.
- `SupabaseAuthGuard` is exported from `AuthModule` so it can be used in other controllers (e.g., `UsersController`, where it is currently commented out).
- The `@CurrentUser()` decorator is a `createParamDecorator` that reads `request.user` — it only works correctly when `SupabaseAuthGuard` has run first and populated `req.user`.
- User metadata fields (`full_name`) come from Supabase's `user.user_metadata` object and may vary depending on the Supabase auth provider configured.
