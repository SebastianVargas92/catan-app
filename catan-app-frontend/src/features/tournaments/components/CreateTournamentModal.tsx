import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { UserSelector } from "@/components/ui/user-selector";
import { Trophy } from "lucide-react";

import { useUsers } from "../hooks/useUsers";
import { useCreateTournament } from "../hooks/useTournaments";

interface CreateTournamentModalProps {
  open: boolean;
  onClose: () => void;
}

export function CreateTournamentModal({
  open,
  onClose,
}: CreateTournamentModalProps) {
  const [name, setName] = useState("");
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [hasDefaultSelected, setHasDefaultSelected] = useState(false);

  const { data: users = [], isLoading: loadingUsers } = useUsers();
  const createTournamentMutation = useCreateTournament();

  const isSubmitting = createTournamentMutation.isPending;

  // Auto-select up to 6 players by default when users load
  useEffect(() => {
    if (open && users.length > 0 && !hasDefaultSelected) {
      const defaultSlice = users.slice(0, 6).map((u) => u.id);
      setSelectedUsers(defaultSlice);
      setHasDefaultSelected(true);
    }
  }, [open, users, hasDefaultSelected]);

  // Reset flag when modal is closed
  useEffect(() => {
    if (!open) {
      setHasDefaultSelected(false);
    }
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // Handle form submission

    if (!name.trim() || selectedUsers.length < 3) return;

    try {
      await createTournamentMutation.mutateAsync({
        name: name.trim(),
        userIds: selectedUsers,
      });

      // Reset form
      setName("");
      setSelectedUsers([]);
      onClose();
    } catch (error) {
      console.error("Failed to create tournament:", error);
    }
  };

  const handleClose = () => {
    if (!isSubmitting) {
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
        disabled={!name.trim() || selectedUsers.length < 3 || isSubmitting}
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
            className="w-full px-3 py-2 border rounded-md"
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={isSubmitting}
            required
          />
        </div>

        {/* USERS */}
        <div>
          <label className="block text-sm font-medium mb-2">
            Players
          </label>
          <UserSelector
            users={users}
            selectedUserIds={selectedUsers}
            onSelectionChange={setSelectedUsers}
            isLoading={loadingUsers}
          />
        </div>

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