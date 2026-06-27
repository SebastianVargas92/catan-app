# Task: Finish Tournament (Status Field + Closed Tournaments Section)

## Motivation

Tournaments currently have no lifecycle concept — they're always "active" and never end. We need a way to mark a tournament as finished so it stops appearing alongside ongoing tournaments. Finished tournaments should still be visible in a collapsible archive section for reference.

## New Data Model

| Field | Type | Default | Meaning |
|---|---|---|---|
| `status` | `enum('ACTIVE','CLOSED')` | `'ACTIVE'` | Lifecycle state of the tournament |

The new `TournamentStatus` enum has two values:
- `ACTIVE` — tournament is ongoing (current behaviour)
- `CLOSED` — tournament has been finished; it moves out of the main list

## New Endpoint

| Method | Path | Body | Description |
|---|---|---|---|
| `PATCH` | `/tournaments/:id/finish` | — | Sets the tournament's `status` to `CLOSED` |

No body is required — the endpoint has exactly one purpose.

## Frontend Behaviour

### TournamentDetailPage — "Finish Tournament" button

- A **"Finish Tournament"** button is added next to the **"New Game"** button in the tournament detail header/action bar.
- Clicking it shows a **confirmation dialog** ("Are you sure you want to finish this tournament? No more games can be added.") before calling the endpoint.
- On success: invalidate the `tournaments` query and navigate back to `/` (tournaments list).
- The button is **hidden** if the tournament is already `CLOSED` (so the detail page remains readable for past tournaments without showing an irrelevant action).

### TournamentsPage — Active / Closed split

- The tournaments list is split into two sections based on `status`:
  1. **Active tournaments** — displayed as before (the main list).
  2. **Previous tournaments** — a collapsible section below the active list, **collapsed by default**.
     - Header: "Previous Tournaments (N)" with a chevron toggle.
     - Expanding it shows the same `TournamentCard` list, filtered to `CLOSED` tournaments.
- Empty states are updated: if there are no active tournaments the existing empty state still shows; if there are no closed tournaments the closed section is simply omitted.

## Files to Change

### Backend

| File | Change |
|---|---|
| `src/tournaments/enums/tournament-status.enum.ts` | **Create** — `export enum TournamentStatus { ACTIVE = 'ACTIVE', CLOSED = 'CLOSED' }` |
| `src/tournaments/entities/tournament.entity.ts` | Add `@Column({ type: 'enum', enum: TournamentStatus, default: TournamentStatus.ACTIVE }) status: TournamentStatus` |
| `src/tournaments/tournaments.service.ts` | Add `finish(id)` method: find tournament, set `status = CLOSED`, save, return updated tournament |
| `src/tournaments/tournaments.controller.ts` | Add `@Patch(':id/finish')` route calling `tournamentsService.finish(id)` |

### Frontend

| File | Change |
|---|---|
| `src/features/tournaments/types.ts` | Add `status: 'ACTIVE' \| 'CLOSED'` to `Tournament` type |
| `src/features/tournaments/api/finishTournament.ts` | **Create** — `api('/tournaments/:id/finish', { method: 'PATCH' })` |
| `src/features/tournaments/hooks/useTournaments.ts` | Add `useFinishTournament(tournamentId)` mutation that invalidates `['tournaments']` on success |
| `src/features/tournaments/pages/TournamentDetailPage.tsx` | Add "Finish Tournament" button next to "New Game"; add confirmation dialog; hide button when `tournament.status === 'CLOSED'`; navigate to `/` on success |
| `src/features/tournaments/pages/TournamentsPage.tsx` | Split `tournaments` into `active` and `closed`; render active list as-is; render a collapsible "Previous Tournaments" section (using local `useState(false)` for open/closed) beneath it |

## Out of Scope / Constraints

- **Profile / dashboard stats are unaffected.** Any stats derived from tournament games (total wins, total points, games played, etc.) must continue to aggregate across **all** tournaments regardless of status. The `status` filter must only be applied in the tournaments list UI — never in stats or ranking queries.

## Database Impact

`synchronize: true` is enabled, so TypeORM will automatically add the `status` enum column with `DEFAULT 'ACTIVE'` when the backend restarts. All existing tournaments will be treated as `ACTIVE` with no data migration needed.
