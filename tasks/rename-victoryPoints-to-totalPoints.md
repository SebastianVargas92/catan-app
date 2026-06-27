# Task: Refactor Scoring Model to Components-First

## Motivation

The current model is **total-first**: the user manually enters the grand total (`victoryPoints`) and the app subtracts bonuses to derive board points (`expansionPoints`). This is backwards from how Catan is actually scored, and naming both `victoryPoints` and `victoryCardPoints` creates confusion.

The new model is **components-first**: the user enters each scoring component separately, and the app computes the grand total automatically.

## New Data Model

| Field | Type | Source | Meaning |
|---|---|---|---|
| `expansionPoints` | `int` | User input | Points from board (settlements, cities, harbors) |
| `victoryCardPoints` | `int` | User input | VP development cards held at game end |
| `roadsWin` | `boolean` | User input | Player held Longest Road card (+2 pts) |
| `knightsWin` | `boolean` | User input | Player held Largest Army card (+2 pts) |
| `totalPoints` | `int` | **Computed + stored** | `expansionPoints + victoryCardPoints + (roadsWin?2:0) + (knightsWin?2:0)` |

`totalPoints` is still stored (not recalculated on every query) so it can be used in ORDER BY for rankings.

## What Changes vs. Current Model

| Aspect | Before | After |
|---|---|---|
| `victoryPoints` | User input (grand total) | **Removed** — replaced by `totalPoints` |
| `expansionPoints` | Computed (`victoryPoints - bonus`) | **User input** (board points) |
| `totalPoints` | Did not exist | **Computed** (`expansionPoints + bonus`) |

This is a **logic inversion**, not a rename. The roles of the user-input field and the derived field are swapped.

## Frontend Behaviour Change

In `CreateGameModal` and the update flow:
- The user fills in `expansionPoints`, `victoryCardPoints`, `roadsWin`, `knightsWin`.
- `totalPoints` is displayed as a **read-only computed value** in the player card header, updated reactively as the user changes inputs:
  ```ts
  totalPoints = expansionPoints + victoryCardPoints + (roadsWin ? 2 : 0) + (knightsWin ? 2 : 0)
  ```
- `totalPoints` is **not** an editable field.

## Files to Change

### Backend

| File | Change |
|---|---|
| `src/game-players/entities/game-player.entity.ts` | Rename `victoryPoints` → `totalPoints`; `expansionPoints` stays but is now user-supplied |
| `src/games/dto/create-game.dto.ts` | Replace `victoryPoints` with `expansionPoints` in `GamePlayerInputDto`; remove `victoryPoints` |
| `src/game-players/dto/update-game-player-dto.ts` | Replace `victoryPoints` with `expansionPoints`; remove `victoryPoints` |
| `src/games/games.service.ts` | Compute `totalPoints` from components instead of receiving it; store computed value |
| `src/game-players/game-players.service.ts` | Same inversion in update logic |
| `src/tournaments/tournaments.service.ts` | Update query builder column reference `gp.victoryPoints` → `gp.totalPoints` |

### Frontend

| File | Change |
|---|---|
| `src/features/gamePlayer/Types.tsx` | Replace `victoryPoints` with `totalPoints` in `GamePlayer` type |
| `src/features/games/components/CreateGameModal.tsx` | Replace `victoryPoints` input with `expansionPoints` input; add read-only `totalPoints` display computed reactively |
| `src/features/gamePlayer/components/GamePlayerdCard.tsx` | Update display references |
| `src/features/gamePlayer/pages/GamePlayersPage.tsx` | Update all player stat references |
| `src/features/tournaments/pages/TournamentDetailPage.tsx` | Update leaderboard `useMemo` to use `totalPoints` |
| `src/features/dashboard/pages/DashboardPage.tsx` | Update stats `useMemo` to use `totalPoints` |

### Documentation

| File | Change |
|---|---|
| `docs/architecture.md` | Update database schema section |
| `specs/games.md` | Update DTO, business rules, and acceptance criteria |
| `specs/game-players.md` | Update field descriptions and update flow |
| `design/games.md` | Update data model and creation transaction flow |
| `design/game-players.md` | Update data model and update flow |

## Database Impact

This changes the semantics of the `expansionPoints` column and replaces `victoryPoints` with `totalPoints`. Existing rows cannot be automatically migrated because the original component breakdown is not stored under the old model.

**Existing game and tournament data must be cleared before applying this change.** Users are preserved.

The `game_players` table schema will be updated by TypeORM `synchronize: true` on next boot — the old `victoryPoints` column will be dropped and `totalPoints` added.

## Acceptance Criteria

- [ ] `totalPoints` is never entered by the user — it is always computed from the four component fields.
- [ ] In the create/edit UI, toggling `roadsWin` or `knightsWin` immediately updates the displayed `totalPoints` by ±2.
- [ ] Rankings and leaderboard sort by `totalPoints`.
- [ ] No reference to `victoryPoints` remains in the codebase (except inside `victoryCardPoints`).
- [ ] The `expansionPoints` column now holds board points (user-supplied), not a derived value.
- [ ] All existing game creation and update flows work correctly with the new model.
- [ ] Documentation reflects the new model.
