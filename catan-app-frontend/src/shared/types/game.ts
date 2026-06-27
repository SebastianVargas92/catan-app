export const GAME_TYPES = [
  'CATAN',
  'SEAFARERS',
  'CITIES_AND_KNIGHTS',
  'TRADERS_AND_BARBARIANS',
  'EXPLORERS_AND_PIRATES',
  'NEW_ENERGIES',
] as const;

export type GameType = typeof GAME_TYPES[number];

export const GAME_TYPE_LABELS: Record<GameType, string> = {
  CATAN: 'Catan',
  SEAFARERS: 'Seafarers',
  CITIES_AND_KNIGHTS: 'Cities & Knights',
  TRADERS_AND_BARBARIANS: 'Traders & Barbarians',
  EXPLORERS_AND_PIRATES: 'Explorers & Pirates',
  NEW_ENERGIES: 'New Energies',
};
