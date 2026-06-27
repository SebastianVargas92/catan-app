# Task: Move Game Type from Tournament to Game (Per-Game Expansion Type)

## Motivation

Currently `type` (the Catan expansion being played) lives on the `Tournament` entity and is fixed for all games in that tournament. In practice, players often mix expansions across sessions, so the type should belong to the individual `Game` instead. Tournaments no longer have a type.

## New Game Types

The enum values are updated from the current two-value set to the full official expansion list:

| Value | Display Name |
|---|---|
| `SEAFARERS` | Catan: Seafarers |
| `CITIES_AND_KNIGHTS` | Catan: Cities & Knights |
| `TRADERS_AND_BARBARIANS` | Catan: Traders & Barbarians |
| `EXPLORERS_AND_PIRATES` | Catan: Explorers & Pirates |
| `NEW_ENERGIES` | Catan: New Energies |

The old values `CATAN` and `CITIES` are replaced entirely. **Existing game and tournament data must be cleared before applying this change** (existing enum values will be invalid).

## What Changes

### Removed
- `type` column from the `Tournament` entity and all related code.

### Changed
- `GameType` enum values updated to the five expansions above.
- `Game` entity keeps its `type` column (already exists — no structural change, only the enum values change).

### Frontend
- `GAME_TYPES` constant updated to new values.
- `CreateTournamentModal` loses the "Game Type" field entirely.
- `CreateGameModal` gains an editable `<select>` for game type (replacing the current read-only input that mirrored the tournament type).
- `TournamentDetailPage` no longer passes `tournamentType` to `CreateGameModal`.
- Display labels throughout (cards, detail page header) use the full human-readable names from a lookup map.

## Files to Change

### Backend

| File | Change |
|---|---|
| `src/games/enums/game-type.enum.ts` | Replace `CATAN` / `CITIES` with the five new values |
| `src/tournaments/entities/tournament.entity.ts` | Remove `type` column and `GameType` import |
| `src/tournaments/dto/create-tournament.dto.ts` | Remove `type` field |
| `src/tournaments/tournaments.service.ts` | Remove `type` from `create()` destructuring and `tournamentRepository.create()` call |

> The `Game` entity, `CreateGameDto`, `UpdateGameDto`, and `GamesService` already have `type` on the game — no structural changes needed there beyond the enum update.

### Frontend

| File | Change |
|---|---|
| `src/shared/types/game.ts` | Update `GAME_TYPES` to the five new enum values; add `GAME_TYPE_LABELS` map (`Record<GameType, string>`) with human-readable names |
| `src/features/tournaments/types.ts` | Remove `type` field from `Tournament` type |
| `src/features/tournaments/components/CreateTournamentModal.tsx` | Remove the "Game Type" `<select>` field; remove `type` state and from submit payload |
| `src/features/games/components/CreateGameModal.tsx` | Remove `tournamentType` prop dependency; add local `type` state (default: first enum value); replace read-only input with an editable `<select>` using `GAME_TYPES` and `GAME_TYPE_LABELS`; update `handleSubmit` to use local `type` state |
| `src/features/tournaments/pages/TournamentDetailPage.tsx` | Remove `tournamentType={tournament.type}` prop from `<CreateGameModal>` |
| `src/features/games/components/GameCard.tsx` | Use `GAME_TYPE_LABELS[game.type]` for the type badge instead of raw enum value |
| `src/features/gamePlayer/pages/GamePlayersPage.tsx` | Use `GAME_TYPE_LABELS` for type display if shown |

## CreateGameModal Props Change

```ts
// Before
interface CreateGameModalProps {
  tournamentType?: GameType;  // ← remove
  ...
}

// After — type is selected inside the modal
// No tournamentType prop
```

## Display Name Map (to add to shared/types/game.ts)

```ts
export const GAME_TYPE_LABELS: Record<GameType, string> = {
  CATAN: 'Catan',
  SEAFARERS: 'Catan: Seafarers',
  CITIES_AND_KNIGHTS: 'Catan: Cities & Knights',
  TRADERS_AND_BARBARIANS: 'Catan: Traders & Barbarians',
  EXPLORERS_AND_PIRATES: 'Catan: Explorers & Pirates',
  NEW_ENERGIES: 'Catan: New Energies',
};
```

## Database Impact

- The `type` enum column on `tournaments` is dropped.
- The `type` enum column on `games` has its allowed values changed.
- **All existing game and tournament rows must be deleted** before restarting the backend, as old enum values (`CATAN`, `CITIES`) will be invalid.
