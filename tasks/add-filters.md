# Task: Add Filters to Games, Tournament Games Tab, and Profile

## Overview

Add client-side filter bars to three views. All filtering is done in the frontend against already-fetched data — no new API endpoints required. Each filter bar includes a **Clear** button that resets all filters at once. Filters can be combined freely.

---

## 1. Tournament Detail Page — Games Tab

**Location:** `TournamentDetailPage.tsx`, inside the `activeTab === 'games'` section.

### Filters

| Filter | Type | Options |
|---|---|---|
| Game Type | `<select>` | All (default) + each `GAME_TYPES` value using `GAME_TYPE_LABELS` |
| Winner | `<select>` | All (default) + each tournament player (`tournament.users`) by name |

### Behaviour

- Filter state is local (`useState`) — two fields: `filterType: GameType | ''` and `filterWinner: string (userId) | ''`.
- Filtered list: start from `sortedGames`, apply both conditions when set.
- The Games tab badge/count in the tab button can optionally reflect the filtered count.
- If no games match, show the existing "No games yet" empty state.
- **Clear button**: visible only when at least one filter is active; resets both to `''`.

### UI placement

Render the filter bar between the Tabs row and the games list, inside the `activeTab === 'games'` branch only.

---

## 2. Global Games Tab (`GamesPage`)

**Location:** `GamesPage.tsx`.

### Filters

| Filter | Type | Options |
|---|---|---|
| Tournament | `<select>` | All (default) + unique tournaments derived from `games[].tournament.name` / `id` |
| Game Type | `<select>` | All (default) + `GAME_TYPES` values with `GAME_TYPE_LABELS` |
| Winner | `<select>` | All (default) + unique winners derived from `games[].players` where `player.user.id === game.winnerId` |

### Behaviour

- Filter state is local: `filterTournamentId: string | ''`, `filterType: GameType | ''`, `filterWinnerId: string | ''`.
- Tournament options: built from `games` in a `useMemo` — deduplicated by `tournamentId`, labeled by `game.tournament?.name ?? tournamentId`.
- Winner options: built from `games` in a `useMemo` — collect all unique `{ id, name }` pairs where the user won at least one game in the current unfiltered set.
- Apply all active filters to `gamesWithNumbers` before rendering.
- If no games match, show the existing "No games yet" empty state.
- **Clear button**: visible only when at least one filter is active.

### UI placement

Render the filter bar between the header section and the games list (above the "Recent Games" sub-header).

---

## 3. Profile / Dashboard Page (`DashboardPage`)

**Location:** `DashboardPage.tsx`.

### Filters

| Filter | Type | Options |
|---|---|---|
| Tournament | `<select>` | All (default) + unique tournaments the current user has played in |
| Game Type | `<select>` | All (default) + `GAME_TYPES` values with `GAME_TYPE_LABELS` |

### Behaviour

- Filter state is local: `filterTournamentId: string | ''`, `filterType: GameType | ''`.
- The `userGames` derivation inside `stats` `useMemo` is already local — add filter conditions to it:
  - If `filterTournamentId` is set: `game.tournamentId === filterTournamentId`
  - If `filterType` is set: `game.type === filterType`
- Tournament options: built from `games` filtered to only those the current user participated in, deduplicated by `tournamentId`.
- If the filtered `userGames` is empty, `stats` returns `null` → the existing "No stats yet" empty state is shown automatically — no extra handling needed.
- **Clear button**: visible only when at least one filter is active.

### UI placement

Render the filter bar inside the page content area (`.max-w-2xl` wrapper), above the Main Stats Grid.

---

## Shared Filter Bar Component

Create a reusable `FilterBar` component at `src/features/games/components/FilterBar.tsx` (or `src/components/FilterBar.tsx` if more appropriate).

### Props

```ts
interface FilterOption {
  value: string;
  label: string;
}

interface FilterField {
  id: string;
  label: string;
  value: string;
  options: FilterOption[];
  onChange: (value: string) => void;
}

interface FilterBarProps {
  filters: FilterField[];
  onClear: () => void;
}
```

### Behaviour

- Renders a row of `<select>` elements, each labeled.
- Shows a **Clear** button (e.g. `X Clear` with an `X` icon) only when `filters.some(f => f.value !== '')`.
- Styled consistently with the rest of the app (border, rounded-md, text-sm, px-3 py-2).
- On small screens the selects can wrap (`flex-wrap`).

---

## Files to Change

| File | Change |
|---|---|
| `src/components/FilterBar.tsx` (new) | Create shared `FilterBar` component |
| `src/features/tournaments/pages/TournamentDetailPage.tsx` | Add filter state + `FilterBar` in Games tab; derive filtered game list |
| `src/features/games/pages/GamesPage.tsx` | Add filter state + `FilterBar`; derive tournament/winner options from games; apply filters |
| `src/features/dashboard/pages/DashboardPage.tsx` | Add filter state + `FilterBar`; pass filters into `stats` `useMemo` derivation |

## Out of Scope

- No backend changes — all filtering is client-side.
- No URL persistence for filter state (filters reset on navigation).
- No filter state on the Positions (leaderboard) tab — that tab is always unfiltered.
