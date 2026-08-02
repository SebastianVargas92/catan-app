export const PLAYER_SELECTION_RULES = {
  minPlayers: 3,
  maxPlayers: 6,
};

export const validatePlayerSelection = (selectedCount: number) => {
  if (selectedCount < PLAYER_SELECTION_RULES.minPlayers) {
    return {
      isValid: false,
      message: "Please select at least 3 players.",
    };
  }

  if (selectedCount > PLAYER_SELECTION_RULES.maxPlayers) {
    return {
      isValid: false,
      message: "Maximum 6 players allowed.",
    };
  }

  return { isValid: true, message: null };
};

export const validateTournamentName = (name: string) => {
  if (!name.trim()) {
    return {
      isValid: false,
      message: "Tournament name is required.",
    };
  }

  return { isValid: true, message: null };
};
