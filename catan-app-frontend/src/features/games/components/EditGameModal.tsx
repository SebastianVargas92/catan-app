import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Gamepad2 } from "lucide-react";
import { useUpdateGame } from "../hooks/useGames";
import type { Game } from "../types";
import {
  GAME_TYPES,
  GAME_TYPE_LABELS,
  type GameType,
} from "@/shared/types/game";
import type { UpdateGameDto, UpdateGamePlayerDto } from "../api/updateGame";
import { getPlayerTotalPoints } from "../utils/playerStats";
import { PlayerResultsSection } from "./PlayerResultsSection";

interface EditGameModalProps {
  open: boolean;
  onClose: () => void;
  game: Game;
}

type PlayerEditStats = {
  expansionPoints: number;
  roadsWin: boolean;
  knightsWin: boolean;
  victoryCardPoints: number;
};

export function EditGameModal({ open, onClose, game }: EditGameModalProps) {
  const [gameType, setGameType] = useState<GameType>(game.type);
  const [playerStats, setPlayerStats] = useState<
    Record<string, PlayerEditStats>
  >({});
  const [submitMessage, setSubmitMessage] = useState<string | null>(null);

  const updateGameMutation = useUpdateGame(game.id);

  // Initialize stats when game or open changes
  useEffect(() => {
    if (open && game) {
      setGameType(game.type);
      const initialStats: Record<string, PlayerEditStats> = {};
      game.players.forEach((player) => {
        initialStats[player.id] = {
          expansionPoints: player.expansionPoints,
          roadsWin: player.roadsWin,
          knightsWin: player.knightsWin,
          victoryCardPoints: player.victoryCardPoints,
        };
      });
      setPlayerStats(initialStats);
    }
  }, [open, game]);

  const handleStatChange = (
    playerId: string,
    field: keyof PlayerEditStats,
    value: string | boolean,
  ) => {
    setPlayerStats((previous) => ({
      ...previous,
      [playerId]: {
        ...previous[playerId],
        [field]: typeof value === "string" ? Number(value) : value,
      },
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitMessage(null);

    if (!game) return;

    const playersPayload: UpdateGamePlayerDto[] = game.players.map((p) => {
      const stats = playerStats[p.id] ?? {
        expansionPoints: p.expansionPoints,
        roadsWin: p.roadsWin,
        knightsWin: p.knightsWin,
        victoryCardPoints: p.victoryCardPoints,
      };
      return {
        id: p.id,
        expansionPoints: stats.expansionPoints,
        roadsWin: stats.roadsWin,
        knightsWin: stats.knightsWin,
        victoryCardPoints: stats.victoryCardPoints,
      };
    });

    const payload: UpdateGameDto = {
      type: gameType,
      players: playersPayload,
    };

    try {
      await updateGameMutation.mutateAsync(payload);
      setSubmitMessage("Game updated successfully.");
      onClose();
    } catch (error) {
      setSubmitMessage("Could not update the game. Please try again.");
      console.error("Failed to update game:", error);
    }
  };

  const isSubmitting = updateGameMutation.isPending;

  const footer = (
    <>
      <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
        Cancel
      </Button>
      <Button onClick={handleSubmit} disabled={isSubmitting}>
        {isSubmitting ? "Saving..." : "Save Changes"}
      </Button>
    </>
  );

  return (
    <Modal
      isOpen={open}
      onClose={onClose}
      title={`Edit Game Results`}
      footer={footer}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-center gap-2 p-3 bg-blue-50 rounded-md">
          <Gamepad2 className="w-5 h-5 text-blue-600" />
          <p className="text-sm text-blue-700">
            Modify the points or achievements for the players. Ranks and winners
            will recalculate automatically on save.
          </p>
        </div>

        <div className="space-y-4">
          {submitMessage && (
            <div
              className={`p-3 rounded-md border ${submitMessage.includes("success") ? "bg-green-50 border-green-200" : "bg-red-50 border-red-200"}`}
            >
              <p
                className={`text-sm ${submitMessage.includes("success") ? "text-green-700" : "text-red-700"}`}
              >
                {submitMessage}
              </p>
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Game Type
            </label>
            <select
              value={gameType}
              onChange={(e) => setGameType(e.target.value as GameType)}
              className="w-full px-3 py-2 border rounded-md bg-white text-sm"
              disabled={isSubmitting}
            >
              {GAME_TYPES.map((gt) => (
                <option key={gt} value={gt}>
                  {GAME_TYPE_LABELS[gt]}
                </option>
              ))}
            </select>
          </div>

          <PlayerResultsSection
            players={game.players.map((player) => ({
              id: player.id,
              name: player.user.name,
            }))}
            statsByPlayer={game.players.reduce<Record<string, PlayerEditStats>>(
              (acc, player) => {
                acc[player.id] = playerStats[player.id] ?? {
                  expansionPoints: player.expansionPoints,
                  roadsWin: player.roadsWin,
                  knightsWin: player.knightsWin,
                  victoryCardPoints: player.victoryCardPoints,
                };
                return acc;
              },
              {},
            )}
            onStatChange={(playerId, field, value) =>
              handleStatChange(playerId, field, value)
            }
            getTotalPoints={getPlayerTotalPoints}
            isSubmitting={isSubmitting}
            title="Player stats"
          />
        </div>
      </form>
    </Modal>
  );
}
