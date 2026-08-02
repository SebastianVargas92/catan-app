import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { UserSelector } from "@/components/ui/user-selector";
import { Gamepad2 } from "lucide-react";
import { usePlayerSelection } from "@/features/shared/hooks/usePlayerSelection";
import { useCreateGame } from "../hooks/useGames";
import {
  GAME_TYPES,
  GAME_TYPE_LABELS,
  type GameType,
} from "@/shared/types/game";
import type { User } from "@/features/users/types";
import type { CreateGameDto } from "../api/createGame";
import {
  createDefaultPlayerStats,
  getPlayerTotalPoints,
  getPlayersWithZeroPoints,
} from "../utils/playerStats";
import { PlayerResultsSection } from "./PlayerResultsSection";
import { validatePlayerSelection } from "@/features/shared/utils/formValidation";

interface CreateGameModalProps {
  open: boolean;
  onClose: () => void;
  tournamentId?: string;
  tournamentUsers?: User[];
}

type PlayerStats = {
  expansionPoints: number;
  roadsWin: boolean;
  knightsWin: boolean;
  victoryCardPoints: number;
};

export function CreateGameModal({
  open,
  onClose,
  tournamentId,
  tournamentUsers = [],
}: CreateGameModalProps) {
  const [playerStats, setPlayerStats] = useState<Record<string, PlayerStats>>(
    {},
  );
  const [type, setType] = useState<GameType>(GAME_TYPES[0]);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitMessage, setSubmitMessage] = useState<string | null>(null);

  const createGameMutation = useCreateGame();

  const users = useMemo(() => tournamentUsers, [tournamentUsers]);
  const { selectedIds: selectedPlayers, setSelectedIds: setSelectedPlayers } =
    usePlayerSelection({ open, users, defaultCount: 4 });

  useEffect(() => {
    if (open && selectedPlayers.length > 0) {
      setPlayerStats((previous) => {
        const next: Record<string, PlayerStats> = {};
        selectedPlayers.forEach((userId) => {
          next[userId] = previous[userId] ?? createDefaultPlayerStats();
        });
        return next;
      });
    }
  }, [open, selectedPlayers]);

  const updateSelection = (ids: string[]) => {
    setSelectedPlayers(ids);
    setPlayerStats((previous) => {
      const next: Record<string, PlayerStats> = {};

      ids.forEach((userId) => {
        next[userId] = previous[userId] ?? createDefaultPlayerStats();
      });

      return next;
    });
  };

  const handleStatChange = (
    userId: string,
    field: keyof PlayerStats,
    value: string | boolean,
  ) => {
    setPlayerStats((previous) => ({
      ...previous,
      [userId]: {
        ...previous[userId],
        [field]: typeof value === "string" ? Number(value) : value,
      },
    }));
  };

  const totalPoints = (stats: PlayerStats) => getPlayerTotalPoints(stats);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSubmitMessage(null);

    if (!tournamentId) return;

    const selectionValidation = validatePlayerSelection(selectedPlayers.length);
    if (!selectionValidation.isValid) {
      setSubmitError(selectionValidation.message);
      return;
    }

    const zeroPointPlayers = getPlayersWithZeroPoints(
      selectedPlayers.map((id) => ({
        id,
        name: users.find((u) => u.id === id)?.name ?? "A player",
      })),
      selectedPlayers.reduce<Record<string, PlayerStats | undefined>>(
        (acc, id) => {
          acc[id] = playerStats[id];
          return acc;
        },
        {},
      ),
    );

    if (zeroPointPlayers.length > 0) {
      const name = zeroPointPlayers[0];
      setSubmitError(
        `${name} has 0 total points. All players must have at least 1 point.`,
      );
      return;
    }

    const players = selectedPlayers.map((userId) => {
      const stats = playerStats[userId] ?? createDefaultPlayerStats();
      return {
        userId,
        expansionPoints: stats.expansionPoints,
        roadsWin: stats.roadsWin,
        knightsWin: stats.knightsWin,
        victoryCardPoints: stats.victoryCardPoints,
      };
    });

    const payload: CreateGameDto = {
      type,
      tournamentId,
      players,
    };

    try {
      await createGameMutation.mutateAsync(payload);
      setSubmitMessage("Game created successfully.");
      setSelectedPlayers([]);
      setPlayerStats({});
      setType(GAME_TYPES[0]);
      setSubmitError(null);
      onClose();
    } catch (error) {
      setSubmitMessage("Could not create the game. Please try again.");
      console.error("Failed to create game:", error);
    }
  };

  const handleClose = () => {
    if (!createGameMutation.isPending) {
      setSubmitMessage(null);
      setSelectedPlayers([]);
      setPlayerStats({});
      setType(GAME_TYPES[0]);
      onClose();
    }
  };

  const selectionValidation = validatePlayerSelection(selectedPlayers.length);

  const canSubmit =
    selectionValidation.isValid &&
    Boolean(tournamentId) &&
    !createGameMutation.isPending &&
    selectedPlayers.every(
      (id) => totalPoints(playerStats[id] ?? createDefaultPlayerStats()) > 0,
    );

  const footer = (
    <>
      <Button
        variant="outline"
        onClick={handleClose}
        disabled={createGameMutation.isPending}
      >
        Cancel
      </Button>
      <Button onClick={handleSubmit} disabled={!canSubmit}>
        {createGameMutation.isPending ? "Creating..." : "Create Game"}
      </Button>
    </>
  );

  return (
    <Modal
      isOpen={open}
      onClose={handleClose}
      title="Create New Game"
      footer={footer}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-center gap-2 p-3 bg-green-50 rounded-md">
          <Gamepad2 className="w-5 h-5 text-green-600" />
          <p className="text-sm text-green-700">
            Select 3-6 players and enter their game results. The form will guide
            you if something is missing.
          </p>
        </div>

        {submitError && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-md">
            <p className="text-sm text-red-700">{submitError}</p>
          </div>
        )}

        {submitMessage && (
          <div className="p-3 bg-green-50 border border-green-200 rounded-md">
            <p className="text-sm text-green-700">{submitMessage}</p>
          </div>
        )}

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Game Type
            </label>
            <select
              className="w-full px-3 py-2 border rounded-md"
              value={type}
              onChange={(e) => setType(e.target.value as GameType)}
            >
              {GAME_TYPES.map((gt) => (
                <option key={gt} value={gt}>
                  {GAME_TYPE_LABELS[gt]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Select Players ({selectedPlayers.length}/6)
            </label>
            <UserSelector
              users={users}
              selectedUserIds={selectedPlayers}
              onSelectionChange={updateSelection}
              isLoading={false}
            />
          </div>

          {selectedPlayers.length > 0 && !selectionValidation.isValid && (
            <p className="text-sm text-amber-600">
              {selectionValidation.message}
            </p>
          )}

          {selectedPlayers.length > 0 && (
            <PlayerResultsSection
              players={selectedPlayers.map((userId) => ({
                id: userId,
                name: users.find((u) => u.id === userId)?.name ?? userId,
              }))}
              statsByPlayer={selectedPlayers.reduce<
                Record<string, PlayerStats>
              >((acc, userId) => {
                acc[userId] = playerStats[userId] ?? createDefaultPlayerStats();
                return acc;
              }, {})}
              onStatChange={handleStatChange}
              getTotalPoints={totalPoints}
            />
          )}
        </div>
      </form>
    </Modal>
  );
}
