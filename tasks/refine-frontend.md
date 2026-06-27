# Frontend Refinement & Improvements

This document tracks UI/UX cosmetic refinements and layout improvements for the tournament and game components.

---

## 🏆 Tournaments

### Tournament Cards
- [x] **Player Layout:** Fix the alignment of the player names inside the card. Currently, there is too much whitespace above the list; center the names vertically or minimize the top margin.
- [x] **Hover Interactions:** Add a subtle tooltip or hover card showing the full roster list of players when hovering over the players count/indicator on the tournament card.

### Tournament Detail View (Read View)
- [x] **Header Alignment:** Align the tournament name properly with the back arrow icon and other header buttons.
- [x] **Action Buttons:** Ensure the **Finish Tournament** button matches the exact padding, sizing, and styling of the **New Game** button for visual consistency.
- [x] **Leaderboard / Positions:** Drop the **Avg Rank** column from the table, as it is unnecessary and clutters the view.

---

## 🎮 Games

### Game Cards
- [x] **Context-Aware Tournament Names:**
  - **Hide** the tournament name if the game card is rendered from the **Tournament Detail** view.
  - **Show** the tournament name if the game card is rendered inside the global **Games Tab**.
- [x] **Simplified Layout:** Drop the player lists/names preview entirely from the game card to reduce clutter, showing them only in the game's detail view.
- [x] **Game Type Pill:** Redesign the game type pill (e.g., standard vs. expansions) to be more visually appealing with enhanced colors and layout.

### Game Detail View (Read View)
- [x] **Title spacing:** Reduce the excessive margin below the main title to make it more compact.
- [x] **Metadata Row Simplification:**
  - Consolidate layout metadata to avoid cramming too many columns.
  - Display the game type (e.g., Catan Type) directly next to the **Game #** title.
  - Drop redundant game names/IDs if they are already displayed in the header.
  - Keep only **Date** and **Tournament** name in the main info metadata bar.
- [x] **Player Performance Cards:**
  - Redesign the cards to look cleaner and more cohesive with fewer harsh divisions, margins, or borders.
  - Make victory points and expansion points display more naturally in a well-defined layout.
  - Integrate **Longest Road** 🛣️ and **Largest Army** ⚔️ badges seamlessly into the new design.

