# Integration Test Specification

All integration tests run against a real test database (or an in-memory SQLite equivalent) using NestJS `@nestjs/testing` + `supertest`. Each suite boots the full application module so guards, pipes, and middleware all execute exactly as they do in production.

A shared test helper (`test/helpers/auth.ts`) provides `adminToken()` and `userToken(userId)` that return valid Supabase JWTs (or mock tokens accepted by a test-mode guard stub) for the two roles.

---

## 1. Auth / User Sync  (`/api/auth/me`)

| # | Scenario | Method | Auth | Expected |
|---|---|---|---|---|
| 1.1 | No Authorization header | GET | — | 401 |
| 1.2 | Invalid / expired JWT | GET | bad token | 401 |
| 1.3 | Valid JWT, user does not exist in DB yet | GET | new user token | 200 · creates DB user with `role = 'user'` |
| 1.4 | Valid JWT, user already exists by supabaseId | GET | existing user | 200 · returns existing user, no duplicate |
| 1.5 | Valid JWT, email matches an unseeded DB user (supabaseId = null) | GET | token | 200 · links supabaseId to existing record |
| 1.6 | Payload contains `role: 'admin'` | GET | user token | 200 · role stored is `'user'`, not `'admin'` |

---

## 2. Users (`/api/users`)

| # | Scenario | Method | Auth | Expected |
|---|---|---|---|---|
| 2.1 | No token | GET `/users` | — | 401 |
| 2.2 | User token | GET `/users` | user | 200 · returns user list |
| 2.3 | Admin token | GET `/users` | admin | 200 · returns user list |
| 2.4 | Get own profile | GET `/users/me` | user | 200 · returns own record |
| 2.5 | Get another user by id | GET `/users/:id` | user | 200 |
| 2.6 | Update own name | PATCH `/users/:id` (own id) | user | 200 · name updated |
| 2.7 | Update another user's profile | PATCH `/users/:otherId` | user | 403 |
| 2.8 | Attempt to set `role: 'admin'` via PATCH | PATCH `/users/:id` | user (own) | 400 (forbidden non-whitelisted field) |
| 2.9 | Admin updates any user | PATCH `/users/:id` | admin | 200 |
| 2.10 | User tries to delete a user | DELETE `/users/:id` | user | 403 |
| 2.11 | Admin deletes a user | DELETE `/users/:id` | admin | 200 |
| 2.12 | Delete non-existent user | DELETE `/users/:id` | admin | 404 |

---

## 3. Tournaments (`/api/tournaments`)

### 3.1 Create
| # | Scenario | Method | Auth | Expected |
|---|---|---|---|---|
| 3.1.1 | No token | POST | — | 401 |
| 3.1.2 | User token | POST | user | 403 |
| 3.1.3 | Admin creates tournament with valid userIds | POST | admin | 201 · tournament returned with users |
| 3.1.4 | Admin creates with one unknown userId | POST | admin | 400 |
| 3.1.5 | Admin creates with empty userIds | POST | admin | 400 |

### 3.2 List
| # | Scenario | Method | Auth | Expected |
|---|---|---|---|---|
| 3.2.1 | No token | GET | — | 401 |
| 3.2.2 | Admin sees all tournaments | GET | admin | 200 · full list |
| 3.2.3 | User only sees tournaments they are registered in | GET | user | 200 · filtered list |
| 3.2.4 | User not in any tournament | GET | user | 200 · empty array |

### 3.3 Ranking
| # | Scenario | Method | Auth | Expected |
|---|---|---|---|---|
| 3.3.1 | Admin gets ranking for any tournament | GET `/:id/ranking` | admin | 200 |
| 3.3.2 | User gets ranking for their own tournament | GET `/:id/ranking` | participant user | 200 |
| 3.3.3 | User gets ranking for a tournament they are NOT in | GET `/:id/ranking` | non-participant user | 403 |
| 3.3.4 | Non-existent tournament | GET `/:id/ranking` | admin | 404 |

