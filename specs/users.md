# Spec: Users

## Purpose

Manage the registered players of the application. Users are the participants of tournaments and games.

## Scope

- CRUD operations on `User` records.
- Lookup by Supabase ID (used internally by the auth flow).
- Listing users with their associated tournaments.

Out of scope: authentication, role enforcement at the API level, user self-registration.

## User Roles Involved

- All roles (`admin`, `user`) — no role-based restrictions are currently enforced on any user endpoint.

## Business Rules

1. Each user has a unique email address. Attempting to create a user with a duplicate email throws an error.
2. Each user may have a `supabaseId` linking them to a Supabase auth account. This field is unique and nullable.
3. The default role for a new user is `user`.
4. Users can be associated with multiple tournaments (many-to-many).
5. Users can participate in multiple games through `GamePlayer` records (one-to-many).
6. Deleting a user does not cascade-delete related `GamePlayer` records (no cascade configured on the `User → GamePlayer` relation).

> **Assumption:** The behavior of deleting a user who has existing `GamePlayer` records is undefined in the current implementation. It may fail at the database level due to foreign key constraints, or orphan records.

## User Flows

### List All Users

1. Client sends `GET /api/users`.
2. Returns all users, each including their associated `tournaments` relation.

### Get User by ID

1. Client sends `GET /api/users/:id` (UUID).
2. Returns the user with their `tournaments` relation.
3. Returns 404 if not found.

### Create User

1. Client sends `POST /api/users` with `{ name, email, role? }`.
2. Validates email uniqueness.
3. Creates and returns the new user.

### Update User

1. Client sends `PATCH /api/users/:id` with a partial `User` body.
2. Applies updates to the found user and saves.
3. Returns the updated user.

### Delete User

1. Client sends `DELETE /api/users/:id` (UUID).
2. Deletes the user.
3. Returns 404 if not found.

### Get Current User (by Supabase ID)

1. Client sends `GET /api/users/me` (requires `@CurrentUser()` decorator to resolve the Supabase user from `req.user`).
2. Looks up the local `User` by `supabaseId`.
3. Returns 404 if no matching user found.

> **Note:** The `SupabaseAuthGuard` is commented out on `UsersController`. `GET /api/users/me` is unprotected — `req.user` will be `undefined`, causing this endpoint to fail silently or error. This is a known incomplete state.

## API Endpoints Involved

| Method | Path | Description |
|---|---|---|
| GET | `/api/users` | List all users (with tournaments) |
| GET | `/api/users/me` | Get current authenticated user |
| GET | `/api/users/:id` | Get user by UUID |
| POST | `/api/users` | Create a user |
| PATCH | `/api/users/:id` | Partially update a user |
| DELETE | `/api/users/:id` | Delete a user |

## Database Entities Involved

- `users` — primary entity.
- `tournament_users` — join table loaded when `tournaments` relation is included.

## Validation Rules

- `POST /api/users`: `name` and `email` are required body fields. `role` is optional and defaults to `user`.
- `GET /api/users/:id` and `DELETE /api/users/:id`: `:id` is validated as UUID via `ParseUUIDPipe`.
- Email uniqueness is enforced in `UsersService.createUser()` (application-level check, not a database unique constraint on `email` in the observed entity).

> **Assumption:** There is no `@Column({ unique: true })` on `email` in the entity definition. Uniqueness is checked only in the service layer via a `findOne` before insert. A race condition is theoretically possible.

## Acceptance Criteria (Inferred)

- `GET /api/users` returns an array of users; each user object includes a `tournaments` array.
- `GET /api/users/:id` returns 404 for a non-existent UUID.
- `POST /api/users` with a duplicate email throws an error (currently a generic `Error`, not an HTTP exception).
- `DELETE /api/users/:id` returns 404 for a non-existent UUID.
- `PATCH /api/users/:id` accepts partial updates and returns the full updated user.

## Known Assumptions and Limitations

- The guard on `UsersController` is commented out (`//@UseGuards(SupabaseAuthGuard)`), making all user endpoints publicly accessible.
- `POST /api/users` throws a plain `Error` (not `ConflictException`) on duplicate email, which will result in a 500 rather than a 409 response.
- The `getUserByEmail` method exists on the service but the corresponding controller route is commented out.
- Frontend user creation is not exposed in the UI — users are only created via `AuthService.verifyTokenAndSyncUser()` during the auth sync flow.
