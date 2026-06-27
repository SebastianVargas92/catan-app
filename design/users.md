# Design: Users

## Architectural Overview

The `users` module is a standard NestJS CRUD module backed by a TypeORM repository. It has no complex business logic beyond duplicate email checking and relation loading. It is also a dependency of `AuthModule` (for user auto-provisioning) and `TournamentsModule` / `GamesModule` (for user lookup during creation flows).

---

## Component / Module Structure

```
src/users/
  users.module.ts          # Registers User entity; exports UsersService
  users.controller.ts      # HTTP routes
  users.service.ts         # Business logic + repository access
  entities/
    user.entity.ts         # TypeORM entity
  enums/
    userRole.ts            # UserRole enum (admin | user)
```

---

## Service Interactions

`UsersModule` exports `UsersService`. It is imported by:
- `AuthModule` — calls `findOptionalBySupabaseId` and `createUser` during auth sync.
- `TournamentsModule` — calls `find({ where: { id: In(userIds) } })` during tournament creation.
- `GamesModule` — calls `find` to validate player existence during game creation.

---

## Data Model

```
@Entity('users')
class User {
  @PrimaryGeneratedColumn('uuid')
  id: string

  @Column({ type: 'varchar', unique: true, nullable: true })
  supabaseId?: string

  @Column({ type: 'varchar', length: 100 })
  name: string

  @Column({ type: 'varchar', length: 100 })
  email: string

  @Column({ type: 'enum', enum: UserRole, default: UserRole.USER })
  role: UserRole   // 'admin' | 'user'

  @CreateDateColumn()
  createdAt: Date

  @UpdateDateColumn()
  updatedAt: Date

  @ManyToMany(() => Tournament, (t) => t.users)
  tournaments: Tournament[]

  @OneToMany(() => GamePlayer, (gp) => gp.user)
  gamePlayers: GamePlayer[]
}
```

---

## API Structure

| Method | Path | Service Method | Notes |
|---|---|---|---|
| GET | `/api/users` | `getUsers()` | Loads `tournaments` relation |
| GET | `/api/users/me` | `findBySupabaseId()` | Guard commented out; `req.user` will be undefined |
| GET | `/api/users/:id` | `getUserById()` | Loads `tournaments` relation; 404 if not found |
| POST | `/api/users` | `createUser()` | Checks email uniqueness |
| PATCH | `/api/users/:id` | `updateUser()` | Partial update via `Object.assign` |
| DELETE | `/api/users/:id` | `deleteUser()` | 404 if not found |

**Note on route ordering:** `GET /api/users/me` is declared before `GET /api/users/:id` in the controller. NestJS registers routes in declaration order, so `/me` will match before `/:id` treats `"me"` as a UUID — however, `ParseUUIDPipe` on `/:id` would also reject `"me"` anyway.

---

## Security Considerations

- The `SupabaseAuthGuard` decorator exists on `UsersController` but is commented out. All endpoints are publicly accessible.
- `updateUser` accepts a `Partial<User>` body with no field restrictions — this allows updating sensitive fields like `role` and `supabaseId` through `PATCH /api/users/:id` without authentication.
- Duplicate email check is application-level only (no `UNIQUE` constraint observed on the `email` column), leaving a theoretical race condition.

---

## External Dependencies

None. Users module depends only on TypeORM and other internal modules.

---

## Important Implementation Details

- `getUsers()` and `getUserById()` always load the `tournaments` relation.
- `findOptionalBySupabaseId()` also loads the `tournaments` relation (used in the auth sync flow to return a full user object).
- `createUser()` throws a plain `Error` (not an HTTP exception) on duplicate email — this will produce a 500 response rather than a 409.
- The `getTournamentsForUser(userId)` method exists on the service but no corresponding controller route is implemented.
- The `getUserByEmail(email)` method exists on the service but the corresponding controller route is commented out.