### 3.4 Finish
| # | Scenario | Method | Auth | Expected |
|---|---|---|---|---|
| 3.4.1 | User tries to finish a tournament | PATCH `/:id/finish` | user | 403 |
| 3.4.2 | Admin finishes an active tournament | PATCH `/:id/finish` | admin | 200 · status = `CLOSED` |
| 3.4.3 | Finish a non-existent tournament | PATCH `/:id/finish` | admin | 404 |

---

## 4. Games (`/api/games`)

### 4.1 Create
| # | Scenario | Method | Auth | Expected |
|---|---|---|---|---|
| 4.1.1 | No token | POST | — | 401 |
| 4.1.2 | User token | POST | user | 403 |
| 4.1.3 | Admin creates valid game (≥3 players, all in tournament) | POST | admin | 201 · ranks + points computed correctly |
| 4.1.4 | Admin creates game with < 3 players | POST | admin | 400 |
| 4.1.5 | Admin creates game with a player not in the tournament | POST | admin | 400 |
| 4.1.6 | Correct winner is set (player with highest totalPoints) | POST | admin | 201 · `winnerId` = top scorer |
| 4.1.7 | Tie-breaking: roadsWin / knightsWin add 2 pts each | POST | admin | 201 · points = base + bonuses |

### 4.2 List
| # | Scenario | Method | Auth | Expected |
|---|---|---|---|---|
| 4.2.1 | No token | GET | — | 401 |
| 4.2.2 | Admin sees all games | GET | admin | 200 · full list |
| 4.2.3 | User sees only games in their tournaments | GET | user | 200 · filtered |
| 4.2.4 | User not in any tournament | GET | user | 200 · empty array |

### 4.3 Get by ID
| # | Scenario | Method | Auth | Expected |
|---|---|---|---|---|
| 4.3.1 | Admin fetches any game | GET `/:id` | admin | 200 |
| 4.3.2 | User fetches a game in their tournament | GET `/:id` | participant | 200 |
| 4.3.3 | User fetches a game in a tournament they are NOT in | GET `/:id` | non-participant | 403 |
| 4.3.4 | Non-existent game | GET `/:id` | admin | 404 |

### 4.4 Get by Tournament
| # | Scenario | Method | Auth | Expected |
|---|---|---|---|---|
| 4.4.1 | Admin gets games for any tournament | GET `/tournament/:id` | admin | 200 |
| 4.4.2 | User gets games for their own tournament | GET `/tournament/:id` | participant | 200 |
| 4.4.3 | User gets games for a tournament they are NOT in | GET `/tournament/:id` | non-participant | 403 |

### 4.5 Update
| # | Scenario | Method | Auth | Expected |
|---|---|---|---|---|
| 4.5.1 | User tries to update a game | PATCH `/:id` | user | 403 |
| 4.5.2 | Admin updates a game with valid data | PATCH `/:id` | admin | 200 · recalculated ranks + winner |
| 4.5.3 | Update non-existent game | PATCH `/:id` | admin | 404 |

---

## 5. Game Players (`/api/game-players`)

| # | Scenario | Method | Auth | Expected |
|---|---|---|---|---|
| 5.1 | User tries to update a player entry | PATCH `/player/:id` | user | 403 |
| 5.2 | Admin updates a player entry | PATCH `/player/:id` | admin | 200 |

---

## 7. Client-Side Filter Testing

All filters below are applied in-memory on the frontend after data is fetched. Tests should be written as unit/component tests (e.g. Vitest + React Testing Library) that assert rendered output given a mocked API response.

---

### 7.1 Tournament Detail — Games tab filters

**Filters available:** Game Type, Winner

Seed: a tournament with 4 games —
- Game A: type `CATAN`, winner = Alice
- Game B: type `SEAFARERS`, winner = Bob
- Game C: type `CITIES_AND_KNIGHTS`, winner = Alice
- Game D: type `CATAN`, winner = Bob

