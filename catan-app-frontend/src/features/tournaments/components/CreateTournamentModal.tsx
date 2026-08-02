import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { UserSelector } from "@/components/ui/user-selector";
import { Trophy } from "lucide-react";

import { useUsers } from "../hooks/useUsers";
import { useCreateTournament } from "../hooks/useTournaments";
import { usePlayerSelection } from "@/features/shared/hooks/usePlayerSelection";
import {
  validatePlayerSelection,
  validateTournamentName,
} from "@/features/shared/utils/formValidation";

interface CreateTournamentModalProps {
  open: boolean;
  onClose: () => void;
}

export function CreateTournamentModal({
  open,
  onClose,
}: CreateTournamentModalProps) {
  const [name, setName] = useState("");
  const [submitMessage, setSubmitMessage] = useState<string | null>(null);

  const { data: users = [], isLoading: loadingUsers } = useUsers();
  const createTournamentMutation = useCreateTournament();
  const { selectedIds: selectedUsers, setSelectedIds: setSelectedUsers } =
    usePlayerSelection({ open, users, defaultCount: 6 });

  const isSubmitting = createTournamentMutation.isPending;
  const nameValidation = validateTournamentName(name);
  const playersValidation = validatePlayerSelection(selectedUsers.length);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!nameValidation.isValid || !playersValidation.isValid) return;

    setSubmitMessage(null);

    try {
      await createTournamentMutation.mutateAsync({
        name: name.trim(),
        userIds: selectedUsers,
      });

      setSubmitMessage("Tournament created successfully.");
      setName("");
      setSelectedUsers([]);
      onClose();
    } catch (error) {
      setSubmitMessage("Could not create the tournament. Please try again.");
      console.error("Failed to create tournament:", error);
    }
  };

  const handleClose = () => {
    if (!isSubmitting) {
      setSubmitMessage(null);
      setName("");
      setSelectedUsers([]);
      onClose();
    }
  };

  const footer = (
    <>
      <Button variant="outline" onClick={handleClose} disabled={isSubmitting}>
        Cancel
      </Button>
      <Button
        onClick={handleSubmit}
        disabled={
          !nameValidation.isValid || !playersValidation.isValid || isSubmitting
        }
      >
        {isSubmitting ? "Creating..." : "Create Tournament"}
      </Button>
    </>
  );

  return (
    <Modal
      isOpen={open}
      onClose={handleClose}
      title="Create New Tournament"
      footer={footer}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* NAME */}
        <div>
          <label className="block text-sm font-medium mb-1">
            Tournament Name
          </label>
          <input
            className={`w-full px-3 py-2 border rounded-md ${!nameValidation.isValid && name.length > 0 ? "border-amber-400" : "border-gray-300"}`}
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={isSubmitting}
            required
            placeholder="e.g. Friday Night Catan"
          />
          {!nameValidation.isValid && name.length > 0 && (
            <p className="mt-1 text-sm text-amber-600">
              {nameValidation.message}
            </p>
          )}
        </div>

        {/* USERS */}
        <div>
          <label className="block text-sm font-medium mb-2">Players</label>
          <UserSelector
            users={users}
            selectedUserIds={selectedUsers}
            onSelectionChange={setSelectedUsers}
            isLoading={loadingUsers}
          />
          {!playersValidation.isValid && selectedUsers.length > 0 && (
            <p className="mt-2 text-sm text-amber-600">
              {playersValidation.message}
            </p>
          )}
        </div>

        {submitMessage && (
          <div className="p-3 rounded-md bg-green-50 border border-green-200">
            <p className="text-sm text-green-700">{submitMessage}</p>
          </div>
        )}

        {/* INFO */}
        <div className="flex items-center gap-2 p-3 bg-blue-50 rounded-md">
          <Trophy className="w-5 h-5 text-blue-600" />
          <p className="text-sm text-blue-700">
            Create a tournament to track matches and rankings.
          </p>
        </div>
      </form>
    </Modal>
  );
}
