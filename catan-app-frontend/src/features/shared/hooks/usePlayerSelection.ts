import { useEffect, useState } from "react";

interface UsePlayerSelectionOptions {
  open: boolean;
  users: Array<{ id: string }>;
  defaultCount?: number;
  resetOnClose?: boolean;
}

export function usePlayerSelection({
  open,
  users,
  defaultCount = 4,
  resetOnClose = true,
}: UsePlayerSelectionOptions) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [hasDefaultSelected, setHasDefaultSelected] = useState(false);

  useEffect(() => {
    if (open && users.length > 0 && !hasDefaultSelected) {
      const defaultSlice = users.slice(0, defaultCount).map((user) => user.id);
      setSelectedIds(defaultSlice);
      setHasDefaultSelected(true);
    }
  }, [open, users, hasDefaultSelected, defaultCount]);

  useEffect(() => {
    if (!open && resetOnClose) {
      setHasDefaultSelected(false);
    }
  }, [open, resetOnClose]);

  const resetSelection = () => {
    setSelectedIds([]);
  };

  return {
    selectedIds,
    setSelectedIds,
    resetSelection,
    hasDefaultSelected,
  };
}