| # | Scenario | Active filters | Expected rendered games |
|---|---|---|---|
| 7.1.1 | No filters | none | A, B, C, D (all 4) |
| 7.1.2 | Filter by type = `CATAN` | type=CATAN | A, D |
| 7.1.3 | Filter by type = `SEAFARERS` | type=SEAFARERS | B |
| 7.1.4 | Filter by type with no matches | type=NEW_ENERGIES | empty state shown |
| 7.1.5 | Filter by winner = Alice | winner=Alice | A, C |
| 7.1.6 | Filter by winner = Bob | winner=Bob | B, D |
| 7.1.7 | Filter by type AND winner | type=CATAN, winner=Alice | A only |
| 7.1.8 | Filter by type AND winner with no intersection | type=SEAFARERS, winner=Alice | empty state shown |
| 7.1.9 | Clear filters after active filter | clear | all 4 restored |

---

### 7.2 Games Page filters

**Filters available:** Tournament, Game Type, Winner

Seed: games across 2 tournaments (T1, T2), game types CATAN / SEAFARERS, winners Alice / Bob

| # | Scenario | Active filters | Expected |
|---|---|---|---|
| 7.2.1 | No filters | none | all games |
| 7.2.2 | Filter by tournament = T1 | tournament=T1 | only T1 games |
| 7.2.3 | Filter by tournament = T2 | tournament=T2 | only T2 games |
| 7.2.4 | Filter by type = `CATAN` | type=CATAN | all CATAN games across all tournaments |
| 7.2.5 | Filter by winner = Alice | winner=Alice | all games won by Alice |
| 7.2.6 | Tournament + type combined | tournament=T1, type=SEAFARERS | T1 SEAFARERS games only |
| 7.2.7 | Tournament + winner combined | tournament=T2, winner=Bob | T2 games won by Bob |
| 7.2.8 | All 3 filters combined | tournament=T1, type=CATAN, winner=Alice | narrowest match or empty |
| 7.2.9 | Filter produces no results | any non-matching combo | empty state shown |
| 7.2.10 | Clear all filters | clear | all games restored |
| 7.2.11 | Regular user — tournament dropdown only shows their tournaments | type=CATAN | tournaments they participate in appear as options |

---

### 7.3 Profile / Dashboard filters

**Filters available:** Tournament, Game Type  
**Scope:** only games the current user participated in (pre-filtered before filter bar is applied)

Seed: current user Alice has played in T1 (CATAN × 2, SEAFARERS × 1) and T2 (CITIES_AND_KNIGHTS × 1). Bob's games are in DB but Alice did not play in them.

| # | Scenario | Active filters | Expected stats |
|---|---|---|---|
| 7.3.1 | No filters | none | stats across all 4 Alice games |
| 7.3.2 | Filter by tournament = T1 | tournament=T1 | stats for Alice's 3 T1 games only |
| 7.3.3 | Filter by tournament = T2 | tournament=T2 | stats for Alice's 1 T2 game only |
| 7.3.4 | Filter by type = `CATAN` | type=CATAN | stats for Alice's 2 CATAN games |
| 7.3.5 | Filter by type = `SEAFARERS` | type=SEAFARERS | stats for Alice's 1 SEAFARERS game |
| 7.3.6 | Tournament + type combined | tournament=T1, type=CATAN | stats for 2 matching games |
| 7.3.7 | Filter with no matches | tournament=T2, type=SEAFARERS | empty state / zero stats |
| 7.3.8 | Clear filters | clear | returns to full Alice stats |
| 7.3.9 | Bob's games never appear regardless of filter | any | Bob's games never in results |
| 7.3.10 | Games played stat = filtered count | tournament=T1 | "Games Played" shows 3 |
| 7.3.11 | Wins stat reflects filter | tournament=T2 | "Wins" shows Alice's T2 wins only |
| 7.3.12 | Avg points stat reflects filter | type=CATAN | avg computed from CATAN games only |


| # | Scenario | Expected |
|---|---|---|
| 6.1 | SQL injection attempt in a query param | 400 or sanitized — no DB error |
| 6.2 | Oversized payload (> reasonable limit) | 413 or 400 |
| 6.3 | Unknown extra fields in any POST/PATCH body | 400 (`forbidNonWhitelisted`) |
| 6.4 | UUID path param with invalid format | 400 (`ParseUUIDPipe`) |
| 6.5 | Accessing any protected route after token expiry | 401 |
