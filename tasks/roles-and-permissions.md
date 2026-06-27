# Roles & Permissions Specification (Security Hardening)

This document specifies the access control model, security safeguards, and implementation details for the Catan App. 

The system relies on **Supabase Auth with Email Confirmation enabled**. Anyone can register an account, but standard users (`USER` role) can only access and view data for tournaments (and their corresponding games) in which they are an registered participant. Administrators (`ADMIN` role) bypass these filters and can view, create, and manage everything.

---

## 1. Authentication & Trust Boundary

Since **anyone can register an account** but must confirm their email to log in:

1. **Email Verification Requirement**: All API endpoints (except registration synchronization) require a valid, verified session JWT via Supabase Auth. Unconfirmed sessions are blocked at the gateway.
2. **Strict Default Role Assignment**: Any new user successfully verified and synchronized to our database MUST default strictly to the `USER` role.
3. **Admin Promotions Safeguard**:
   - The `ADMIN` role can never be configured through a registration payload. Any client passing `role: 'admin'` or similar properties during registration / profile updates must be rejected or stripped.
   - Promoting a user to `ADMIN` can only be performed by existing `ADMIN`s via a secure promotion endpoint, or manually set directly inside the database.
   - Unauthenticated/unauthorized changes to the `role` column in the database must be completely blocked (e.g. through the `PATCH /users/:id` endpoint).

---

## 2. Role-Based Access Matrix

| Resource / Endpoint | HTTP Method | Allowed Roles | Description / Security Enforcement |
| :--- | :--- | :--- | :--- |
| **All endpoints** (unless public) | ANY | `ADMIN`, `USER` | Protect with global or route-level `SupabaseAuthGuard`. Reject unauthenticated anonymous requests. |
| **Auth Sync** (`POST /users`) | `POST` | Authenticated | Synchronizes the authenticated Supabase user profile to our database. Force `role: 'user'` on creation regardless of payload. |
| **Tournaments (List)** (`GET /tournaments`) | `GET` | `ADMIN`, `USER` | `ADMIN` can see all tournaments. `USER` can only see/list tournaments in which they are a registered participant. |
| **Tournament Details** (`GET /tournaments/:id`) | `GET` | `ADMIN`, `USER` | `ADMIN` sees everything. `USER` can only retrieve details if they are registered as a participant in that specific tournament. |
| **Tournaments (Write)** | `POST`/`PATCH`/`DELETE` | `ADMIN` | Only `ADMIN` can create, update, or close/finish tournaments. |
| **Games (List)** (`GET /games`) | `GET` | `ADMIN`, `USER` | `ADMIN` sees all games. `USER` can only see games linked to tournaments they are a part of. |
| **Games (Write)** | `POST`/`PATCH`/`DELETE` | `ADMIN` | Only `ADMIN` can create or modify games. |
| **User Listing** (`GET /users`) | `GET` | `ADMIN`, `USER` | Anyone can list users (needed for tournament dropdowns and player selectors). |
| **Self Profile** (`GET /users/me`) | `GET` | `ADMIN`, `USER` | Resolves the currently authenticated user's profile and stats securely based on their JWT. |
| **User Profile Edit** (`PATCH /users/:id`) | `PATCH` | Owner or `ADMIN` | Regular users can only update their own non-sensitive fields (e.g., `name`). Standard users are strictly blocked from changing their own `role` or `email`. |
| **User Deletion** (`DELETE /users/:id`) | `DELETE` | `ADMIN` | Only administrators can delete user records in the system. |

---

## 3. Vulnerability Mitigation & Security Hardening

To secure the backend against attacks with verified open registration active, we must apply the following specific controls:

### A. Tournament & Game Membership Enforcement
- **Membership Query Scoping**:
  - Raw database selection queries in standard user-facing controllers must filter list outputs contextually:
    - If `currentUser.role === UserRole.USER`, apply an inner join/where constraint ensuring the `currentUser.id` is present in the tournament's participants table.
  - If a standard user requests details for a specific tournament (`GET /tournaments/:id`) or game (`GET /games/:id`), the handler must perform an authorization check verifying that user's membership before returning any details (otherwise throw 403 Forbidden).

### B. Role Escalation Prevention
- **Payload Sterilization**: Utilize NestJS `ValidationPipe` with `{ whitelist: true, forbidNonWhitelisted: true }` to reject properties not explicitly allowed in the incoming DTO. This prevents mass-assignment attacks on the `role` or `supabaseId` on `PATCH /users/:id`.
- **Dynamic Role Check Guard**: Introduce a custom `RolesGuard` and `@Roles(UserRole.ADMIN)` decorator to protect admin-only routes on the controllers.
- **Service-Level Overrides**: The `updateUser` function must verify that the requester is either the owner of the account (for standard profile changes) or an `ADMIN`. Trying to modify `role` must require an explicit `ADMIN` permission check.

### C. Route Access Protection
- **Enable Auth Guards globally or per-controller**: Ensure `SupabaseAuthGuard` is activated on all database/API controllers to prevent unauthorized users from harvesting names, emails, games history, or playing stats.
- **Enforcing ID Ownership**: Any route where users update profiles (`PATCH /users/:id`) or view private statistics must verify that `:id` matches the authenticated `req.user.id` resolved from the validated Supabase JWT token.

### D. Injection Prevention
- **Parameterized SQL (TypeORM)**: Ensure no dynamic SQL query building using string concatenation is utilized. Use NestJS/TypeORM `Repository` API or parameterized query builders exclusively to prevent any SQL Injection (SQLi) vulnerabilities.

---

## 4. Proposed Back-end Implementation Tasks

- [ ] **Create Roles Guard**: Implement `RolesGuard` checking `req.user.role` from the database against metadata keys.
- [ ] **Uncomment Guard**: Reactivate `@UseGuards(SupabaseAuthGuard)` on `UsersController`.
- [ ] **Restrict Tournaments Controller**:
  - In `getTournaments()`, read `currentUser`. If they are not an `ADMIN`, restrict the query to only return tournaments where `currentUser.id` is registered as a participant.
  - In `getTournamentById(id)`, verify that `currentUser` is either an `ADMIN` OR is registered as a participant under `id`. Throw `ForbiddenException` (403) on failure.
- [ ] **Restrict Games Controller**:
  - Filter game list or individual views for standard users to only allow games associated with their connected tournaments.
- [ ] **Fix User Synchronization**: Ensure `UsersService`'s `createUser` forces the default 'user' enum role on all new registrations.
- [ ] **Differentiate Update Actions**:
  - Create an `UpdateUserProfileDto` limiting updates strictly to user-facing fields (`name`, etc.).
  - Create a separate `UpdateUserAdminDto` for administrators where they can modify the role.
- [ ] **Add SQL Injection / Input Validation Tests**: Verify that `ValidationPipe` is globally enabled with strict property filtering.