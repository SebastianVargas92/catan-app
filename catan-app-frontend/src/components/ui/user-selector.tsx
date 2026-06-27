import { useMemo } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface User {
  id: string;
  name: string;
  email: string;
  role?: 'admin' | 'user';
}

interface UserSelectorProps {
  users: User[];
  selectedUserIds: string[];
  onSelectionChange: (userIds: string[]) => void;
  isLoading?: boolean;
  maxHeight?: string;
}

const FIXED_HEIGHT = "h-56"; // Shows approximately 4 users at a time

export function UserSelector({
  users,
  selectedUserIds,
  onSelectionChange,
  isLoading = false,
  maxHeight = FIXED_HEIGHT,
}: UserSelectorProps) {
  const selectedUsers = useMemo(() => {
    return users.filter(user => selectedUserIds.includes(user.id));
  }, [users, selectedUserIds]);

  const toggleUser = (userId: string) => {
    const isSelected = selectedUserIds.includes(userId);
    if (isSelected) {
      onSelectionChange(selectedUserIds.filter(id => id !== userId));
    } else {
      onSelectionChange([...selectedUserIds, userId]);
    }
  };

  const removeUser = (userId: string) => {
    onSelectionChange(selectedUserIds.filter(id => id !== userId));
  };

  if (isLoading) {
    return (
      <div className="space-y-3">
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-8 w-20 bg-gray-200 rounded-full animate-pulse" />
          ))}
        </div>
        <div className={cn("border rounded-md overflow-y-auto", maxHeight)}>
          <div className="p-3 space-y-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-12 bg-gray-200 rounded animate-pulse" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Selected Users Pills */}
      {selectedUsers.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {selectedUsers.map((user) => (
            <div
              key={user.id}
              className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm"
            >
              <span className="font-medium">{user.name}</span>
              <button
                onClick={() => removeUser(user.id)}
                className="ml-1 hover:bg-blue-200 rounded-full p-0.5"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Users List */}
      <div className={cn("border rounded-md overflow-y-auto", maxHeight)}>
        <div className="p-3 space-y-2">
          {users.length === 0 ? (
            <p className="text-sm text-gray-500 text-center py-4">
              No users available
            </p>
          ) : (
            users.map((user) => {
              const isSelected = selectedUserIds.includes(user.id);
              return (
                <div
                  key={user.id}
                  onClick={() => toggleUser(user.id)}
                  className={cn(
                    "flex items-center justify-between p-2 rounded-md cursor-pointer transition-colors",
                    isSelected
                      ? "bg-blue-50 border border-blue-200"
                      : "hover:bg-gray-50"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-gray-300 rounded-full flex items-center justify-center text-sm font-medium text-gray-700">
                      {user.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="font-medium text-sm">{user.name}</p>
                      <p className="text-xs text-gray-500">{user.role ? user.role.charAt(0).toUpperCase() + user.role.slice(1) : 'User'}</p>
                    </div>
                  </div>
                  <div className={cn(
                    "w-4 h-4 rounded border-2 flex items-center justify-center",
                    isSelected
                      ? "bg-blue-600 border-blue-600"
                      : "border-gray-300"
                  )}>
                    {isSelected && (
                      <div className="w-2 h-2 bg-white rounded-full" />
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Selection Summary */}
      <p className="text-xs text-gray-500">
        {selectedUserIds.length} of {users.length} users selected
      </p>
    </div>
  );
}